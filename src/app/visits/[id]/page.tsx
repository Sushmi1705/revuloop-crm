"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { PageHeader, StatusBadge, StarDisplay, ToastBanner } from "@/components/ui";
import {
  ArrowLeft,
  CalendarCheck,
  Receipt,
  MessageSquareHeart,
  AlertTriangle,
  MessageCircle,
  Clock,
  CheckCircle2,
  ExternalLink,
  Sparkles,
} from "lucide-react";

interface VisitDetail {
  id: string;
  visitCode: string;
  visitDate: string;
  status: string;
  paymentStatus: string;
  posReference: string | null;
  notes: string | null;
  feedbackRequestSent: boolean;
  googleInviteSent: boolean;
  branch: { id: string; name: string; code: string; address: string };
  customer: {
    id: string;
    name: string;
    customerCode: string;
    mobile: string;
    whatsappOptIn: boolean;
    preferredLanguage: string;
  };
  staff: { id: string; name: string; title: string };
  service: { id: string; name: string; category: string; price: number };
  posBill: {
    id: string;
    billNumber: string;
    subtotal: number;
    discountAmount: number;
    couponCode: string | null;
    totalAmount: number;
    paidAmount: number;
    balanceDue: number;
    paymentStatus: string;
    items: Array<{
      id: string;
      itemName: string;
      quantity: number;
      unitPrice: number;
      lineTotal: number;
      staff: { name: string } | null;
    }>;
  } | null;
  feedback: {
    id: string;
    token: string;
    staffRating: number | null;
    serviceRating: number | null;
    comment: string | null;
    aiSentiment: string | null;
    aiTopic: string | null;
    aiDraftReply: string | null;
    replyStatus: string;
    approvedReply: string | null;
    submittedAt: string | null;
  } | null;
  complaints: Array<{
    id: string;
    ticketNumber: string;
    severity: string;
    status: string;
    description: string;
    assignedTo: { name: string } | null;
  }>;
  whatsappMessages: Array<{
    id: string;
    journeyType: string;
    templateName: string | null;
    body: string;
    status: string;
    sentAt: string;
  }>;
  followUps: Array<{
    id: string;
    type: string;
    dueDate: string;
    priority: string;
    status: string;
    notes: string | null;
    assignedTo: { name: string };
  }>;
}

