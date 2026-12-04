import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getScopeWhere } from "@/lib/rbac";
import { triggerVisitCompletionWorkflow } from "@/lib/workflows";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const branchId = req.nextUrl.searchParams.get("branchId") || undefined;
  const status = req.nextUrl.searchParams.get("status") || "ALL";
  const staffId = req.nextUrl.searchParams.get("staffId") || "";

  const scope = getScopeWhere(user, undefined, branchId);
  const where: Record<string, unknown> = { ...scope };
  if (status !== "ALL") where.status = status;
  if (user.role === "STAFF") {
    where.staffId = user.id;
  } else if (staffId) {
    where.staffId = staffId;
  }

  const visits = await prisma.visit.findMany({
    where,
    include: {
      branch: true,
      customer: {
        select: {
          id: true,
          customerCode: true,
          name: true,
          mobile: true,
          whatsappOptIn: true,
        },
      },
      staff: { select: { id: true, name: true, title: true } },
      service: true,
      posBill: { include: { items: true } },
      feedback: true,
    },
    orderBy: { visitDate: "desc" },
  });

  const businessId = scope.businessId || visits[0]?.businessId;
  const [branches, customers, staff, services] = await Promise.all([
    prisma.branch.findMany({ where: businessId ? { businessId } : {} }),
    prisma.customer.findMany({
      where: businessId ? { businessId } : {},
      select: { id: true, name: true, customerCode: true, mobile: true },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({
      where: businessId
        ? { businessId, role: { in: ["STAFF", "BRANCH_MANAGER"] } }
        : {},
      select: { id: true, name: true, branchId: true, title: true },
    }),
    prisma.service.findMany({
      where: businessId ? { businessId, isActive: true } : {},
    }),
  ]);

  return NextResponse.json({ visits, branches, customers, staff, services });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const branch = await prisma.branch.findUnique({
    where: { id: body.branchId },
  });
  const service = await prisma.service.findUnique({
    where: { id: body.serviceId },
  });
  if (!branch || !service) {
    return NextResponse.json(
      { error: "Valid branch and service are required" },
      { status: 400 }
    );
  }

  const visitCount = await prisma.visit.count({
    where: { businessId: branch.businessId },
  });
  const visitCode = `VIS-${new Date().getFullYear()}-${String(
    visitCount + 1
  ).padStart(3, "0")}`;

  const status = body.status || "COMPLETED";
  const amount =
    body.billAmount !== undefined ? Number(body.billAmount) : service.price;
  const paidAmount =
    body.paidAmount !== undefined
      ? Number(body.paidAmount)
      : body.paymentStatus === "PAID"
        ? amount
        : 0;
  const balanceDue = Math.max(0, amount - paidAmount);
  const paymentStatus =
    balanceDue === 0 ? "PAID" : paidAmount > 0 ? "PARTIAL" : "UNPAID";

  const billNumber =
    body.posReference ||
    `POS-${branch.code}-${Math.floor(1000 + Math.random() * 9000)}`;

  const visit = await prisma.visit.create({
    data: {
      visitCode,
      businessId: branch.businessId,
      branchId: branch.id,
      customerId: body.customerId,
      staffId: body.staffId,
      serviceId: service.id,
      visitDate: body.visitDate ? new Date(body.visitDate) : new Date(),
      status,
      paymentStatus,
      posReference: billNumber,
      notes: body.notes || null,
    },
  });

  // Create linked POS bill carrying staffId on line item (Section 6)
  if (body.createPosBill !== false) {
    const bill = await prisma.posBill.create({
      data: {
        billNumber,
        businessId: branch.businessId,
        branchId: branch.id,
        customerId: body.customerId,
        visitId: visit.id,
        subtotal: amount,
        discountAmount: 0,
        totalAmount: amount,
        paidAmount,
        balanceDue,
        paymentStatus,
        items: {
          create: [
            {
              serviceId: service.id,
              staffId: body.staffId,
              itemName: service.name,
              quantity: 1,
              unitPrice: amount,
              lineTotal: amount,
            },
          ],
        },
      },
    });

    if (paidAmount > 0) {
      await prisma.paymentTransaction.create({
        data: {
          businessId: branch.businessId,
          branchId: branch.id,
          customerId: body.customerId,
          billId: bill.id,
          amount: paidAmount,
          method: body.paymentMethod || "CARD",
          provider: "STRIPE_SIM",
          providerRef: `ch_sim_${Date.now()}`,
          status: "SUCCEEDED",
        },
      });
    }
  }

  let workflowResult = null;
  if (status === "COMPLETED") {
    workflowResult = await triggerVisitCompletionWorkflow(visit.id);
  }

  return NextResponse.json(
    { visit, workflowResult },
    { status: 201 }
  );
}

