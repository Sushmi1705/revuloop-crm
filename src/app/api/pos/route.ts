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
  const where: Record<string, unknown> = { ...scope };
  if (status !== "ALL") where.paymentStatus = status;

  const bills = await prisma.posBill.findMany({
    where,
    include: {
      branch: true,
      customer: { select: { id: true, name: true, customerCode: true, mobile: true } },
      visit: { select: { id: true, visitCode: true, status: true } },
      items: {
        include: {
          service: { select: { name: true } },
          staff: { select: { id: true, name: true } },
        },
      },
      payments: { orderBy: { createdAt: "desc" } },
    },
    orderBy: { transactionDate: "desc" },
  });

  const totals = {
    totalBilled: bills.reduce((s, b) => s + b.totalAmount, 0),
    totalPaid: bills.reduce((s, b) => s + b.paidAmount, 0),
    totalBalanceDue: bills.reduce((s, b) => s + b.balanceDue, 0),
    unpaidCount: bills.filter((b) => b.paymentStatus !== "PAID").length,
  };

  const businessId = scope.businessId || bills[0]?.businessId;
  const [branches, customers, services, staff] = await Promise.all([
    prisma.branch.findMany({ where: businessId ? { businessId } : {} }),
    prisma.customer.findMany({
      where: businessId ? { businessId } : {},
      select: { id: true, name: true, customerCode: true },
      orderBy: { name: "asc" },
    }),
    prisma.service.findMany({
      where: businessId ? { businessId, isActive: true } : {},
      select: { id: true, name: true, price: true },
    }),
    prisma.user.findMany({
      where: businessId ? { businessId, role: { in: ["STAFF", "BRANCH_MANAGER"] } } : {},
      select: { id: true, name: true },
    }),
  ]);

  return NextResponse.json({ bills, totals, branches, customers, services, staff });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(user, "manage_pos")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const action = body.action || "RECORD_PAYMENT";

  if (action === "RECORD_PAYMENT") {
    const bill = await prisma.posBill.findUnique({ where: { id: body.billId } });
    if (!bill) {
      return NextResponse.json({ error: "Bill not found" }, { status: 404 });
    }
    const payAmt = Math.min(Number(body.amount), bill.balanceDue);
    if (payAmt <= 0) {
      return NextResponse.json({ error: "Invalid payment amount" }, { status: 400 });
    }

    const newPaid = bill.paidAmount + payAmt;
    const newBalance = Math.max(0, bill.totalAmount - newPaid);
    const newStatus = newBalance === 0 ? "PAID" : "PARTIAL";

    const txn = await prisma.paymentTransaction.create({
      data: {
        businessId: bill.businessId,
        branchId: bill.branchId,
        customerId: bill.customerId,
        billId: bill.id,
        amount: payAmt,
        method: body.method || "CARD",
        provider: body.provider || "STRIPE_SIM",
        providerRef: `pay_${Date.now()}`,
        status: "SUCCEEDED",
        paymentLinkUrl:
          body.method === "PAYMENT_LINK"
            ? `https://pay.revuloop.local/checkout/${bill.billNumber}`
            : null,
      },
    });

    const updatedBill = await prisma.posBill.update({
      where: { id: bill.id },
      data: {
        paidAmount: newPaid,
        balanceDue: newBalance,
        paymentStatus: newStatus,
      },
    });

    if (bill.visitId) {
      await prisma.visit.update({
        where: { id: bill.visitId },
        data: { paymentStatus: newStatus },
      });
    }

    return NextResponse.json({ bill: updatedBill, transaction: txn });
  }

  if (action === "APPLY_COUPON") {
    const bill = await prisma.posBill.findUnique({ where: { id: body.billId } });
    const coupon = await prisma.coupon.findUnique({
      where: { code: String(body.couponCode).trim().toUpperCase() },
    });
    if (!bill || !coupon || !coupon.isActive || coupon.usedCount >= coupon.maxUses) {
      return NextResponse.json({ error: "Invalid or expired coupon" }, { status: 400 });
    }

    const discount =
      coupon.type === "PERCENT"
        ? (bill.subtotal * coupon.value) / 100
        : coupon.value;
    const totalAmount = Math.max(0, bill.subtotal - discount);
    const balanceDue = Math.max(0, totalAmount - bill.paidAmount);
    const paymentStatus =
      balanceDue === 0 ? "PAID" : bill.paidAmount > 0 ? "PARTIAL" : "UNPAID";

    const updatedBill = await prisma.posBill.update({
      where: { id: bill.id },
      data: {
        discountAmount: discount,
        couponCode: coupon.code,
        totalAmount,
        balanceDue,
        paymentStatus,
      },
    });

    await prisma.coupon.update({
      where: { id: coupon.id },
      data: { usedCount: { increment: 1 } },
    });

    return NextResponse.json({ bill: updatedBill });
  }

  // POS Sync endpoint for external POS bill ingestion (Section 7 & 24)
  if (action === "SYNC_POS_BILL") {
    const branch = await prisma.branch.findUnique({ where: { id: body.branchId } });
    const customer = await prisma.customer.findUnique({ where: { id: body.customerId } });
    if (!branch || !customer) {
      return NextResponse.json({ error: "Branch and customer required" }, { status: 400 });
    }
    const items: Array<{
      itemName: string;
      quantity: number;
      unitPrice: number;
      serviceId?: string;
      staffId?: string;
    }> = body.items || [];
    const subtotal = items.reduce(
      (s, it) => s + Number(it.quantity) * Number(it.unitPrice),
      0
    );
    const paidAmount = Number(body.paidAmount ?? subtotal);
    const balanceDue = Math.max(0, subtotal - paidAmount);
    const paymentStatus =
      balanceDue === 0 ? "PAID" : paidAmount > 0 ? "PARTIAL" : "UNPAID";

    const bill = await prisma.posBill.create({
      data: {
        billNumber:
          body.billNumber || `POS-${branch.code}-${Math.floor(1000 + Math.random() * 9000)}`,
        businessId: branch.businessId,
        branchId: branch.id,
        customerId: customer.id,
        visitId: body.visitId || null,
        subtotal,
        totalAmount: subtotal,
        paidAmount,
        balanceDue,
        paymentStatus,
        posSource: "EXTERNAL_POS_API",
        items: {
          create: items.map((it) => ({
            itemName: it.itemName,
            quantity: Number(it.quantity),
            unitPrice: Number(it.unitPrice),
            lineTotal: Number(it.quantity) * Number(it.unitPrice),
            serviceId: it.serviceId || null,
            staffId: it.staffId || null,
          })),
        },
      },
    });

    return NextResponse.json({ bill }, { status: 201 });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

