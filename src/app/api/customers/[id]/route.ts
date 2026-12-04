import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const customer = await prisma.customer.findUnique({
    where: { id },
    include: {
      business: true,
      primaryBranch: true,
      preferredStaff: { select: { id: true, name: true, title: true } },
      preferredService: { select: { id: true, name: true, price: true } },
      visits: {
        include: {
          branch: true,
          staff: { select: { id: true, name: true } },
          service: true,
          posBill: { include: { items: true } },
          feedback: true,
        },
        orderBy: { visitDate: "desc" },
      },
      posBills: {
        include: { branch: true, items: true, payments: true },
        orderBy: { transactionDate: "desc" },
      },
      feedbacks: {
        include: {
          branch: true,
          staff: { select: { id: true, name: true } },
          service: true,
        },
        orderBy: { createdAt: "desc" },
      },
      complaints: {
        include: {
          branch: true,
          assignedTo: { select: { id: true, name: true } },
          staff: { select: { id: true, name: true } },
          service: true,
        },
        orderBy: { createdAt: "desc" },
      },
      whatsappMessages: {
        orderBy: { sentAt: "desc" },
      },
      followUps: {
        include: {
          assignedTo: { select: { id: true, name: true } },
          branch: true,
        },
        orderBy: { dueDate: "asc" },
      },
      loyaltyTxns: { orderBy: { createdAt: "desc" } },
      coupons: { orderBy: { createdAt: "desc" } },
      bookings: {
        include: { service: true, staff: { select: { name: true } }, branch: true },
        orderBy: { scheduledAt: "desc" },
      },
    },
  });

  if (!customer) {
    return NextResponse.json({ error: "Customer not found" }, { status: 404 });
  }

  if (
    user.role !== "IGHNA_ADMIN" &&
    user.businessId &&
    customer.businessId !== user.businessId
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const totalSpend = customer.posBills.reduce((s, b) => s + b.totalAmount, 0);
  const totalBalanceDue = customer.posBills.reduce(
    (s, b) => s + b.balanceDue,
    0
  );
  const submittedFeedbacks = customer.feedbacks.filter((f) => f.submittedAt);
  const avgFeedback =
    submittedFeedbacks.length > 0
      ? Number(
          (
            submittedFeedbacks.reduce(
              (s, f) =>
                s + ((f.staffRating || 0) + (f.serviceRating || 0)) / 2,
              0
            ) / submittedFeedbacks.length
          ).toFixed(2)
        )
      : null;

  // Build unified activity timeline by date
  const timeline = [
    ...customer.visits.map((v) => ({
      id: `visit-${v.id}`,
      type: "VISIT",
      date: v.visitDate,
      title: `Visit: ${v.service.name}`,
      subtitle: `${v.branch.name} • Served by ${v.staff.name} • ${v.status}`,
      meta: v.posReference || v.visitCode,
    })),
    ...customer.posBills.map((b) => ({
      id: `bill-${b.id}`,
      type: "POS_BILL",
      date: b.transactionDate,
      title: `POS Bill ${b.billNumber} — AED ${b.totalAmount.toFixed(0)}`,
      subtitle: `Status: ${b.paymentStatus} • Paid: AED ${b.paidAmount.toFixed(
        0
      )} • Balance: AED ${b.balanceDue.toFixed(0)}`,
      meta: b.paymentStatus,
    })),
    ...submittedFeedbacks.map((f) => ({
      id: `fb-${f.id}`,
      type: "FEEDBACK",
      date: f.submittedAt || f.createdAt,
      title: `Private Feedback: Staff ${f.staffRating}/5 • Service ${f.serviceRating}/5`,
      subtitle: f.comment || f.aiSummary || "No comment left",
      meta: f.aiSentiment || "SUBMITTED",
    })),
    ...customer.complaints.map((c) => ({
      id: `cmp-${c.id}`,
      type: "COMPLAINT",
      date: c.createdAt,
      title: `Complaint ${c.ticketNumber} (${c.severity})`,
      subtitle: c.description,
      meta: c.status,
    })),
    ...customer.whatsappMessages.map((m) => ({
      id: `wa-${m.id}`,
      type: "WHATSAPP",
      date: m.sentAt,
      title: `WhatsApp (${m.journeyType}) — ${m.status}`,
      subtitle: m.body,
      meta: m.status,
    })),
    ...customer.followUps.map((t) => ({
      id: `fu-${t.id}`,
      type: "FOLLOWUP",
      date: t.dueDate,
      title: `Follow-up: ${t.type.replace(/_/g, " ")}`,
      subtitle: `Owner: ${t.assignedTo.name} • ${t.notes || ""}`,
      meta: t.status,
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Google review invites sent to this customer
  const googleInvites = customer.whatsappMessages.filter(
    (m) => m.journeyType === "GOOGLE_INVITE"
  );

  const [branches, staffList, servicesList] = await Promise.all([
    prisma.branch.findMany({ where: { businessId: customer.businessId } }),
    prisma.user.findMany({
      where: {
        businessId: customer.businessId,
        role: { in: ["STAFF", "BRANCH_MANAGER"] },
      },
      select: { id: true, name: true },
    }),
    prisma.service.findMany({
      where: { businessId: customer.businessId, isActive: true },
      select: { id: true, name: true },
    }),
  ]);

  return NextResponse.json({
    customer,
    summary: {
      visitCount: customer.visits.length,
      relationshipStatus: customer.visits.length <= 1 ? "New" : "Returning",
      totalSpend,
      totalBalanceDue,
      lastVisit: customer.visits[0]?.visitDate || null,
      avgFeedback,
      openComplaints: customer.complaints.filter((c) => c.status !== "RESOLVED")
        .length,
      googleInvitesCount: googleInvites.length,
    },
    timeline,
    customFieldsSchema: JSON.parse(customer.business.customFieldsSchema || "[]"),
    branches,
    staffList,
    servicesList,
  });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existingCustomer = await prisma.customer.findUnique({ where: { id } });
  if (!existingCustomer) {
    return NextResponse.json({ error: "Customer not found" }, { status: 404 });
  }
  if (
    user.role !== "IGHNA_ADMIN" &&
    user.businessId &&
    existingCustomer.businessId !== user.businessId
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();

  const updated = await prisma.customer.update({
    where: { id },
    data: {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.mobile !== undefined ? { mobile: body.mobile } : {}),
      ...(body.email !== undefined ? { email: body.email || null } : {}),
      ...(body.primaryBranchId !== undefined
        ? { primaryBranchId: body.primaryBranchId || null }
        : {}),
      ...(body.birthday !== undefined
        ? { birthday: body.birthday ? new Date(body.birthday) : null }
        : {}),
      ...(body.anniversary !== undefined
        ? { anniversary: body.anniversary ? new Date(body.anniversary) : null }
        : {}),
      ...(body.whatsappOptIn !== undefined
        ? { whatsappOptIn: Boolean(body.whatsappOptIn) }
        : {}),
      ...(body.marketingOptIn !== undefined
        ? { marketingOptIn: Boolean(body.marketingOptIn) }
        : {}),
      ...(body.preferredLanguage !== undefined
        ? { preferredLanguage: body.preferredLanguage }
        : {}),
      ...(body.preferredStaffId !== undefined
        ? { preferredStaffId: body.preferredStaffId || null }
        : {}),
      ...(body.preferredServiceId !== undefined
        ? { preferredServiceId: body.preferredServiceId || null }
        : {}),
      ...(body.preferencesNotes !== undefined
        ? { preferencesNotes: body.preferencesNotes }
        : {}),
      ...(body.customFields !== undefined
        ? { customFields: JSON.stringify(body.customFields) }
        : {}),
    },
  });

  return NextResponse.json({ customer: updated });
}

