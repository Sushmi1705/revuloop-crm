import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getScopeWhere } from "@/lib/rbac";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const branchId = req.nextUrl.searchParams.get("branchId") || undefined;
  const scope = getScopeWhere(user, undefined, branchId);
  const businessFilter = scope.businessId ? { businessId: scope.businessId } : {};

  const [customers, bills, feedbacks, complaints, staff, messages, visits] =
    await Promise.all([
      prisma.customer.findMany({
        where: scope.branchId
          ? { ...businessFilter, primaryBranchId: scope.branchId }
          : businessFilter,
        include: { _count: { select: { visits: true } }, posBills: true },
      }),
      prisma.posBill.findMany({
        where: scope,
        include: { branch: true, customer: { select: { name: true } } },
      }),
      prisma.privateFeedback.findMany({
        where: { ...scope, submittedAt: { not: null } },
        include: { service: true, staff: { select: { name: true } } },
      }),
      prisma.complaintTicket.findMany({
        where: scope,
        include: { branch: true, assignedTo: { select: { name: true } } },
      }),
      prisma.user.findMany({
        where: { ...businessFilter, role: { in: ["STAFF", "BRANCH_MANAGER"] } },
      }),
      prisma.whatsAppMessage.findMany({ where: scope }),
      prisma.visit.findMany({
        where: scope,
        include: { service: true, branch: true },
      }),
    ]);

  const serviceBreakdown: Record<
    string,
    { name: string; visits: number; revenue: number }
  > = {};
  for (const v of visits) {
    if (!serviceBreakdown[v.serviceId]) {
      serviceBreakdown[v.serviceId] = {
        name: v.service.name,
        visits: 0,
        revenue: 0,
      };
    }
    serviceBreakdown[v.serviceId].visits++;
    serviceBreakdown[v.serviceId].revenue += v.service.price;
  }

  const complaintResolutionBreakdown: Record<string, number> = {};
  for (const c of complaints) {
    const key = c.resolutionAction || "UNRESOLVED";
    complaintResolutionBreakdown[key] =
      (complaintResolutionBreakdown[key] || 0) + 1;
  }

  return NextResponse.json({
    customerReport: {
      total: customers.length,
      newCount: customers.filter((c) => c._count.visits <= 1).length,
      returningCount: customers.filter((c) => c._count.visits > 1).length,
      whatsappOptInCount: customers.filter((c) => c.whatsappOptIn).length,
      marketingOptInCount: customers.filter((c) => c.marketingOptIn).length,
    },
    salesReport: {
      billCount: bills.length,
      totalBilled: bills.reduce((s, b) => s + b.totalAmount, 0),
      totalPaid: bills.reduce((s, b) => s + b.paidAmount, 0),
      totalBalanceDue: bills.reduce((s, b) => s + b.balanceDue, 0),
      serviceBreakdown: Object.values(serviceBreakdown),
    },
    feedbackReport: {
      totalSubmitted: feedbacks.length,
      positive: feedbacks.filter((f) => f.aiSentiment === "POSITIVE").length,
      neutral: feedbacks.filter((f) => f.aiSentiment === "NEUTRAL").length,
      negativeOrComplaint: feedbacks.filter((f) =>
        ["NEGATIVE", "COMPLAINT"].includes(f.aiSentiment || "")
      ).length,
      approvedRepliesSent: feedbacks.filter(
        (f) => f.replyStatus === "APPROVED_SENT"
      ).length,
    },
    complaintReport: {
      total: complaints.length,
      open: complaints.filter((c) => c.status !== "RESOLVED").length,
      resolved: complaints.filter((c) => c.status === "RESOLVED").length,
      byAction: complaintResolutionBreakdown,
    },
    messagingReport: {
      totalSent: messages.length,
      deliveredOrRead: messages.filter((m) =>
        ["DELIVERED", "READ"].includes(m.status)
      ).length,
      failed: messages.filter((m) => m.status === "FAILED").length,
      billableUnits: messages.reduce((s, m) => s + m.costUnits, 0),
    },
    staffCount: staff.length,
  });
}

