import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getScopeWhere } from "@/lib/rbac";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const q = req.nextUrl.searchParams.get("q")?.trim() || "";
  const statusFilter = req.nextUrl.searchParams.get("status") || "ALL"; // ALL | NEW | RETURNING
  const branchId = req.nextUrl.searchParams.get("branchId") || "";
  const consentFilter = req.nextUrl.searchParams.get("consent") || "ALL"; // ALL | WHATSAPP | MARKETING | OPTED_OUT
  const staffId = req.nextUrl.searchParams.get("staffId") || "";
  const serviceId = req.nextUrl.searchParams.get("serviceId") || "";
  const lastVisitFilter = req.nextUrl.searchParams.get("lastVisit") || "ALL"; // ALL | 7D | 30D | INACTIVE_60 | NEVER

  const scope = getScopeWhere(user, undefined, branchId || undefined);
  const where: Record<string, unknown> = {};
  if (scope.businessId) where.businessId = scope.businessId;
  if (scope.branchId) where.primaryBranchId = scope.branchId;

  if (consentFilter === "WHATSAPP") where.whatsappOptIn = true;
  if (consentFilter === "MARKETING") where.marketingOptIn = true;
  if (consentFilter === "OPTED_OUT") where.whatsappOptIn = false;

  if (q) {
    where.OR = [
      { name: { contains: q } },
      { mobile: { contains: q } },
      { customerCode: { contains: q } },
      { email: { contains: q } },
    ];
  }

  const customers = await prisma.customer.findMany({
    where,
    include: {
      primaryBranch: { select: { id: true, name: true } },
      preferredStaff: { select: { id: true, name: true } },
      preferredService: { select: { id: true, name: true } },
      visits: {
        orderBy: { visitDate: "desc" },
        select: {
          id: true,
          visitDate: true,
          staffId: true,
          serviceId: true,
          status: true,
        },
      },
      posBills: {
        select: { totalAmount: true, paidAmount: true, balanceDue: true },
      },
      complaints: {
        where: { status: { not: "RESOLVED" } },
        select: { id: true },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  const nowMs = Date.now();
  const enriched = customers
    .map((c) => {
      const activeVisits = c.visits.filter((v) => v.status !== "CANCELLED");
      const visitCount = activeVisits.length;
      const relationshipStatus = visitCount <= 1 ? "New" : "Returning";
      const lastVisit = activeVisits[0]?.visitDate || null;
      const totalSpend = c.posBills.reduce((s, b) => s + b.totalAmount, 0);
      const balanceDue = c.posBills.reduce((s, b) => s + b.balanceDue, 0);
      return {
        ...c,
        visitCount,
        relationshipStatus,
        lastVisit,
        totalSpend,
        balanceDue,
        openComplaintsCount: c.complaints.length,
      };
    })
    .filter((c) => {
      if (statusFilter === "NEW" && c.visitCount > 1) return false;
      if (statusFilter === "RETURNING" && c.visitCount <= 1) return false;
      if (
        staffId &&
        c.preferredStaffId !== staffId &&
        !c.visits.some((v) => v.staffId === staffId)
      ) {
        return false;
      }
      if (
        serviceId &&
        c.preferredServiceId !== serviceId &&
        !c.visits.some((v) => v.serviceId === serviceId)
      ) {
        return false;
      }
      if (lastVisitFilter !== "ALL") {
        if (lastVisitFilter === "NEVER") {
          if (c.lastVisit !== null) return false;
        } else {
          if (!c.lastVisit) return lastVisitFilter === "INACTIVE_60";
          const daysAgo = (nowMs - new Date(c.lastVisit).getTime()) / 86400000;
          if (lastVisitFilter === "7D" && daysAgo > 7) return false;
          if (lastVisitFilter === "30D" && daysAgo > 30) return false;
          if (lastVisitFilter === "INACTIVE_60" && daysAgo < 60) return false;
        }
      }
      return true;
    });

  const businessId = scope.businessId || enriched[0]?.businessId;
  const [branches, staff, services, business] = await Promise.all([
    prisma.branch.findMany({
      where: businessId ? { businessId } : {},
    }),
    prisma.user.findMany({
      where: businessId
        ? { businessId, role: { in: ["STAFF", "BRANCH_MANAGER"] } }
        : {},
      select: { id: true, name: true, branchId: true },
    }),
    prisma.service.findMany({
      where: businessId ? { businessId, isActive: true } : {},
    }),
    businessId
      ? prisma.business.findUnique({ where: { id: businessId } })
      : null,
  ]);

  return NextResponse.json({
    customers: enriched,
    branches,
    staff,
    services,
    customFieldsSchema: business
      ? JSON.parse(business.customFieldsSchema || "[]")
      : [],
  });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const businessId =
    user.businessId ||
    body.businessId ||
    (await prisma.business.findFirst())?.id;
  if (!businessId) {
    return NextResponse.json(
      { error: "Business workspace required" },
      { status: 400 }
    );
  }

  // Prevent duplicate mobile inside same business
  const existing = await prisma.customer.findFirst({
    where: { businessId, mobile: String(body.mobile).trim() },
  });
  if (existing) {
    return NextResponse.json(
      {
        error: `Customer already exists with mobile ${body.mobile} (${existing.customerCode} - ${existing.name})`,
      },
      { status: 409 }
    );
  }

  const count = await prisma.customer.count({ where: { businessId } });
  const customerCode = `CUST-${1001 + count}`;

  const created = await prisma.customer.create({
    data: {
      customerCode,
      businessId,
      primaryBranchId: body.primaryBranchId || user.branchId || null,
      name: String(body.name).trim(),
      mobile: String(body.mobile).trim(),
      email: body.email ? String(body.email).trim() : null,
      whatsappOptIn: body.whatsappOptIn ?? true,
      marketingOptIn: body.marketingOptIn ?? false,
      preferredLanguage: body.preferredLanguage || "en",
      preferredStaffId: body.preferredStaffId || null,
      preferredServiceId: body.preferredServiceId || null,
      birthday: body.birthday ? new Date(body.birthday) : null,
      anniversary: body.anniversary ? new Date(body.anniversary) : null,
      preferencesNotes: body.preferencesNotes || null,
      customFields: JSON.stringify(body.customFields || {}),
    },
  });

  return NextResponse.json({ customer: created }, { status: 201 });
}

