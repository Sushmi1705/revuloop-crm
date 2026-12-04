import crypto from "crypto";
import { prisma } from "./prisma";
import { analyzeFeedbackWithAi, dispatchWhatsAppViaProvider } from "./integrations";

export async function sendConsentAwareWhatsApp(params: {
  businessId: string;
  branchId?: string | null;
  customerId: string;
  visitId?: string | null;
  campaignId?: string | null;
  templateName?: string | null;
  journeyType:
    | "BILL_FEEDBACK"
    | "GOOGLE_INVITE"
    | "REMINDER"
    | "BIRTHDAY"
    | "OFFER"
    | "COMPLAINT_RECOVERY"
    | "FEEDBACK_REPLY";
  body: string;
  bypassFrequencyCheck?: boolean;
}) {
  const customer = await prisma.customer.findUnique({
    where: { id: params.customerId },
  });
  if (!customer) {
    return { sent: false, reason: "CUSTOMER_NOT_FOUND" };
  }

  // Rule: Respect WhatsApp opt-in before communication
  if (!customer.whatsappOptIn) {
    return { sent: false, reason: "WHATSAPP_OPT_OUT" };
  }

  // Rule: Respect marketing consent for offers/campaigns
  if (params.journeyType === "OFFER" && !customer.marketingOptIn) {
    return { sent: false, reason: "MARKETING_OPT_OUT" };
  }

  const business = await prisma.business.findUnique({
    where: { id: params.businessId },
  });
  if (!business) {
    return { sent: false, reason: "BUSINESS_NOT_FOUND" };
  }

  // Rule: Check approved template when templateName is specified
  if (params.templateName) {
    const tpl = await prisma.whatsAppTemplate.findFirst({
      where: {
        businessId: params.businessId,
        name: params.templateName,
        approvalStatus: "APPROVED",
      },
    });
    if (!tpl) {
      return { sent: false, reason: "TEMPLATE_NOT_APPROVED" };
    }
  }

  // Rule: Check frequency limits for offers/reminders
  if (
    !params.bypassFrequencyCheck &&
    (params.journeyType === "OFFER" || params.journeyType === "REMINDER")
  ) {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - business.whatsappFrequencyLimitDays);
    const recent = await prisma.whatsAppMessage.findFirst({
      where: {
        customerId: customer.id,
        journeyType: params.journeyType,
        direction: "OUTBOUND",
        sentAt: { gte: cutoff },
      },
    });
    if (recent) {
      return { sent: false, reason: "FREQUENCY_LIMIT_REACHED" };
    }
  }

  const dispatch = await dispatchWhatsAppViaProvider({
    toMobile: customer.mobile,
    body: params.body,
    templateName: params.templateName || undefined,
  });

  const now = new Date();
  const message = await prisma.whatsAppMessage.create({
    data: {
      businessId: params.businessId,
      branchId: params.branchId || customer.primaryBranchId,
      customerId: customer.id,
      visitId: params.visitId || null,
      campaignId: params.campaignId || null,
      templateName: params.templateName || null,
      journeyType: params.journeyType,
      direction: "OUTBOUND",
      body: params.body,
      status: dispatch.status,
      sentAt: now,
      deliveredAt: dispatch.status === "DELIVERED" ? now : null,
      failureReason: dispatch.failureReason || null,
      isBillable: dispatch.ok,
      costUnits: dispatch.ok ? 1 : 0,
    },
  });

  if (dispatch.ok) {
    await prisma.business.update({
      where: { id: params.businessId },
      data: { messagesUsed: { increment: 1 } },
    });
  }

  return {
    sent: dispatch.ok,
    status: dispatch.status,
    reason: dispatch.failureReason,
    message,
  };
}

