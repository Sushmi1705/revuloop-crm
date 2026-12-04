/**
 * Provider-ready integration adapters with built-in interactive simulator mode.
 * When INTEGRATION_MODE="LIVE" and provider env keys exist, adapters call live endpoints.
 * Otherwise they run realistic deterministic simulations and track usage metrics.
 */

export interface AiAnalysisResult {
  sentiment: "POSITIVE" | "NEUTRAL" | "NEGATIVE" | "COMPLAINT";
  topic: string;
  summary: string;
  draftReply: string;
  language: string;
  tokensUsed: number;
  shouldCreateComplaint: boolean;
}

export async function analyzeFeedbackWithAi(params: {
  comment: string;
  staffRating: number | null;
  serviceRating: number | null;
  customerName: string;
  staffName: string;
  serviceName: string;
  branchName: string;
  preferredLanguage: string;
}): Promise<AiAnalysisResult> {
  const {
    comment,
    staffRating,
    serviceRating,
    customerName,
    staffName,
    serviceName,
    branchName,
    preferredLanguage,
  } = params;

  // Live OpenAI path if configured
  if (
    process.env.INTEGRATION_MODE === "LIVE" &&
    process.env.OPENAI_API_KEY &&
    comment.trim().length > 0
  ) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content:
                "You analyze CRM visit feedback and return JSON: {sentiment: 'POSITIVE'|'NEUTRAL'|'NEGATIVE'|'COMPLAINT', topic: string, summary: string, draftReply: string, shouldCreateComplaint: boolean}. Write draftReply in the customer's preferredLanguage.",
            },
            {
              role: "user",
              content: JSON.stringify({
                customerName,
                staffName,
                serviceName,
                branchName,
                staffRating,
                serviceRating,
                preferredLanguage,
                comment,
              }),
            },
          ],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const parsed = JSON.parse(data.choices?.[0]?.message?.content || "{}");
        return {
          sentiment: parsed.sentiment || "NEUTRAL",
          topic: parsed.topic || "General Visit Feedback",
          summary: parsed.summary || comment.slice(0, 120),
          draftReply:
            parsed.draftReply ||
            `Thank you ${customerName} for visiting ${branchName}.`,
          language: preferredLanguage || "en",
          tokensUsed: data.usage?.total_tokens || 320,
          shouldCreateComplaint: Boolean(parsed.shouldCreateComplaint),
        };
      }
    } catch {
      // Fallback to built-in deterministic analyzer below
    }
  }

  // Simulator / Built-in NLP Analyzer
  const text = (comment || "").toLowerCase();
  const minRating = Math.min(staffRating ?? 5, serviceRating ?? 5);

  const complaintKeywords = [
    "wait",
    "late",
    "rude",
    "cold",
    "bad",
    "terrible",
    "unhappy",
    "complaint",
    "refund",
    "damaged",
    "burn",
    "wrong",
    "dirty",
    "slow",
    "overcharged",
    "disappointed",
    "issue",
    "problem",
  ];
  const hasComplaintWord = complaintKeywords.some((w) => text.includes(w));

  let sentiment: AiAnalysisResult["sentiment"] = "POSITIVE";
  if (minRating <= 2 || hasComplaintWord) {
    sentiment = minRating <= 2 || text.includes("refund") || text.includes("complaint")
      ? "COMPLAINT"
      : "NEGATIVE";
  } else if (minRating === 3) {
    sentiment = "NEUTRAL";
  }

  let topic = "Overall Service Experience";
  if (text.includes("wait") || text.includes("late") || text.includes("slow")) {
    topic = "Wait Time & Scheduling";
  } else if (text.includes("price") || text.includes("bill") || text.includes("charge")) {
    topic = "Billing & Pricing";
  } else if (text.includes("clean") || text.includes("hygiene") || text.includes("room")) {
    topic = "Branch Ambience & Hygiene";
  } else if (text.includes("staff") || text.includes(staffName.toLowerCase())) {
    topic = "Staff Professionalism";
  } else if (serviceName) {
    topic = `${serviceName} Quality`;
  }

  const isArabic = preferredLanguage === "ar";
  let draftReply = "";
  if (sentiment === "COMPLAINT" || sentiment === "NEGATIVE") {
    draftReply = isArabic
      ? `مرحباً ${customerName}، نعتذر بشدة عن تجربتك في ${branchName} خلال خدمة ${serviceName}. يهمنا رضاك وسيتواصل معك مدير الفرع فوراً لمعالجة الأمر.`
      : `Hi ${customerName}, we sincerely apologize that your ${serviceName} visit at ${branchName} did not meet expectations. Our branch manager has been alerted and will reach out to make this right.`;
  } else if (sentiment === "NEUTRAL") {
    draftReply = isArabic
      ? `شكراً لزيارتك ${branchName} يا ${customerName}. نقدر ملاحظاتك حول ${serviceName} وسنعمل على تحسين تجربتك في المرة القادمة.`
      : `Thank you for visiting ${branchName}, ${customerName}. We appreciate your honest feedback on ${serviceName} with ${staffName} and will use it to improve your next visit.`;
  } else {
    draftReply = isArabic
      ? `شكراً جزيلاً لك ${customerName} على تقييمك الرائع لخدمة ${serviceName} مع ${staffName} في ${branchName}! نتطلع لرؤيتك قريباً.`
      : `Thank you so much, ${customerName}! We are thrilled you enjoyed your ${serviceName} with ${staffName} at ${branchName}. We look forward to welcoming you back soon!`;
  }

  const summary =
    sentiment === "COMPLAINT" || sentiment === "NEGATIVE"
      ? `Customer reported concerns regarding ${topic.toLowerCase()} during ${serviceName} (Staff ${staffRating ?? "-"}/5, Service ${serviceRating ?? "-"}/5).`
      : `Customer shared ${sentiment.toLowerCase()} feedback on ${topic.toLowerCase()} for ${serviceName} with ${staffName}.`;

  return {
    sentiment,
    topic,
    summary,
    draftReply,
    language: preferredLanguage || "en",
    tokensUsed: 185 + Math.min(250, comment.length * 2),
    shouldCreateComplaint: sentiment === "COMPLAINT" || minRating <= 2,
  };
}

