import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getScopeWhere, hasPermission } from "@/lib/rbac";
import { sendConsentAwareWhatsApp } from "@/lib/workflows";

async function evaluateSegment(
  businessId: string,
  segmentType: string,
  branchId?: string | null,
  minSpend?: number
) {
  const customers = await prisma.customer.findMany({
    where: {
      businessId,
      ...(branchId ? { primaryBranchId: branchId } : {}),
    },
    include: {
      visits: {
        include: { service: true },
        orderBy: { visitDate: "desc" },
      },
      posBills: { select: { totalAmount: true } },
    },
  });

  const business = await prisma.business.findUnique({ where: { id: businessId } });
  const freqDays = business?.whatsappFrequencyLimitDays ?? 7;
  const freqCutoff = new Date(Date.now() - freqDays * 86400000);

  const recentCampaignMsgs = await prisma.whatsAppMessage.findMany({
    where: {
      businessId,
      journeyType: "OFFER",
      sentAt: { gte: freqCutoff },
    },
    select: { customerId: true },
  });
  const recentlyMessagedIds = new Set(recentCampaignMsgs.map((m) => m.customerId));

  const now = new Date();
  const matched = customers.filter((c) => {
    const visitCount = c.visits.length;
    const totalSpend = c.posBills.reduce((s, b) => s + b.totalAmount, 0);
    const lastVisit = c.visits[0];
    const daysSinceLast = lastVisit
      ? Math.floor((now.getTime() - new Date(lastVisit.visitDate).getTime()) / 86400000)
      : 999;

    switch (segmentType) {
      case "NEW_CUSTOMERS":
        return visitCount <= 1;
      case "RETURNING_CUSTOMERS":
        return visitCount > 1;
      case "HIGH_VALUE":
        return totalSpend >= (minSpend || 500);
      case "FREQUENT_VISITORS":
        return visitCount >= 2;
      case "INACTIVE":
        return daysSinceLast >= 60;
      case "BIRTHDAY": {
        if (!c.birthday) return false;
        const b = new Date(c.birthday);
        return b.getMonth() === now.getMonth();
      }
      case "SERVICE_DUE": {
        if (!lastVisit) return false;
        return daysSinceLast >= lastVisit.service.serviceDueDays;
      }
      case "MARKETING_CONSENT":
        return c.marketingOptIn && c.whatsappOptIn;
      case "CUSTOM_HISTORY":
        return totalSpend >= (minSpend || 200);
      default:
        return true;
    }
  });

  const eligible = matched.filter(
    (c) => c.whatsappOptIn && c.marketingOptIn && !recentlyMessagedIds.has(c.id)
  );
  const skippedOptOut = matched.filter(
    (c) => !c.whatsappOptIn || !c.marketingOptIn
  ).length;
  const skippedFrequency = matched.filter(
    (c) => c.whatsappOptIn && c.marketingOptIn && recentlyMessagedIds.has(c.id)
  ).length;

  return {
    matched,
    eligible,
    skippedOptOut,
    skippedFrequency,
  };
}

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const scope = getScopeWhere(user);
  const businessId =
    scope.businessId || (await prisma.business.findFirst())?.id;
  if (!businessId) {
    return NextResponse.json({ campaigns: [], segmentCounts: {} });
  }

  const segmentPreview = req.nextUrl.searchParams.get("segment");
  const requestedBranchId = req.nextUrl.searchParams.get("branchId") || undefined;
  const branchId =
    typeof scope.branchId === "string" ? scope.branchId : requestedBranchId;

  const [campaigns, templates, branches] = await Promise.all([
    prisma.campaign.findMany({
      where: { businessId },
      include: { branch: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.whatsAppTemplate.findMany({
      where: { businessId, approvalStatus: "APPROVED" },
    }),
    prisma.branch.findMany({ where: { businessId } }),
  ]);

  const segmentTypes = [
    "NEW_CUSTOMERS",
    "RETURNING_CUSTOMERS",
    "HIGH_VALUE",
    "FREQUENT_VISITORS",
    "INACTIVE",
    "BIRTHDAY",
    "SERVICE_DUE",
    "MARKETING_CONSENT",
    "CUSTOM_HISTORY",
  ];

  const segmentCounts: Record<
    string,
    { target: number; eligible: number; skippedOptOut: number; skippedFrequency: number }
  > = {};
  for (const seg of segmentTypes) {
    const res = await evaluateSegment(businessId, seg, branchId);
    segmentCounts[seg] = {
      target: res.matched.length,
      eligible: res.eligible.length,
      skippedOptOut: res.skippedOptOut,
      skippedFrequency: res.skippedFrequency,
    };
  }

  let previewAudience: Array<{
    id: string;
    name: string;
    mobile: string;
    whatsappOptIn: boolean;
    marketingOptIn: boolean;
  }> = [];
  if (segmentPreview) {
    const res = await evaluateSegment(businessId, segmentPreview, branchId);
    previewAudience = res.matched.map((c) => ({
      id: c.id,
      name: c.name,
      mobile: c.mobile,
      whatsappOptIn: c.whatsappOptIn,
      marketingOptIn: c.marketingOptIn,
    }));
  }

  return NextResponse.json({
    campaigns,
    templates,
    branches,
    segmentCounts,
    previewAudience,
  });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(user, "send_campaigns")) {
    return NextResponse.json(
      { error: "Role does not have permission to launch campaigns" },
      { status: 403 }
    );
  }

  const body = await req.json();
  const businessId =
    user.businessId || (await prisma.business.findFirst())?.id;
  if (!businessId) {
    return NextResponse.json({ error: "Business required" }, { status: 400 });
  }

  // Enforce approved template
  const tpl = await prisma.whatsAppTemplate.findFirst({
    where: {
      businessId,
      name: body.templateName,
      approvalStatus: "APPROVED",
    },
  });
  if (!tpl) {
    return NextResponse.json(
      { error: "An approved WhatsApp template is required before sending" },
      { status: 400 }
    );
  }

  const evalRes = await evaluateSegment(
    businessId,
    body.segmentType,
    body.branchId || null,
    body.minSpend ? Number(body.minSpend) : undefined
  );

  const campaign = await prisma.campaign.create({
    data: {
      businessId,
      branchId: body.branchId || null,
      name: String(body.name).trim(),
      segmentType: body.segmentType,
      templateName: tpl.name,
      messageBody: String(body.messageBody || tpl.body),
      status: body.sendNow ? "SENT" : "DRAFT",
      targetCount: evalRes.matched.length,
      eligibleCount: evalRes.eligible.length,
      skippedOptOutCount: evalRes.skippedOptOut,
      skippedFrequencyCount: evalRes.skippedFrequency,
      sentCount: 0,
      sentAt: body.sendNow ? new Date() : null,
    },
  });

  let sentCount = 0;
  if (body.sendNow) {
    const biz = await prisma.business.findUnique({ where: { id: businessId } });
    const branchList = await prisma.branch.findMany({ where: { businessId } });
    const branchMap = new Map(branchList.map((b) => [b.id, b.name]));
    for (const c of evalRes.eligible) {
      const branchLabel =
        (c.primaryBranchId && branchMap.get(c.primaryBranchId)) ||
        biz?.name ||
        "our salon";
      const personalized = campaign.messageBody
        .replace(/\{\{name\}\}/g, c.name)
        .replace(/\{\{branch\}\}/g, branchLabel);
      const res = await sendConsentAwareWhatsApp({
        businessId,
        branchId: c.primaryBranchId,
        customerId: c.id,
        campaignId: campaign.id,
        templateName: tpl.name,
        journeyType: "OFFER",
        body: personalized,
      });
      if (res.sent) sentCount++;
    }
    await prisma.campaign.update({
      where: { id: campaign.id },
      data: { sentCount },
    });
  }

  return NextResponse.json(
    { campaign: { ...campaign, sentCount } },
    { status: 201 }
  );
}

