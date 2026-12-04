import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getScopeWhere, hasPermission } from "@/lib/rbac";
import { analyzeFeedbackWithAi } from "@/lib/integrations";
import { sendConsentAwareWhatsApp } from "@/lib/workflows";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const filter = req.nextUrl.searchParams.get("filter") || "ALL"; // ALL | POSITIVE | NEGATIVE | STAFF_LOW | SERVICE_LOW | DRAFT_READY | PENDING
  const branchId = req.nextUrl.searchParams.get("branchId") || undefined;
  const scope = getScopeWhere(user, undefined, branchId);
  const where: Record<string, unknown> = { ...scope };
  if (user.role === "STAFF") where.staffId = user.id;

  const feedbacks = await prisma.privateFeedback.findMany({
    where,
    include: {
      branch: true,
      customer: {
        select: {
          id: true,
          name: true,
          mobile: true,
          preferredLanguage: true,
          whatsappOptIn: true,
        },
      },
      staff: { select: { id: true, name: true, title: true } },
      service: true,
      visit: { select: { id: true, visitCode: true, visitDate: true, posReference: true } },
      approvedByUser: { select: { id: true, name: true } },
      complaints: { select: { id: true, ticketNumber: true, status: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const filtered = feedbacks.filter((f) => {
    if (filter === "POSITIVE")
      return f.aiSentiment === "POSITIVE" || ((f.serviceRating ?? 0) >= 4 && (f.staffRating ?? 0) >= 4);
    if (filter === "NEGATIVE")
      return f.aiSentiment === "NEGATIVE" || f.aiSentiment === "COMPLAINT" || (f.serviceRating !== null && f.serviceRating <= 3);
    if (filter === "STAFF_LOW") return f.staffRating !== null && f.staffRating <= 3;
    if (filter === "SERVICE_LOW") return f.serviceRating !== null && f.serviceRating <= 3;
    if (filter === "DRAFT_READY") return f.replyStatus === "DRAFT_READY";
    if (filter === "PENDING") return f.status === "PENDING_RESPONSE";
    return true;
  });

  return NextResponse.json({ feedbacks: filtered });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const action = body.action || "APPROVE_REPLY";

  const feedback = await prisma.privateFeedback.findUnique({
    where: { id: body.feedbackId },
    include: { customer: true, staff: true, service: true, branch: true },
  });
  if (!feedback) {
    return NextResponse.json({ error: "Feedback not found" }, { status: 404 });
  }

  if (action === "REGENERATE_AI_DRAFT") {
    const ai = await analyzeFeedbackWithAi({
      comment: feedback.comment || "",
      staffRating: feedback.staffRating,
      serviceRating: feedback.serviceRating,
      customerName: feedback.customer.name,
      staffName: feedback.staff.name,
      serviceName: feedback.service.name,
      branchName: feedback.branch.name,
      preferredLanguage: feedback.customer.preferredLanguage,
    });

    const updated = await prisma.privateFeedback.update({
      where: { id: feedback.id },
      data: {
        aiSentiment: ai.sentiment,
        aiTopic: ai.topic,
        aiSummary: ai.summary,
        aiDraftReply: ai.draftReply,
        aiDraftLanguage: ai.language,
        aiTokensUsed: feedback.aiTokensUsed + ai.tokensUsed,
        replyStatus: "DRAFT_READY",
      },
    });

    await prisma.business.update({
      where: { id: feedback.businessId },
      data: { aiTokensUsed: { increment: ai.tokensUsed } },
    });

    return NextResponse.json({ feedback: updated });
  }

  if (action === "APPROVE_REPLY") {
    if (!hasPermission(user, "approve_ai_reply")) {
      return NextResponse.json(
        { error: "Only managers or owners can approve and send AI reply drafts" },
        { status: 403 }
      );
    }

    const replyText = String(body.replyText || feedback.aiDraftReply || "").trim();
    if (!replyText) {
      return NextResponse.json({ error: "Reply text is required" }, { status: 400 });
    }

    // Send approved reply via consent-aware WhatsApp
    const waResult = await sendConsentAwareWhatsApp({
      businessId: feedback.businessId,
      branchId: feedback.branchId,
      customerId: feedback.customerId,
      visitId: feedback.visitId,
      journeyType: "FEEDBACK_REPLY",
      body: replyText,
      bypassFrequencyCheck: true,
    });

    const updated = await prisma.privateFeedback.update({
      where: { id: feedback.id },
      data: {
        status: "REVIEWED",
        replyStatus: "APPROVED_SENT",
        approvedReply: replyText,
        approvedByUserId: user.id,
        replySentAt: new Date(),
      },
    });

    return NextResponse.json({ feedback: updated, whatsappResult: waResult });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