export async function dispatchWhatsAppViaProvider(params: {
  toMobile: string;
  body: string;
  templateName?: string;
}): Promise<{
  ok: boolean;
  status: "SENT" | "DELIVERED" | "FAILED";
  failureReason?: string;
  providerMessageId: string;
}> {
  if (
    process.env.INTEGRATION_MODE === "LIVE" &&
    process.env.WHATSAPP_API_URL &&
    process.env.WHATSAPP_ACCESS_TOKEN
  ) {
    try {
      const res = await fetch(process.env.WHATSAPP_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: params.toMobile,
          type: "text",
          text: { body: params.body },
        }),
      });
      if (res.ok) {
        const data = await res.json();
        return {
          ok: true,
          status: "SENT",
          providerMessageId: data.messages?.[0]?.id || `wa_live_${Date.now()}`,
        };
      }
      return {
        ok: false,
        status: "FAILED",
        failureReason: `Provider HTTP ${res.status}`,
        providerMessageId: `wa_err_${Date.now()}`,
      };
    } catch (e) {
      return {
        ok: false,
        status: "FAILED",
        failureReason: e instanceof Error ? e.message : "Network error",
        providerMessageId: `wa_err_${Date.now()}`,
      };
    }
  }

  // Simulator mode: simulate realistic delivery; fail numbers ending in 0000 to demonstrate failure tracking
  if (params.toMobile.endsWith("0000")) {
    return {
      ok: false,
      status: "FAILED",
      failureReason: "Recipient number unreachable on WhatsApp (131026)",
      providerMessageId: `wa_sim_fail_${Date.now()}`,
    };
  }

  return {
    ok: true,
    status: "DELIVERED",
    providerMessageId: `wa_sim_${Date.now()}`,
  };
}

