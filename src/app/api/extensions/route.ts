import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getScopeWhere } from "@/lib/rbac";
import { sendConsentAwareWhatsApp, triggerVisitCompletionWorkflow } from "@/lib/workflows";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const scope = getScopeWhere(user);
  const businessFilter = scope.businessId ? { businessId: scope.businessId } : {};

  const [
    customers,
    loyaltyTxns,
    bookings,
    coupons,
    payments,
    branches,
    services,
    staff,
    unpaidBills,
  ] = await Promise.all([
    prisma.customer.findMany({
      where: businessFilter,
      orderBy: { loyaltyPoints: "desc" },
    }),
    prisma.loyaltyTransaction.findMany({
      where: businessFilter,
      include: { customer: { select: { name: true, customerCode: true } } },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    prisma.booking.findMany({
      where: scope,
      include: {
        branch: { select: { id: true, name: true } },
        customer: { select: { id: true, name: true, mobile: true } },
        service: { select: { id: true, name: true, price: true } },
        staff: { select: { id: true, name: true } },
      },
      orderBy: { scheduledAt: "asc" },
    }),
    prisma.coupon.findMany({
      where: businessFilter,
      include: { customer: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.paymentTransaction.findMany({
      where: scope,
      include: {
        customer: { select: { name: true } },
        bill: { select: { billNumber: true, totalAmount: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    prisma.branch.findMany({ where: businessFilter }),
    prisma.service.findMany({ where: { ...businessFilter, isActive: true } }),
    prisma.user.findMany({
      where: { ...businessFilter, role: { in: ["STAFF", "BRANCH_MANAGER"] } },
      select: { id: true, name: true, branchId: true },
    }),
    prisma.posBill.findMany({
      where: { ...scope, balanceDue: { gt: 0 } },
      include: { customer: { select: { name: true } } },
    }),
  ]);

  return NextResponse.json({
    customers,
    loyaltyTxns,
    bookings,
    coupons,
    payments,
    branches,
    services,
    staff,
    unpaidBills,
  });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const action = body.action;
  const businessId =
    user.businessId || (await prisma.business.findFirst())?.id;

  if (!businessId) {
    return NextResponse.json({ error: "Business required" }, { status: 400 });
  }

  // Loyalty earn / redeem
  if (action === "LOYALTY_ADJUST") {
    const pts = Number(body.points);
    const type = body.type || (pts >= 0 ? "EARN" : "REDEEM");
    const customer = await prisma.customer.findUnique({
      where: { id: body.customerId },
    });
    if (!customer) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }
    const delta = type === "REDEEM" ? -Math.abs(pts) : pts;
    if (customer.loyaltyPoints + delta < 0) {
      return NextResponse.json(
        { error: "Insufficient loyalty points balance" },
        { status: 400 }
      );
    }

    const txn = await prisma.loyaltyTransaction.create({
      data: {
        businessId,
        customerId: customer.id,
        points: delta,
        type,
        description: body.description || `${type} ${Math.abs(delta)} points`,
      },
    });
    const newPoints = customer.loyaltyPoints + delta;
    const tier =
      newPoints >= 1000
        ? "PLATINUM"
        : newPoints >= 500
          ? "GOLD"
          : newPoints >= 200
            ? "SILVER"
            : "BRONZE";
    await prisma.customer.update({
      where: { id: customer.id },
      data: { loyaltyPoints: newPoints, loyaltyTier: tier },
    });
    return NextResponse.json({ transaction: txn, newPoints, tier });
  }

  // Bookings create
  if (action === "CREATE_BOOKING") {
    const booking = await prisma.booking.create({
      data: {
        bookingCode: `BK-${new Date().getFullYear()}-${Math.floor(
          100 + Math.random() * 900
        )}`,
        businessId,
        branchId: body.branchId,
        customerId: body.customerId,
        serviceId: body.serviceId,
        staffId: body.staffId,
        scheduledAt: new Date(body.scheduledAt),
        status: "CONFIRMED",
        notes: body.notes || null,
        source: body.source || "CRM",
      },
    });
    return NextResponse.json({ booking }, { status: 201 });
  }

  // Send Booking reminder
  if (action === "SEND_BOOKING_REMINDER") {
    const booking = await prisma.booking.findUnique({
      where: { id: body.bookingId },
      include: { customer: true, branch: true, service: true },
    });
    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }
    const wa = await sendConsentAwareWhatsApp({
      businessId: booking.businessId,
      branchId: booking.branchId,
      customerId: booking.customerId,
      journeyType: "REMINDER",
      body: `Hi ${booking.customer.name}, reminder for your ${booking.service.name} appointment at ${booking.branch.name} on ${new Date(
        booking.scheduledAt
      ).toLocaleString()}.`,
    });
    await prisma.booking.update({
      where: { id: booking.id },
      data: { reminderSent: true },
    });
    return NextResponse.json({ whatsappResult: wa });
  }

  // Convert booking to Visit (or Kiosk Check-in!)
  if (action === "CHECK_IN_OR_COMPLETE_BOOKING") {
    const booking = await prisma.booking.findUnique({
      where: { id: body.bookingId },
      include: { service: true, branch: true },
    });
    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }
    const newStatus = body.completeVisit ? "COMPLETED" : "CHECKED_IN";
    await prisma.booking.update({
      where: { id: booking.id },
      data: { status: newStatus },
    });

    const visitCount = await prisma.visit.count({ where: { businessId } });
    const visitCode = `VIS-${new Date().getFullYear()}-${String(
      visitCount + 1
    ).padStart(3, "0")}`;
    const billNumber = `POS-${booking.branch.code}-${Math.floor(
      1000 + Math.random() * 9000
    )}`;

    const visit = await prisma.visit.create({
      data: {
        visitCode,
        businessId,
        branchId: booking.branchId,
        customerId: booking.customerId,
        staffId: booking.staffId,
        serviceId: booking.serviceId,
        status: body.completeVisit ? "COMPLETED" : "IN_PROGRESS",
        paymentStatus: "UNPAID",
        posReference: billNumber,
        notes: `Created from booking ${booking.bookingCode} (${booking.source})`,
      },
    });

    await prisma.posBill.create({
      data: {
        billNumber,
        businessId,
        branchId: booking.branchId,
        customerId: booking.customerId,
        visitId: visit.id,
        subtotal: booking.service.price,
        totalAmount: booking.service.price,
        paidAmount: 0,
        balanceDue: booking.service.price,
        paymentStatus: "UNPAID",
        items: {
          create: [
            {
              serviceId: booking.serviceId,
              staffId: booking.staffId,
              itemName: booking.service.name,
              quantity: 1,
              unitPrice: booking.service.price,
              lineTotal: booking.service.price,
            },
          ],
        },
      },
    });

    let workflow = null;
    if (body.completeVisit) {
      workflow = await triggerVisitCompletionWorkflow(visit.id);
    }
    return NextResponse.json({ visit, workflow });
  }

  // Coupons create
  if (action === "CREATE_COUPON") {
    const coupon = await prisma.coupon.create({
      data: {
        businessId,
        code: String(body.code).trim().toUpperCase(),
        type: body.type || "PERCENT",
        value: Number(body.value),
        reason: body.reason || "CAMPAIGN",
        customerId: body.customerId || null,
        maxUses: Number(body.maxUses || 100),
        expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
      },
    });
    return NextResponse.json({ coupon }, { status: 201 });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

