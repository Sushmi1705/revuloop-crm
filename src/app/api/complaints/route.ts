import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getScopeWhere, hasPermission } from "@/lib/rbac";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const status = req.nextUrl.searchParams.get("status") || "ALL";
  const branchId = req.nextUrl.searchParams.get("branchId") || undefined;
  const scope = getScopeWhere(user, undefined, branchId);

  const tickets = await prisma.complaintTicket.findMany({
    where: scope,
    include: {
      branch: true,
      customer: { select: { id: true, name: true, mobile: true, customerCode: true } },
      visit: { select: { id: true, visitCode: true, visitDate: true } },
      service: { select: { id: true, name: true } },
      staff: { select: { id: true, name: true } },
      assignedTo: { select: { id: true, name: true, title: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const now = Date.now();
  const enriched = tickets
    .map((t) => ({
      ...t,
      computedStatus:
        t.status !== "RESOLVED" && new Date(t.dueDate).getTime() < now
          ? "OVERDUE"
          : t.status,
    }))
    .filter((t) => {
      if (status === "ALL") return true;
      if (status === "OVERDUE") return t.computedStatus === "OVERDUE";
      return t.status === status;
    });

  const businessId = scope.businessId || tickets[0]?.businessId;
  const [owners, branches, customers, services, staff, visits] = await Promise.all([
    prisma.user.findMany({
      where: businessId ? { businessId, isActive: true } : { isActive: true },
      select: { id: true, name: true, role: true },
    }),
    prisma.branch.findMany({ where: businessId ? { businessId } : {} }),
    prisma.customer.findMany({
      where: businessId ? { businessId } : {},
      select: { id: true, name: true, customerCode: true },
    }),
    prisma.service.findMany({ where: businessId ? { businessId } : {} }),
    prisma.user.findMany({
      where: businessId ? { businessId, role: { in: ["STAFF", "BRANCH_MANAGER"] } } : {},
      select: { id: true, name: true },
    }),
    prisma.visit.findMany({
      where: businessId ? { businessId } : {},
      select: { id: true, visitCode: true, customerId: true, serviceId: true, staffId: true },
      orderBy: { visitDate: "desc" },
      take: 50,
    }),
  ]);

  return NextResponse.json({
    complaints: enriched,
    owners,
    branches,
    customers,
    services,
    staff,
    visits,
  });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(user, "manage_complaints")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const branch = await prisma.branch.findUnique({ where: { id: body.branchId } });
  if (!branch) {
    return NextResponse.json({ error: "Branch required" }, { status: 400 });
  }

  const business = await prisma.business.findUnique({
    where: { id: branch.businessId },
  });

  const severity = body.severity || "MEDIUM";
  const slaHours =
    severity === "CRITICAL"
      ? business?.slaHoursCritical ?? 2
      : severity === "HIGH"
        ? business?.slaHoursHigh ?? 8
        : severity === "LOW"
          ? business?.slaHoursLow ?? 48
          : business?.slaHoursMedium ?? 24;

  const ticketNumber = `CMP-${new Date().getFullYear()}-${Math.floor(
    100 + Math.random() * 900
  )}`;

  const ticket = await prisma.complaintTicket.create({
    data: {
      ticketNumber,
      businessId: branch.businessId,
      branchId: branch.id,
      customerId: body.customerId,
      visitId: body.visitId || null,
      serviceId: body.serviceId || null,
      staffId: body.staffId || null,
      description: String(body.description).trim(),
      severity,
      assignedToId: body.assignedToId || user.id,
      dueDate: body.dueDate
        ? new Date(body.dueDate)
        : new Date(Date.now() + slaHours * 3600 * 1000),
      status: "OPEN",
    },
  });

  return NextResponse.json({ complaint: ticket }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(user, "manage_complaints")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const existing = await prisma.complaintTicket.findUnique({
    where: { id: body.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Complaint not found" }, { status: 404 });
  }

  let goodwillCode = body.goodwillCouponCode || existing.goodwillCouponCode;
  if (
    body.status === "RESOLVED" &&
    body.resolutionAction === "GOODWILL_CODE" &&
    !goodwillCode
  ) {
    goodwillCode = `CARE20-${Math.floor(1000 + Math.random() * 9000)}`;
    await prisma.coupon.create({
      data: {
        businessId: existing.businessId,
        code: goodwillCode,
        type: "PERCENT",
        value: 20,
        reason: "GOODWILL",
        customerId: existing.customerId,
        maxUses: 1,
        expiresAt: new Date(Date.now() + 45 * 86400000),
      },
    });
  }

  const updated = await prisma.complaintTicket.update({
    where: { id: existing.id },
    data: {
      ...(body.status !== undefined ? { status: body.status } : {}),
      ...(body.assignedToId !== undefined
        ? { assignedToId: body.assignedToId || null }
        : {}),
      ...(body.severity !== undefined ? { severity: body.severity } : {}),
      ...(body.resolutionAction !== undefined
        ? { resolutionAction: body.resolutionAction }
        : {}),
      ...(body.closingNotes !== undefined
        ? { closingNotes: body.closingNotes }
        : {}),
      ...(goodwillCode !== undefined ? { goodwillCouponCode: goodwillCode } : {}),
      ...(body.status === "RESOLVED" ? { resolvedAt: new Date() } : {}),
    },
  });

  return NextResponse.json({ complaint: updated });
}

