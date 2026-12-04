import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getScopeWhere, hasPermission } from "@/lib/rbac";
import { sendConsentAwareWhatsApp } from "@/lib/workflows";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const branchId = req.nextUrl.searchParams.get("branchId") || undefined;
  const journey = req.nextUrl.searchParams.get("journey") || "ALL";
  const scope = getScopeWhere(user, undefined, branchId);
  const where: Record<string, unknown> = { ...scope };
  if (journey !== "ALL") where.journeyType = journey;

  const businessFilter = scope.businessId ? { businessId: scope.businessId } : {};

  const [messages, templates, customers, business] = await Promise.all([
    prisma.whatsAppMessage.findMany({
      where,
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            mobile: true,
            whatsappOptIn: true,
            marketingOptIn: true,
          },
        },
        branch: { select: { id: true, name: true } },
        visit: { select: { id: true, visitCode: true } },
      },
      orderBy: { sentAt: "desc" },
    }),
    prisma.whatsAppTemplate.findMany({
      where: businessFilter,
      orderBy: { createdAt: "desc" },
    }),
    prisma.customer.findMany({
      where: businessFilter,
      select: {
        id: true,
        name: true,
        mobile: true,
        whatsappOptIn: true,
        marketingOptIn: true,
        primaryBranchId: true,
      },
      orderBy: { name: "asc" },
    }),
    scope.businessId
      ? prisma.business.findUnique({ where: { id: scope.businessId } })
      : prisma.business.findFirst(),
  ]);

  const stats = {
    total: messages.length,
    deliveredOrRead: messages.filter((m) =>
      ["DELIVERED", "READ"].includes(m.status)
    ).length,
    failed: messages.filter((m) => m.status === "FAILED").length,
    billableUnits: messages.reduce((s, m) => s + (m.isBillable ? m.costUnits : 0), 0),
    quotaUsed: business?.messagesUsed ?? 0,
    quotaLimit: business?.messageLimit ?? 10000,
  };

  return NextResponse.json({ messages, templates, customers, stats });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(user, "send_whatsapp")) {
    return NextResponse.json(
      { error: "Role does not have permission to manage or send WhatsApp" },
      { status: 403 }
    );
  }

  const body = await req.json();
  const action = body.action || "SEND_MESSAGE";

  if (action === "SEND_MESSAGE") {
    const customer = await prisma.customer.findUnique({
      where: { id: body.customerId },
    });
    if (!customer) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }

    const res = await sendConsentAwareWhatsApp({
      businessId: customer.businessId,
      branchId: customer.primaryBranchId,
      customerId: customer.id,
      templateName: body.templateName || undefined,
      journeyType: body.journeyType || "REMINDER",
      body: String(body.body || "").trim(),
      bypassFrequencyCheck: Boolean(body.bypassFrequencyCheck),
    });

    if (!res.sent && res.reason && ["WHATSAPP_OPT_OUT", "MARKETING_OPT_OUT", "TEMPLATE_NOT_APPROVED", "FREQUENCY_LIMIT_REACHED"].includes(res.reason)) {
      return NextResponse.json(
        { error: `Blocked by CRM rule: ${res.reason}`, reason: res.reason },
        { status: 422 }
      );
    }

    return NextResponse.json(res, { status: 201 });
  }

  if (action === "CREATE_TEMPLATE") {
    const businessId =
      user.businessId || (await prisma.business.findFirst())?.id;
    if (!businessId) {
      return NextResponse.json({ error: "Business required" }, { status: 400 });
    }

    const template = await prisma.whatsAppTemplate.create({
      data: {
        businessId,
        name: String(body.name).trim().toLowerCase().replace(/\s+/g, "_"),
        journeyType: body.journeyType || "REMINDER",
        language: body.language || "en",
        body: String(body.body).trim(),
        approvalStatus: body.approvalStatus || "APPROVED",
      },
    });
    return NextResponse.json({ template }, { status: 201 });
  }

  if (action === "SIMULATE_CUSTOMER_REPLY") {
    const msg = await prisma.whatsAppMessage.findUnique({
      where: { id: body.messageId },
    });
    if (!msg) {
      return NextResponse.json({ error: "Message not found" }, { status: 404 });
    }
    const updated = await prisma.whatsAppMessage.update({
      where: { id: msg.id },
      data: {
        status: "READ",
        readAt: new Date(),
        customerReply: String(body.replyText || "Thanks, see you soon!").trim(),
      },
    });
    return NextResponse.json({ message: updated });
  }

  if (action === "TOGGLE_TEMPLATE_STATUS") {
    const tpl = await prisma.whatsAppTemplate.findUnique({
      where: { id: body.templateId },
    });
    if (!tpl) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }
    const nextStatus =
      body.approvalStatus ||
      (tpl.approvalStatus === "APPROVED" ? "PENDING" : "APPROVED");
    const updated = await prisma.whatsAppTemplate.update({
      where: { id: tpl.id },
      data: { approvalStatus: nextStatus },
    });
    return NextResponse.json({ template: updated });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