export default function VisitDetailsPage() {
  const params = useParams<{ id: string }>();
  const [visit, setVisit] = useState<VisitDetail | null>(null);
  const [banner, setBanner] = useState("");

  async function load() {
    const res = await fetch(`/api/visits/${params.id}`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setVisit(data.visit);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  async function completeVisit() {
    if (!visit) return;
    const res = await fetch(`/api/visits/${visit.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "COMPLETED" }),
    });
    if (res.ok) {
      const data = await res.json();
      setBanner(
        data.workflowResult
          ? `Visit completed! Feedback link /f/${data.workflowResult.feedbackToken} ready.`
          : "Visit marked as completed."
      );
      load();
    }
  }

  if (!visit) {
    return (
      <AppShell>
        <div className="p-12 text-center text-sm text-slate-500">
          Loading visit details...
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/visits"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Visits
          </Link>
          <span className="font-mono text-xs text-slate-400">
            Core Event • {visit.visitCode}
          </span>
        </div>

        <PageHeader
          title={`${visit.service.name} — ${visit.visitCode}`}
          subtitle={`${new Date(visit.visitDate).toLocaleString()} • ${visit.branch.name} (${visit.branch.code}) • Served by ${visit.staff.name}`}
          badge={visit.status}
          actions={
            <div className="flex items-center gap-2">
              {visit.status !== "COMPLETED" && (
                <button
                  onClick={completeVisit}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold hover:bg-emerald-700"
                >
                  <CheckCircle2 className="w-4 h-4" /> Complete & Trigger Journeys
                </button>
              )}
              {visit.feedback && (
                <Link
                  href={`/f/${visit.feedback.token}`}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700"
                >
                  Open Feedback Form <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          }
        />

        <ToastBanner message={banner} onDismiss={() => setBanner("")} />

        {/* Architecture Chain Card */}
        <div className="card-elevated p-5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
            Connected Visit Relationship Graph
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-slate-400 font-semibold">Customer</div>
              <Link
                href={`/customers/${visit.customer.id}`}
                className="text-sm font-bold text-indigo-600 hover:underline mt-1 block"
              >
                {visit.customer.name}
              </Link>
              <div className="text-slate-500 mt-0.5">
                {visit.customer.customerCode} • {visit.customer.mobile}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-slate-400 font-semibold">Branch & Staff</div>
              <div className="text-sm font-bold text-slate-900 mt-1">
                {visit.staff.name}
              </div>
              <div className="text-slate-500 mt-0.5">
                {visit.branch.name} • {visit.staff.title}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-slate-400 font-semibold">Service & POS Ref</div>
              <div className="text-sm font-bold text-slate-900 mt-1">
                {visit.service.name}
              </div>
              <div className="text-slate-500 mt-0.5 font-mono">
                {visit.posReference || "No POS ref"}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-slate-400 font-semibold">Automated Journeys</div>
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                <StatusBadge
                  label={
                    visit.feedbackRequestSent ? "Feedback Sent" : "Feedback Pending"
                  }
                  variant={visit.feedbackRequestSent ? "success" : "warning"}
                />
                <StatusBadge
                  label={
                    visit.googleInviteSent ? "Google Invite Sent" : "No Google Invite"
                  }
                  variant={visit.googleInviteSent ? "info" : "neutral"}
                />
              </div>
            </div>
          </div>
          {visit.notes && (
            <div className="mt-4 p-3 rounded-xl bg-indigo-50/50 border border-indigo-100 text-xs text-slate-700">
              <span className="font-semibold text-indigo-900">Visit Notes: </span>
              {visit.notes}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Linked POS Bill */}
          <div className="card-elevated p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Receipt className="w-4 h-4 text-emerald-600" />
                Linked POS Bill & Staff Attribution
              </h2>
              {visit.posBill && (
                <StatusBadge
                  label={visit.posBill.paymentStatus}
                  variant={
                    visit.posBill.paymentStatus === "PAID"
                      ? "success"
                      : "warning"
                  }
                />
              )}
            </div>
            {visit.posBill ? (
              <div className="space-y-3 text-xs">
                <div className="flex justify-between items-center p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div>
                    <div className="font-bold text-slate-900 font-mono">
                      {visit.posBill.billNumber}
                    </div>
                    <div className="text-slate-500">
                      Total: AED {visit.posBill.totalAmount} • Paid: AED{" "}
                      {visit.posBill.paidAmount}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-slate-400">Balance Due</div>
                    <div className="text-sm font-extrabold text-amber-600">
                      AED {visit.posBill.balanceDue}
                    </div>
                  </div>
                </div>
                <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl">
                  {visit.posBill.items.map((it) => (
                    <div
                      key={it.id}
                      className="p-2.5 flex items-center justify-between"
                    >
                      <div>
                        <span className="font-semibold text-slate-800">
                          {it.quantity}× {it.itemName}
                        </span>
                        {it.staff && (
                          <span className="text-slate-500 ml-2">
                            (Staff: {it.staff.name})
                          </span>
                        )}
                      </div>
                      <span className="font-bold tabular-nums">
                        AED {it.lineTotal}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400">No POS bill linked to this visit.</p>
            )}
          </div>

          {/* Private Feedback & AI Analysis */}
          <div className="card-elevated p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <MessageSquareHeart className="w-4 h-4 text-indigo-600" />
                Private Feedback & AI Draft
              </h2>
              {visit.feedback && (
                <StatusBadge
                  label={visit.feedback.replyStatus}
                  variant={
                    visit.feedback.replyStatus === "APPROVED_SENT"
                      ? "success"
                      : visit.feedback.replyStatus === "DRAFT_READY"
                        ? "info"
                        : "neutral"
                  }
                />
              )}
            </div>
            {visit.feedback ? (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="text-slate-500 mb-1">Staff Rating</div>
                    <StarDisplay rating={visit.feedback.staffRating} />
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="text-slate-500 mb-1">Service Rating</div>
                    <StarDisplay rating={visit.feedback.serviceRating} />
                  </div>
                </div>
                {visit.feedback.comment && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-slate-800">
                    “{visit.feedback.comment}”
                  </div>
                )}
                {visit.feedback.aiDraftReply && (
                  <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 text-indigo-950">
                    <div className="font-bold flex items-center gap-1 mb-1">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-600" /> AI Draft
                      ({visit.feedback.aiSentiment})
                    </div>
                    {visit.feedback.approvedReply || visit.feedback.aiDraftReply}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                Feedback token will be generated when the visit is completed.
              </p>
            )}
          </div>

          {/* Complaints & Follow-ups */}
          <div className="card-elevated p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              Linked Complaints ({visit.complaints.length}) & Follow-ups ({visit.followUps.length})
            </h2>
            {visit.complaints.length === 0 && visit.followUps.length === 0 ? (
              <p className="text-xs text-slate-400">
                No complaints or follow-up tasks linked to this visit.
              </p>
            ) : (
              <div className="space-y-2 text-xs">
                {visit.complaints.map((c) => (
                  <div
                    key={c.id}
                    className="p-3 rounded-xl border border-rose-200 bg-rose-50/40"
                  >
                    <div className="flex justify-between font-bold text-slate-900">
                      <span>
                        {c.ticketNumber} ({c.severity})
                      </span>
                      <StatusBadge
                        label={c.status}
                        variant={c.status === "RESOLVED" ? "success" : "danger"}
                      />
                    </div>
                    <p className="text-slate-600 mt-1">{c.description}</p>
                  </div>
                ))}
                {visit.followUps.map((f) => (
                  <div
                    key={f.id}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex justify-between items-center"
                  >
                    <div>
                      <div className="font-semibold text-slate-900 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                        {f.type.replace(/_/g, " ")}
                      </div>
                      <div className="text-slate-500">
                        Owner: {f.assignedTo.name} • Due{" "}
                        {new Date(f.dueDate).toLocaleDateString()}
                      </div>
                    </div>
                    <StatusBadge label={f.status} variant="neutral" />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* WhatsApp Messages */}
          <div className="card-elevated p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-emerald-600" />
              Visit WhatsApp Communications ({visit.whatsappMessages.length})
            </h2>
            {visit.whatsappMessages.length === 0 ? (
              <p className="text-xs text-slate-400">
                No WhatsApp messages recorded for this visit.
              </p>
            ) : (
              <div className="space-y-2 text-xs">
                {visit.whatsappMessages.map((m) => (
                  <div
                    key={m.id}
                    className="p-3 rounded-xl border border-slate-200 space-y-1"
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-slate-800">
                        {m.journeyType} {m.templateName ? `• ${m.templateName}` : ""}
                      </span>
                      <StatusBadge
                        label={m.status}
                        variant={
                          m.status === "FAILED"
                            ? "danger"
                            : m.status === "READ" || m.status === "DELIVERED"
                              ? "success"
                              : "info"
                        }
                      />
                    </div>
                    <p className="text-slate-600">{m.body}</p>
                    <div className="text-[11px] text-slate-400">
                      {new Date(m.sentAt).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
