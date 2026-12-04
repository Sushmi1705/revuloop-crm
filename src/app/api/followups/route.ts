import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getScopeWhere } from "@/lib/rbac";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const tab = req.nextUrl.searchParams.get("tab") || "MY"; // MY | TEAM | CALENDAR
  const branchId = req.nextUrl.searchParams.get("branchId") || undefined;
  const scope = getScopeWhere(user, undefined, branchId);

  const where: Record<string, unknown> = { ...scope };
  if (tab === "MY" || user.role === "STAFF") {
    where.assignedToId = user.id;
  }

  const tasks = await prisma.followUpTask.findMany({
    where,
    include: {
      branch: true,
      customer: { select: { id: true, name: true, mobile: true, customerCode: true } },
      visit: { select: { id: true, visitCode: true } },
      complaint: { select: { id: true, ticketNumber: true } },
      assignedTo: { select: { id: true, name: true, title: true } },
    },
    orderBy: { dueDate: "asc" },
  });

  const now = Date.now();
  const enriched = tasks.map((t) => ({
    ...t,
    computedStatus:
      t.status !== "COMPLETED" && new Date(t.dueDate).getTime() < now
        ? "OVERDUE"
        : t.status,
  }));

  const businessId = scope.businessId || tasks[0]?.businessId;
  const [customers, branches, users] = await Promise.all([
    prisma.customer.findMany({
      where: businessId ? { businessId } : {},
      select: { id: true, name: true, customerCode: true },
    }),
    prisma.branch.findMany({ where: businessId ? { businessId } : {} }),
    prisma.user.findMany({
      where: businessId ? { businessId, isActive: true } : { isActive: true },
      select: { id: true, name: true, role: true },
    }),
  ]);

  return NextResponse.json({ tasks: enriched, customers, branches, users });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const branch = await prisma.branch.findUnique({ where: { id: body.branchId } });
  if (!branch) {
    return NextResponse.json({ error: "Branch required" }, { status: 400 });
  }

  const task = await prisma.followUpTask.create({
    data: {
      businessId: branch.businessId,
      branchId: branch.id,
      customerId: body.customerId,
      visitId: body.visitId || null,
      complaintId: body.complaintId || null,
      type: body.type || "CUSTOMER_CALLBACK",
      assignedToId: body.assignedToId || user.id,
      dueDate: new Date(body.dueDate),
      priority: body.priority || "MEDIUM",
      status: "PENDING",
      notes: body.notes || null,
    },
  });

  return NextResponse.json({ task }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const updated = await prisma.followUpTask.update({
    where: { id: body.id },
    data: {
      ...(body.status !== undefined ? { status: body.status } : {}),
      ...(body.priority !== undefined ? { priority: body.priority } : {}),
      ...(body.notes !== undefined ? { notes: body.notes } : {}),
      ...(body.assignedToId !== undefined
        ? { assignedToId: body.assignedToId }
        : {}),
      ...(body.status === "COMPLETED"
        ? { completionDate: new Date() }
        : body.status !== undefined
          ? { completionDate: null }
          : {}),
    },
  });

  return NextResponse.json({ task: updated });
}

