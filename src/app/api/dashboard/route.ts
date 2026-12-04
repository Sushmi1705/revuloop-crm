import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getScopeWhere } from "@/lib/rbac";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const branchParam = req.nextUrl.searchParams.get("branchId") || undefined;
  const businessParam = req.nextUrl.searchParams.get("businessId") || undefined;
  const scope = getScopeWhere(user, businessParam, branchParam);

  // Platform Admin extra payload
  let platformAdminData = null;
  if (user.role === "IGHNA_ADMIN") {
    const businesses = await prisma.business.findMany({
      include: {
        branches: true,
        users: { select: { id: true, role: true } },
        invoices: { orderBy: { dueDate: "desc" } },
      },
    });
    const totalAiTokens = businesses.reduce((s, b) => s + b.aiTokensUsed, 0);
    const totalMessages = businesses.reduce((s, b) => s + b.messagesUsed, 0);
    const totalStorageMb = businesses.reduce((s, b) => s + b.storageUsedMb, 0);
    platformAdminData = {
      businesses,
      totalBusinesses: businesses.length,
      totalBranches: businesses.reduce((s, b) => s + b.branches.length, 0),
      totalAiTokens,
      totalMessages,
      totalStorageMb,
      serverHealth: {
        status: "HEALTHY",
        uptime: "99.98%",
        apiLatencyMs: 38,
        dbStatus: "CONNECTED",
        queueBacklog: 0,
      },
    };
  }

  const businessFilter = scope.businessId ? { businessId: scope.businessId } : {};
  const customerWhere = scope.branchId
    ? { ...businessFilter, primaryBranchId: scope.branchId }
    : businessFilter;
  const visitWhere =
    user.role === "STAFF" ? { ...scope, staffId: user.id } : scope;

  const [
    customers,
    visits,
    bills,
    feedbacks,
    complaints,
    followUps,
    whatsappMsgs,
    branches,
    business,
    campaigns,
  ] = await Promise.all([
    prisma.customer.findMany({
      where: customerWhere,
      include: { _count: { select: { visits: true } } },
    }),
    prisma.visit.findMany({
      where: visitWhere,
      include: {
        customer: { select: { name: true } },
        service: { select: { name: true } },
        staff: { select: { name: true } },
        branch: { select: { name: true } },
      },
      orderBy: { visitDate: "desc" },
      take: 10,
    }),
    prisma.posBill.findMany({ where: scope }),
    prisma.privateFeedback.findMany({
      where: {
        ...(user.role === "STAFF" ? { ...scope, staffId: user.id } : scope),
        submittedAt: { not: null },
      },
      include: {
        customer: { select: { name: true } },
        staff: { select: { name: true } },
        service: { select: { name: true } },
      },
      orderBy: { submittedAt: "desc" },
    }),
    prisma.complaintTicket.findMany({
      where: scope,
      include: {
        customer: { select: { name: true } },
        assignedTo: { select: { name: true } },
        staff: { select: { name: true } },
        branch: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.followUpTask.findMany({
      where: user.role === "STAFF" ? { ...scope, assignedToId: user.id } : scope,
      include: {
        customer: { select: { name: true } },
        assignedTo: { select: { name: true } },
      },
      orderBy: { dueDate: "asc" },
    }),
    prisma.whatsAppMessage.findMany({ where: scope }),
    prisma.branch.findMany({
      where: {
        ...(scope.businessId ? { businessId: scope.businessId } : {}),
        ...(scope.branchId ? { id: scope.branchId } : {}),
      },
    }),
    scope.businessId
      ? prisma.business.findUnique({ where: { id: scope.businessId } })
      : prisma.business.findFirst(),
    prisma.campaign.findMany({ where: businessFilter }),
  ]);

  const totalSales = bills.reduce((s, b) => s + b.totalAmount, 0);
  const totalPaid = bills.reduce((s, b) => s + b.paidAmount, 0);
  const totalBalanceDue = bills.reduce((s, b) => s + b.balanceDue, 0);

  const staffRatings = feedbacks
    .map((f) => f.staffRating)
    .filter((r): r is number => typeof r === "number");
  const serviceRatings = feedbacks
    .map((f) => f.serviceRating)
    .filter((r): r is number => typeof r === "number");

  const avgStaffRating =
    staffRatings.length > 0
      ? Number(
          (staffRatings.reduce((a, b) => a + b, 0) / staffRatings.length).toFixed(2)
        )
      : null;
  const avgServiceRating =
    serviceRatings.length > 0
      ? Number(
          (
            serviceRatings.reduce((a, b) => a + b, 0) / serviceRatings.length
          ).toFixed(2)
        )
      : null;

  const openComplaints = complaints.filter(
    (c) => c.status !== "RESOLVED"
  ).length;
  const resolvedComplaints = complaints.filter(
    (c) => c.status === "RESOLVED"
  ).length;

  const googleTotalReviews = branches.reduce(
    (s, b) => s + b.googleReviewCount,
    0
  );
  const weightedGoogleRating =
    googleTotalReviews > 0
      ? Number(
          (
            branches.reduce(
              (s, b) => s + b.googleAvgRating * b.googleReviewCount,
              0
            ) / googleTotalReviews
          ).toFixed(2)
        )
      : null;

  // Branch comparison for Owner / GM
  const branchComparison =
    user.role === "OWNER_GM" || user.role === "IGHNA_ADMIN"
      ? await Promise.all(
          branches.map(async (b) => {
            const [bVisits, bBills, bFeedbacks, bComplaints] = await Promise.all(
              [
                prisma.visit.count({ where: { branchId: b.id } }),
                prisma.posBill.findMany({ where: { branchId: b.id } }),
                prisma.privateFeedback.findMany({
                  where: { branchId: b.id, submittedAt: { not: null } },
                }),
                prisma.complaintTicket.count({
                  where: { branchId: b.id, status: { not: "RESOLVED" } },
                }),
              ]
            );
            const sales = bBills.reduce((s, x) => s + x.totalAmount, 0);
            const avgSrv =
              bFeedbacks.length > 0
                ? Number(
                    (
                      bFeedbacks.reduce((s, f) => s + (f.serviceRating || 0), 0) /
                      bFeedbacks.length
                    ).toFixed(2)
                  )
                : null;
            return {
              id: b.id,
              name: b.name,
              code: b.code,
              visits: bVisits,
              sales,
              avgPrivateRating: avgSrv,
              googleRating: b.googleAvgRating,
              googleReviews: b.googleReviewCount,
              openComplaints: bComplaints,
            };
          })
        )
      : [];

  // Staff performance summary for Owner/GM and Branch Manager
  const staffMembers =
    user.role !== "STAFF"
      ? await prisma.user.findMany({
          where: {
            ...businessFilter,
            ...(scope.branchId ? { branchId: scope.branchId } : {}),
            role: { in: ["STAFF", "BRANCH_MANAGER"] },
            isActive: true,
          },
          select: { id: true, name: true, title: true },
        })
      : [];

  const staffPerformance = await Promise.all(
    staffMembers.map(async (m) => {
      const [mFeedbacks, mVisits, mOpenCmp] = await Promise.all([
        prisma.privateFeedback.findMany({
          where: { staffId: m.id, staffRating: { not: null } },
          select: { staffRating: true },
        }),
        prisma.visit.count({ where: { staffId: m.id } }),
        prisma.complaintTicket.count({
          where: { staffId: m.id, status: { not: "RESOLVED" } },
        }),
      ]);
      const avgRating =
        mFeedbacks.length > 0
          ? Number(
              (
                mFeedbacks.reduce((s, f) => s + (f.staffRating || 0), 0) /
                mFeedbacks.length
              ).toFixed(2)
            )
          : null;
      return {
        id: m.id,
        name: m.name,
        title: m.title,
        visits: mVisits,
        responseCount: mFeedbacks.length,
        avgRating,
        openComplaints: mOpenCmp,
      };
    })
  );

  return NextResponse.json({
    role: user.role,
    business,
    branches,
    kpis: {
      totalCustomers: customers.length,
      newCustomers: customers.filter((c) => c._count.visits <= 1).length,
      returningCustomers: customers.filter((c) => c._count.visits > 1).length,
      totalVisits: await prisma.visit.count({ where: visitWhere }),
      totalSales,
      totalPaid,
      totalBalanceDue,
      avgStaffRating,
      avgServiceRating,
      feedbackCount: feedbacks.length,
      pendingAiDrafts: feedbacks.filter((f) => f.replyStatus === "DRAFT_READY")
        .length,
      openComplaints,
      resolvedComplaints,
      pendingFollowUps: followUps.filter((t) => t.status !== "COMPLETED").length,
      overdueFollowUps: followUps.filter(
        (t) =>
          t.status !== "COMPLETED" && new Date(t.dueDate).getTime() < Date.now()
      ).length,
      whatsappSent: whatsappMsgs.filter((m) => m.direction === "OUTBOUND")
        .length,
      whatsappDeliveredOrRead: whatsappMsgs.filter((m) =>
        ["DELIVERED", "READ"].includes(m.status)
      ).length,
      whatsappFailed: whatsappMsgs.filter((m) => m.status === "FAILED").length,
      campaignsSent: campaigns.filter((c) => c.status === "SENT").length,
      googleAvgRating: weightedGoogleRating,
      googleReviewCount: googleTotalReviews,
    },
    recentVisits: visits,
    recentFeedbacks: feedbacks.slice(0, 5),
    recentComplaints: complaints.slice(0, 5),
    upcomingFollowUps: followUps
      .filter((f) => f.status !== "COMPLETED")
      .slice(0, 6),
    branchComparison,
    staffPerformance,
    campaigns: campaigns.slice(0, 4),
    platformAdminData,
  });
}

