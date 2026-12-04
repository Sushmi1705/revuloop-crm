"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import {
  PageHeader,
  StatCard,
  StatusBadge,
  StarDisplay,
  ToastBanner,
} from "@/components/ui";
import {
  Sparkles,
  CheckCircle2,
  ExternalLink,
  AlertTriangle,
  RefreshCw,
  MessageSquareHeart,
  ShieldCheck,
} from "lucide-react";

interface FeedbackRow {
  id: string;
  token: string;
  staffRating: number | null;
  serviceRating: number | null;
  comment: string | null;
  submittedAt: string | null;
  status: string;
  aiSentiment: string | null;
  aiTopic: string | null;
  aiSummary: string | null;
  aiDraftReply: string | null;
  aiDraftLanguage: string | null;
  aiTokensUsed: number;
  replyStatus: string;
  approvedReply: string | null;
  replySentAt: string | null;
  branch: { name: string };
  customer: { id: string; name: string; preferredLanguage: string };
  staff: { name: string };
  service: { name: string };
  visit: { id: string; visitCode: string };
  approvedByUser: { name: string } | null;
  complaints: Array<{ id: string; ticketNumber: string; status: string }>;
}

export default function FeedbackPage() {
  const [feedbacks, setFeedbacks] = useState<FeedbackRow[]>([]);
  const [filter, setFilter] = useState("ALL");
  const [draftEdits, setDraftEdits] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<{ msg: string; tone: "success" | "error" | "info" }>({
    msg: "",
    tone: "success",
  });

  async function load() {
    const res = await fetch(`/api/feedback?filter=${filter}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      setFeedbacks(data.feedbacks || []);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  async function approveReply(f: FeedbackRow) {
    const replyText = draftEdits[f.id] ?? f.aiDraftReply ?? "";
    const res = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "APPROVE_REPLY",
        feedbackId: f.id,
        replyText,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setBanner({ msg: data.error || "Approval failed", tone: "error" });
    } else {
      setBanner({
        msg: `Approved & recorded reply for ${f.customer.name}. WhatsApp status: ${
          data.whatsappResult?.sent
            ? data.whatsappResult.status
            : data.whatsappResult?.reason
        }`,
        tone: "success",
      });
      load();
    }
  }

  async function regenerateDraft(feedbackId: string) {
    const res = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "REGENERATE_AI_DRAFT",
        feedbackId,
      }),
    });
    if (res.ok) {
      setBanner({ msg: "AI draft regenerated using visit context.", tone: "info" });
      load();
    }
  }

  const submitted = feedbacks.filter((f) => f.submittedAt);
  const avgStaff =
    submitted.length > 0
      ? Number(
          (
            submitted.reduce((s, f) => s + (f.staffRating || 0), 0) /
            submitted.length
          ).toFixed(2)
        )
      : null;
  const avgSvc =
    submitted.length > 0
      ? Number(
          (
            submitted.reduce((s, f) => s + (f.serviceRating || 0), 0) /
            submitted.length
          ).toFixed(2)
        )
      : null;
  const pendingSample = feedbacks.find((f) => f.status === "PENDING_RESPONSE");

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Private Feedback & AI Reply Workflow"
          subtitle="Separate Staff & Service ratings (1–5 stars). Strictly separated from public Google Reviews. AI drafts always require staff approval before sending."
          badge="Core CRM • Section 9 & 10"
          actions={
            pendingSample && (
              <Link
                href={`/f/${pendingSample.token}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold hover:bg-indigo-100"
              >
                Open Pending Customer Form (/f/{pendingSample.token})
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            )
          }
        />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Feedback Records"
            value={feedbacks.length}
            subtext={`${submitted.length} submitted responses`}
            icon={MessageSquareHeart}
            tone="indigo"
          />
          <StatCard
            label="Avg Staff Rating"
            value={avgStaff !== null ? `${avgStaff} / 5` : "No data"}
            subtext={<StarDisplay rating={avgStaff} />}
            icon={Sparkles}
            tone="amber"
          />
          <StatCard
            label="Avg Service Rating"
            value={avgSvc !== null ? `${avgSvc} / 5` : "No data"}
            subtext={<StarDisplay rating={avgSvc} />}
            icon={CheckCircle2}
            tone="emerald"
          />
          <StatCard
            label="AI Drafts Pending Approval"
            value={feedbacks.filter((f) => f.replyStatus === "DRAFT_READY").length}
            subtext="Human-in-the-loop required"
            icon={ShieldCheck}
            tone="purple"
          />
        </div>

        <ToastBanner
          message={banner.msg}
          tone={banner.tone}
          onDismiss={() => setBanner({ msg: "", tone: "success" })}
        />

        <div className="flex flex-wrap gap-2">
          {[
            ["ALL", "All"],
            ["POSITIVE", "Positive"],
            ["NEGATIVE", "Negative / Complaint"],
            ["STAFF_LOW", "Staff ≤ 3★"],
            ["SERVICE_LOW", "Service ≤ 3★"],
            ["DRAFT_READY", "AI Draft Awaiting Approval"],
            ["PENDING", "Pending Response"],
          ].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                filter === key
                  ? "bg-indigo-600 text-white"
                  : "bg-white border border-slate-200 text-slate-600"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          {feedbacks.map((f) => (
            <div key={f.id} className="card-elevated p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Link
                      href={`/customers/${f.customer.id}`}
                      className="font-bold text-slate-900 hover:text-indigo-600"
                    >
                      {f.customer.name}
                    </Link>
                    <span className="text-xs text-slate-400">
                      <Link
                        href={`/visits/${f.visit.id}`}
                        className="font-mono text-indigo-600 hover:underline"
                      >
                        {f.visit.visitCode}
                      </Link>{" "}
                      • {f.branch.name} • {f.service.name} • Staff: {f.staff.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mt-2 text-xs flex-wrap">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80 inline-flex items-center gap-1.5">
                      <span className="font-semibold text-slate-600">Staff:</span>
                      <StarDisplay rating={f.staffRating} />
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80 inline-flex items-center gap-1.5">
                      <span className="font-semibold text-slate-600">Service:</span>
                      <StarDisplay rating={f.serviceRating} />
                    </span>
                    {f.aiSentiment && (
                      <StatusBadge
                        label={`AI: ${f.aiSentiment}${f.aiTopic ? ` • ${f.aiTopic}` : ""}`}
                        variant={
                          f.aiSentiment === "POSITIVE"
                            ? "success"
                            : f.aiSentiment === "COMPLAINT" ||
                                f.aiSentiment === "NEGATIVE"
                              ? "danger"
                              : "warning"
                        }
                      />
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {f.complaints.map((cmp) => (
                    <Link
                      key={cmp.id}
                      href="/complaints"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {cmp.ticketNumber} ({cmp.status})
                    </Link>
                  ))}
                  {f.status === "PENDING_RESPONSE" && (
                    <Link
                      href={`/f/${f.token}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
                    >
                      Open Public Form <ExternalLink className="w-3 h-3" />
                    </Link>
                  )}
                </div>
              </div>

              {f.comment && (
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 text-sm text-slate-800">
                  “{f.comment}”
                </div>
              )}

              {f.aiSummary && (
                <div className="text-xs text-slate-500 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span>
                    <strong>AI Context:</strong> {f.aiSummary} ({f.aiTokensUsed} tokens)
                  </span>
                </div>
              )}

              {f.replyStatus === "DRAFT_READY" && (
                <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-indigo-900 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      AI Reply Draft ({f.aiDraftLanguage?.toUpperCase()}) — Review & Approve
                    </span>
                    <button
                      onClick={() => regenerateDraft(f.id)}
                      className="inline-flex items-center gap-1 text-indigo-700 hover:underline font-semibold"
                    >
                      <RefreshCw className="w-3 h-3" /> Regenerate
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={draftEdits[f.id] ?? f.aiDraftReply ?? ""}
                    onChange={(e) =>
                      setDraftEdits({ ...draftEdits, [f.id]: e.target.value })
                    }
                    className="w-full p-2.5 rounded-xl border border-indigo-200 bg-white text-xs text-slate-800"
                  />
                  <div className="flex justify-end">
                    <button
                      onClick={() => approveReply(f)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve & Send Reply
                    </button>
                  </div>
                </div>
              )}

              {f.replyStatus === "APPROVED_SENT" && f.approvedReply && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                  <div className="font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Approved & Sent by {f.approvedByUser?.name || "Manager"}{" "}
                    {f.replySentAt
                      ? `on ${new Date(f.replySentAt).toLocaleDateString()}`
                      : ""}
                  </div>
                  <div className="mt-1">{f.approvedReply}</div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