export async function triggerVisitCompletionWorkflow(visitId: string) {
  const visit = await prisma.visit.findUnique({
    where: { id: visitId },
    include: {
      customer: true,
      branch: true,
      service: true,
      staff: true,
      posBill: true,
      feedback: true,
    },
  });
  if (!visit || visit.status !== "COMPLETED") return null;

  // Ensure a PrivateFeedback token exists for this visit
  let feedback = visit.feedback;
  if (!feedback) {
    const token = `fb-${crypto.randomBytes(5).toString("hex")}`;
    feedback = await prisma.privateFeedback.create({
      data: {
        token,
        businessId: visit.businessId,
        branchId: visit.branchId,
        customerId: visit.customerId,
        visitId: visit.id,
        staffId: visit.staffId,
        serviceId: visit.serviceId,
        status: "PENDING_RESPONSE",
        replyStatus: "NONE",
      },
    });
  }

  const completedCount = await prisma.visit.count({
    where: {
      customerId: visit.customerId,
      status: "COMPLETED",
    },
  });

  let billFeedbackResult = null;
  let googleInviteResult = null;

  // 1. Send Bill + Private Feedback link if not sent yet
  if (!visit.feedbackRequestSent) {
    const billText = visit.posBill
      ? `Your bill ${visit.posBill.billNumber} (AED ${visit.posBill.totalAmount.toFixed(0)}) is ready.`
      : `Thank you for your ${visit.service.name} visit.`;
    const body = `Hi ${visit.customer.name}, thank you for visiting ${visit.branch.name}! ${billText} Share quick private feedback here: /f/${feedback.token}`;
    billFeedbackResult = await sendConsentAwareWhatsApp({
      businessId: visit.businessId,
      branchId: visit.branchId,
      customerId: visit.customerId,
      visitId: visit.id,
      templateName: "visit_bill_and_feedback",
      journeyType: "BILL_FEEDBACK",
      body,
      bypassFrequencyCheck: true,
    });
    if (billFeedbackResult.sent) {
      await prisma.visit.update({
        where: { id: visit.id },
        data: { feedbackRequestSent: true },
      });
    }
  }

  // 2. Independent Google Review Invite for eligible first-time visitors (never dependent on private rating!)
  if (
    completedCount === 1 &&
    !visit.googleInviteSent &&
    visit.branch.googleConnected
  ) {
    const body = `Hi ${visit.customer.name}, thank you for choosing ${visit.branch.name} for your first visit! We'd love to hear your public review on Google.`;
    googleInviteResult = await sendConsentAwareWhatsApp({
      businessId: visit.businessId,
      branchId: visit.branchId,
      customerId: visit.customerId,
      visitId: visit.id,
      templateName: "first_visit_google_invite",
      journeyType: "GOOGLE_INVITE",
      body,
      bypassFrequencyCheck: true,
    });
    if (googleInviteResult.sent) {
      await prisma.visit.update({
        where: { id: visit.id },
        data: { googleInviteSent: true },
      });
    }
  }

  // 3. Award Loyalty points if paid
  if (visit.posBill && visit.posBill.paidAmount > 0) {
    const existingLoyalty = await prisma.loyaltyTransaction.findFirst({
      where: { visitId: visit.id, type: "EARN" },
    });
    if (!existingLoyalty) {
      const pts = Math.round(visit.posBill.paidAmount);
      if (pts > 0) {
        await prisma.loyaltyTransaction.create({
          data: {
            businessId: visit.businessId,
            customerId: visit.customerId,
            visitId: visit.id,
            points: pts,
            type: "EARN",
            description: `Earned ${pts} pts from visit ${visit.visitCode}`,
          },
        });
        const newPoints = visit.customer.loyaltyPoints + pts;
        const tier =
          newPoints >= 1000
            ? "PLATINUM"
            : newPoints >= 500
              ? "GOLD"
              : newPoints >= 200
                ? "SILVER"
                : "BRONZE";
        await prisma.customer.update({
          where: { id: visit.customerId },
          data: { loyaltyPoints: newPoints, loyaltyTier: tier },
        });
      }
    }
  }

  return {
    feedbackToken: feedback.token,
    isFirstTimeVisitor: completedCount === 1,
    billFeedbackResult,
    googleInviteResult,
  };
}

