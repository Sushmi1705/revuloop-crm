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
  const platform = req.nextUrl.searchParams.get("platform") || "ALL";
  const postId = req.nextUrl.searchParams.get("postId") || "";
  const dateFrom = req.nextUrl.searchParams.get("dateFrom") || "";

  const scope = getScopeWhere(user, undefined, branchId);
  const postWhere: Record<string, unknown> = { ...scope };
  if (platform !== "ALL") postWhere.platform = platform;

  const commentWhere: Record<string, unknown> = { ...scope };
  if (platform !== "ALL") commentWhere.platform = platform;
  if (postId) commentWhere.postId = postId;
  if (dateFrom) commentWhere.commentDate = { gte: new Date(dateFrom) };

  const branchWhere = {
    ...(scope.businessId ? { businessId: scope.businessId } : {}),
    ...(scope.branchId ? { id: scope.branchId } : {}),
  };

  const [branches, posts, comments, business] = await Promise.all([
    prisma.branch.findMany({ where: branchWhere }),
    prisma.socialPost.findMany({
      where: postWhere,
      include: {
        branch: { select: { id: true, name: true } },
        _count: { select: { comments: true } },
      },
      orderBy: { publishedAt: "desc" },
    }),
    prisma.socialComment.findMany({
      where: commentWhere,
      include: {
        branch: { select: { id: true, name: true } },
        post: { select: { id: true, caption: true, platform: true } },
      },
      orderBy: { commentDate: "desc" },
    }),
    scope.businessId
      ? prisma.business.findUnique({ where: { id: scope.businessId } })
      : prisma.business.findFirst(),
  ]);

  return NextResponse.json({
    branches,
    posts,
    comments,
    socialPublishingPilot: business?.socialPublishingPilot ?? false,
  });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(user, "manage_social")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const action = body.action || "SYNC_COMMENTS";

  if (action === "TOGGLE_AUTH") {
    const branch = await prisma.branch.findUnique({ where: { id: body.branchId } });
    if (!branch) {
      return NextResponse.json({ error: "Branch not found" }, { status: 404 });
    }
    const field =
      body.platform === "INSTAGRAM"
        ? {
            igConnected: !branch.igConnected,
            igAccountId: branch.igAccountId || `ig_${branch.code}`,
            igUsername: branch.igUsername || `@${branch.code.toLowerCase()}`,
          }
        : {
            fbConnected: !branch.fbConnected,
            fbPageId: branch.fbPageId || `fb_${branch.code}`,
            fbPageName: branch.fbPageName || branch.name,
          };
    const updated = await prisma.branch.update({
      where: { id: branch.id },
      data: field,
    });
    return NextResponse.json({ branch: updated });
  }

  if (action === "SYNC_COMMENTS") {
    const branch = await prisma.branch.findUnique({ where: { id: body.branchId } });
    if (!branch) {
      return NextResponse.json({ error: "Branch not found" }, { status: 404 });
    }
    const post = await prisma.socialPost.findFirst({
      where: { branchId: branch.id },
    });
    if (post) {
      await prisma.socialComment.create({
        data: {
          businessId: branch.businessId,
          branchId: branch.id,
          postId: post.id,
          platform: post.platform,
          authorName:
            post.platform === "INSTAGRAM" ? "@dubai.luxe" : "Salma Rashid",
          commentText: "Do you accept walk-ins today or booking only?",
          commentDate: new Date(),
          canReply: true,
        },
      });
      await prisma.socialPost.update({
        where: { id: post.id },
        data: {
          commentsCount: { increment: 1 },
          viewsCount: { increment: 145 },
          likesCount: { increment: 12 },
          syncedAt: new Date(),
        },
      });
    }
    const updatedBranch = await prisma.branch.update({
      where: { id: branch.id },
      data: { socialLastSyncAt: new Date() },
    });
    return NextResponse.json({ branch: updatedBranch });
  }

  if (action === "REPLY_COMMENT") {
    const comment = await prisma.socialComment.findUnique({
      where: { id: body.commentId },
    });
    if (!comment || !comment.canReply) {
      return NextResponse.json(
        { error: "Connected account permissions do not allow replying" },
        { status: 403 }
      );
    }
    const updated = await prisma.socialComment.update({
      where: { id: comment.id },
      data: {
        replyText: String(body.replyText).trim(),
        repliedAt: new Date(),
      },
    });
    return NextResponse.json({ comment: updated });
  }

  // Phase 3 Pilot Social Publishing (Section 15)
  if (action === "PILOT_PUBLISH_POST") {
    const branch = await prisma.branch.findUnique({
      where: { id: body.branchId },
      include: { business: true },
    });
    if (!branch) {
      return NextResponse.json({ error: "Branch not found" }, { status: 404 });
    }
    if (!branch.business.socialPublishingPilot) {
      return NextResponse.json(
        { error: "Social publishing pilot is disabled in Settings" },
        { status: 403 }
      );
    }
    const post = await prisma.socialPost.create({
      data: {
        businessId: branch.businessId,
        branchId: branch.id,
        platform: body.platform || "INSTAGRAM",
        externalPostId: `pilot_${Date.now()}`,
        caption: String(body.caption).trim(),
        mediaType: body.mediaType || "IMAGE",
        publishedAt: new Date(),
        viewsCount: 1,
        likesCount: 0,
        commentsCount: 0,
        isPilotPublished: true,
      },
    });
    return NextResponse.json({ post }, { status: 201 });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

