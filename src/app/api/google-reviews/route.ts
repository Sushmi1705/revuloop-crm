import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getScopeWhere, hasPermission } from "@/lib/rbac";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const branchId = req.nextUrl.searchParams.get("branchId") || undefined;
  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") || 1));
  const pageSize = Math.min(
    50,
    Math.max(1, Number(req.nextUrl.searchParams.get("pageSize") || 50))
  ); // Document Section 14 specifies up to 50 per page

  const scope = getScopeWhere(user, undefined, branchId);
  const branchWhere = {
    ...(scope.businessId ? { businessId: scope.businessId } : {}),
    ...(scope.branchId ? { id: scope.branchId } : {}),
  };

  const [branches, reviews, totalReviews] = await Promise.all([
    prisma.branch.findMany({ where: branchWhere }),
    prisma.googleReview.findMany({
      where: scope,
      include: { branch: { select: { id: true, name: true, code: true } } },
      orderBy: { reviewDate: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.googleReview.count({ where: scope }),
  ]);

  return NextResponse.json({
    branches,
    reviews,
    pagination: {
      page,
      pageSize,
      totalReviews,
      totalPages: Math.max(1, Math.ceil(totalReviews / pageSize)),
    },
  });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(user, "manage_google_reviews")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const action = body.action || "SYNC_NOW";

  if (action === "TOGGLE_CONNECT") {
    const branch = await prisma.branch.findUnique({ where: { id: body.branchId } });
    if (!branch) {
      return NextResponse.json({ error: "Branch not found" }, { status: 404 });
    }
    const updated = await prisma.branch.update({
      where: { id: branch.id },
      data: {
        googleConnected: !branch.googleConnected,
        googleLocationId:
          body.googleLocationId || branch.googleLocationId || `places/${branch.code}`,
      },
    });
    return NextResponse.json({ branch: updated });
  }

  if (action === "SYNC_NOW") {
    const branch = await prisma.branch.findUnique({ where: { id: body.branchId } });
    if (!branch || !branch.googleConnected) {
      return NextResponse.json(
        { error: "Branch must be connected to Google Business Profile first" },
        { status: 400 }
      );
    }

    const sampleNames = [
      "Amira Qasimi",
      "Liam O'Connor",
      "Yasmine Tarek",
      "Zainab Khalil",
    ];
    const sampleComments = [
      "Seamless booking and warm hospitality from start to finish.",
      "Loved the attention to detail and clean environment.",
      "Great value and attentive team!",
    ];
    const newRating = Math.random() > 0.25 ? 5 : 4;
    const extId = `g_rev_${branch.code}_${Date.now()}`;

    await prisma.googleReview.create({
      data: {
        businessId: branch.businessId,
        branchId: branch.id,
        externalReviewId: extId,
        reviewerName: sampleNames[Math.floor(Math.random() * sampleNames.length)],
        rating: newRating,
        comment: sampleComments[Math.floor(Math.random() * sampleComments.length)],
        reviewDate: new Date(),
        syncedAt: new Date(),
      },
    });

    const newCount = branch.googleReviewCount + 1;
    const newAvg = Number(
      ((branch.googleAvgRating * branch.googleReviewCount + newRating) / newCount).toFixed(2)
    );

    const updatedBranch = await prisma.branch.update({
      where: { id: branch.id },
      data: {
        googleReviewCount: newCount,
        googleAvgRating: newAvg,
        googleLastSyncAt: new Date(),
      },
    });

    return NextResponse.json({ branch: updatedBranch, syncedNew: 1 });
  }

  if (action === "REPLY_REVIEW") {
    const review = await prisma.googleReview.update({
      where: { id: body.reviewId },
      data: {
        replyText: String(body.replyText).trim(),
        repliedAt: new Date(),
      },
    });
    return NextResponse.json({ review });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