export async function processPrivateFeedbackSubmission(params: {
  token: string;
  staffRating: number;
  serviceRating: number;
  comment: string;
}) {
  const feedback = await prisma.privateFeedback.findUnique({
    where: { token: params.token },
    include: {
      customer: true,
      staff: true,
      service: true,
      branch: true,
      business: true,
    },
  });

  if (!feedback) {
    throw new Error("Feedback link not found");
  }

  const ai = await analyzeFeedbackWithAi({
    comment: params.comment,
    staffRating: params.staffRating,
    serviceRating: params.serviceRating,
    customerName: feedback.customer.name,
    staffName: feedback.staff.name,
    serviceName: feedback.service.name,
    branchName: feedback.branch.name,
    preferredLanguage: feedback.customer.preferredLanguage,
  });

  const updated = await prisma.privateFeedback.update({
    where: { id: feedback.id },
    data: {
      staffRating: params.staffRating,
      serviceRating: params.serviceRating,
      comment: params.comment || null,
      submittedAt: new Date(),
      status: "SUBMITTED",
      aiSentiment: ai.sentiment,
      aiTopic: ai.topic,
      aiSummary: ai.summary,
      aiDraftReply: ai.draftReply,
      aiDraftLanguage: ai.language,
      aiTokensUsed: ai.tokensUsed,
      replyStatus: "DRAFT_READY", // Requires staff approval before sending!
    },
  });

  await prisma.business.update({
    where: { id: feedback.businessId },
    data: { aiTokensUsed: { increment: ai.tokensUsed } },
  });

  let createdComplaint = null;
  if (ai.shouldCreateComplaint) {
    const existingTicket = await prisma.complaintTicket.findFirst({
      where: { feedbackId: feedback.id },
    });
    if (!existingTicket) {
      const manager = await prisma.user.findFirst({
        where: {
          businessId: feedback.businessId,
          OR: [{ branchId: feedback.branchId }, { role: "OWNER_GM" }],
          role: { in: ["BRANCH_MANAGER", "OWNER_GM"] },
          isActive: true,
        },
        orderBy: { role: "asc" },
      });

      const minRating = Math.min(params.staffRating, params.serviceRating);
      const severity = minRating <= 1 ? "CRITICAL" : "HIGH";
      const slaHours =
        severity === "CRITICAL"
          ? feedback.business.slaHoursCritical
          : feedback.business.slaHoursHigh;
      const dueDate = new Date(Date.now() + slaHours * 3600 * 1000);
      const ticketNumber = `CMP-${new Date().getFullYear()}-${Math.floor(
        100 + Math.random() * 900
      )}`;

      createdComplaint = await prisma.complaintTicket.create({
        data: {
          ticketNumber,
          businessId: feedback.businessId,
          branchId: feedback.branchId,
          customerId: feedback.customerId,
          visitId: feedback.visitId,
          serviceId: feedback.serviceId,
          staffId: feedback.staffId,
          feedbackId: feedback.id,
          description:
            params.comment ||
            `Low rating submitted (Staff: ${params.staffRating}/5, Service: ${params.serviceRating}/5).`,
          severity,
          assignedToId: manager?.id || null,
          dueDate,
          status: "OPEN",
        },
      });

      if (manager) {
        await prisma.followUpTask.create({
          data: {
            businessId: feedback.businessId,
            branchId: feedback.branchId,
            customerId: feedback.customerId,
            visitId: feedback.visitId,
            complaintId: createdComplaint.id,
            type: "COMPLAINT_FOLLOWUP",
            assignedToId: manager.id,
            dueDate,
            priority: "URGENT",
            status: "PENDING",
            notes: `Auto-created from ${ticketNumber} (${ai.topic}).`,
          },
        });

        await prisma.notification.create({
          data: {
            businessId: feedback.businessId,
            userId: manager.id,
            title: `New ${severity} Complaint ${ticketNumber}`,
            message: `${feedback.customer.name} submitted negative feedback. AI draft reply & recovery ticket ready.`,
            type: "ALERT",
            linkUrl: "/complaints",
          },
        });
      }
    }
  }

  return { feedback: updated, ai, createdComplaint };
}

