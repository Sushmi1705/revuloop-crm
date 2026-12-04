"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import {
  PageHeader,
  StatCard,
  StatusBadge,
  Modal,
  ToastBanner,
  ProgressBar,
} from "@/components/ui";
import {
  MessageCircle,
  Send,
  FileText,
  CheckCircle2,
  XCircle,
  Plus,
  Reply,
  ShieldAlert,
} from "lucide-react";

interface WhatsAppMessageRow {
  id: string;
  journeyType: string;
  templateName: string | null;
  direction: string;
  body: string;
  status: string;
  sentAt: string;
  deliveredAt: string | null;
  readAt: string | null;
  customerReply: string | null;
  failureReason: string | null;
  isBillable: boolean;
  costUnits: number;
  customer: {
    id: string;
    name: string;
    mobile: string;
    whatsappOptIn: boolean;
    marketingOptIn: boolean;
  };
  branch: { id: string; name: string } | null;
  visit: { id: string; visitCode: string } | null;
}

interface TemplateRow {
  id: string;
  name: string;
  journeyType: string;
  language: string;
  body: string;
  approvalStatus: string;
}

interface CustomerOption {
  id: string;
  name: string;
  mobile: string;
  whatsappOptIn: boolean;
  marketingOptIn: boolean;
}

export default function WhatsAppPage() {
  const [messages, setMessages] = useState<WhatsAppMessageRow[]>([]);
  const [templates, setTemplates] = useState<TemplateRow[]>([]);
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    deliveredOrRead: 0,
    failed: 0,
    billableUnits: 0,
    quotaUsed: 0,
    quotaLimit: 10000,
  });
  const [tab, setTab] = useState<"MESSAGES" | "TEMPLATES">("MESSAGES");
  const [journeyFilter, setJourneyFilter] = useState("ALL");
  const [banner, setBanner] = useState<{ msg: string; tone: "success" | "error" | "info" }>({
    msg: "",
    tone: "success",
  });

  const [showSendModal, setShowSendModal] = useState(false);
  const [sendForm, setSendForm] = useState({
    customerId: "",
    journeyType: "REMINDER",
    templateName: "",
    body: "",
    bypassFrequencyCheck: false,
  });

  const [showTplModal, setShowTplModal] = useState(false);
  const [tplForm, setTplForm] = useState({
    name: "",
    journeyType: "REMINDER",
    language: "en",
    body: "",
    approvalStatus: "APPROVED",
  });

  const [replyModalMsg, setReplyModalMsg] = useState<WhatsAppMessageRow | null>(null);
  const [simReplyText, setSimReplyText] = useState("Thank you! Confirming my visit.");

  async function load() {
    const qs = journeyFilter !== "ALL" ? `?journey=${journeyFilter}` : "";
    const res = await fetch(`/api/whatsapp${qs}`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setMessages(data.messages || []);
      setTemplates(data.templates || []);
      setCustomers(data.customers || []);
      setStats(data.stats || stats);
      if (!sendForm.customerId && data.customers?.[0]) {
        const firstTpl = data.templates?.[0];
        setSendForm((f) => ({
          ...f,
          customerId: data.customers[0].id,
          templateName: firstTpl?.name || "",
          journeyType: firstTpl?.journeyType || "REMINDER",
          body:
            firstTpl?.body ||
            "Hi! Just checking in with a reminder for your upcoming appointment.",
        }));
      }
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [journeyFilter]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/whatsapp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "SEND_MESSAGE", ...sendForm }),
    });
    const data = await res.json();
    if (!res.ok) {
      setBanner({ msg: data.error || "Message blocked by CRM consent/template rules", tone: "error" });
      return;
    }
    setShowSendModal(false);
    setBanner({
      msg: `WhatsApp message processed (Status: ${data.status || data.message?.status})${
        data.reason ? ` — ${data.reason}` : ""
      }`,
      tone: data.sent ? "success" : "error",
    });
    load();
  }

  async function handleCreateTemplate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/whatsapp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "CREATE_TEMPLATE", ...tplForm }),
    });
    if (res.ok) {
      setShowTplModal(false);
      setTplForm({
        name: "",
        journeyType: "REMINDER",
        language: "en",
        body: "",
        approvalStatus: "APPROVED",
      });
      setBanner({ msg: "WhatsApp template created.", tone: "success" });
      load();
    }
  }

  async function toggleTemplateApproval(t: TemplateRow) {
    const next = t.approvalStatus === "APPROVED" ? "PENDING" : "APPROVED";
    await fetch("/api/whatsapp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "TOGGLE_TEMPLATE_STATUS",
        templateId: t.id,
        approvalStatus: next,
      }),
    });
    load();
  }

  async function handleSimulateReply(e: React.FormEvent) {
    e.preventDefault();
    if (!replyModalMsg) return;
    await fetch("/api/whatsapp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "SIMULATE_CUSTOMER_REPLY",
        messageId: replyModalMsg.id,
        replyText: simReplyText,
      }),
    });
    setReplyModalMsg(null);
    setBanner({ msg: "Customer reply & read receipt recorded.", tone: "success" });
    load();
  }

  const selectedCustomer = customers.find((c) => c.id === sendForm.customerId);

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="WhatsApp Communication & Templates"
          subtitle="Consent-aware messaging across Bill + Feedback, Google Invites, Reminders, Birthdays & Offers with delivery tracking and usage limits."
          badge="Core CRM • Section 8"
          actions={
            <div className="flex gap-2">
              <button
                onClick={() => setShowTplModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50"
              >
                <Plus className="w-3.5 h-3.5" /> New Template
              </button>
              <button
                onClick={() => setShowSendModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold hover:bg-emerald-700 shadow-sm"
              >
                <Send className="w-3.5 h-3.5" /> Send Consent-Checked Message
              </button>
            </div>
          }
        />

        <ToastBanner
          message={banner.msg}
          tone={banner.tone}
          onDismiss={() => setBanner({ msg: "", tone: "success" })}
        />

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Total Messages"
            value={stats.total}
            subtext="Tracked independently from visits"
            icon={MessageCircle}
            tone="indigo"
          />
          <StatCard
            label="Delivered / Read"
            value={stats.deliveredOrRead}
            subtext={`${
              stats.total > 0
                ? Math.round((stats.deliveredOrRead / stats.total) * 100)
                : 0
            }% delivery rate`}
            icon={CheckCircle2}
            tone="emerald"
          />
          <StatCard
            label="Failed Deliveries"
            value={stats.failed}
            subtext="Logged with provider failure reason"
            icon={XCircle}
            tone="rose"
          />
          <StatCard
            label="Billable Quota Usage"
            value={`${stats.quotaUsed.toLocaleString()} / ${stats.quotaLimit.toLocaleString()}`}
            subtext={
              <div className="mt-1">
                <ProgressBar
                  value={stats.quotaUsed}
                  max={stats.quotaLimit}
                  colorClass="bg-emerald-500"
                />
              </div>
            }
            icon={FileText}
            tone="sky"
          />
        </div>

        {/* Tabs & Journey Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex gap-2">
            <button
              onClick={() => setTab("MESSAGES")}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                tab === "MESSAGES"
                  ? "bg-slate-900 text-white shadow-sm"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              Message History ({messages.length})
            </button>
            <button
              onClick={() => setTab("TEMPLATES")}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                tab === "TEMPLATES"
                  ? "bg-slate-900 text-white shadow-sm"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              Approved Templates ({templates.length})
            </button>
          </div>

          {tab === "MESSAGES" && (
            <div className="flex flex-wrap gap-1.5">
              {[
                "ALL",
                "BILL_FEEDBACK",
                "GOOGLE_INVITE",
                "REMINDER",
                "BIRTHDAY",
                "OFFER",
                "COMPLAINT_RECOVERY",
                "FEEDBACK_REPLY",
              ].map((j) => (
                <button
                  key={j}
                  onClick={() => setJourneyFilter(j)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold ${
                    journeyFilter === j
                      ? "bg-indigo-600 text-white"
                      : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {j === "ALL" ? "All Journeys" : j.replace(/_/g, " ")}
                </button>
              ))}
            </div>
          )}
        </div>

        {tab === "MESSAGES" ? (
          <div className="card-elevated overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50/90 text-slate-500 text-[11px] uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="p-3.5">Customer</th>
                  <th className="p-3.5">Journey & Template</th>
                  <th className="p-3.5">Message Content & Reply</th>
                  <th className="p-3.5">Delivery / Read</th>
                  <th className="p-3.5">Usage & Time</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {messages.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="p-3.5">
                      <Link
                        href={`/customers/${m.customer.id}`}
                        className="font-bold text-indigo-600 hover:underline"
                      >
                        {m.customer.name}
                      </Link>
                      <div className="text-slate-500">{m.customer.mobile}</div>
                      {m.branch && (
                        <div className="text-[11px] text-slate-400">{m.branch.name}</div>
                      )}
                    </td>
                    <td className="p-3.5">
                      <StatusBadge label={m.journeyType.replace(/_/g, " ")} variant="info" dot={false} />
                      {m.templateName && (
                        <div className="font-mono text-[11px] text-slate-500 mt-1">
                          {m.templateName}
                        </div>
                      )}
                      {m.visit && (
                        <Link
                          href={`/visits/${m.visit.id}`}
                          className="text-[11px] text-indigo-600 hover:underline block mt-0.5"
                        >
                          Visit {m.visit.visitCode}
                        </Link>
                      )}
                    </td>
                    <td className="p-3.5 max-w-md">
                      <p className="text-slate-800 leading-relaxed">{m.body}</p>
                      {m.customerReply && (
                        <div className="mt-1.5 p-2 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-900">
                          <span className="font-semibold">Customer Reply: </span>
                          {m.customerReply}
                        </div>
                      )}
                      {m.failureReason && (
                        <div className="mt-1.5 p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                          Failure: {m.failureReason}
                        </div>
                      )}
                    </td>
                    <td className="p-3.5">
                      <StatusBadge
                        label={m.status}
                        variant={
                          m.status === "READ" || m.status === "DELIVERED"
                            ? "success"
                            : m.status === "FAILED"
                              ? "danger"
                              : "info"
                        }
                      />
                      {m.readAt && (
                        <div className="text-[11px] text-slate-400 mt-1">
                          Read {new Date(m.readAt).toLocaleTimeString()}
                        </div>
                      )}
                    </td>
                    <td className="p-3.5 text-slate-500">
                      <div className="font-semibold text-slate-700">
                        {m.isBillable ? `${m.costUnits} unit` : "Non-billable"}
                      </div>
                      <div className="text-[11px]">
                        {new Date(m.sentAt).toLocaleString()}
                      </div>
                    </td>
                    <td className="p-3.5 text-right">
                      {m.status !== "FAILED" && (
                        <button
                          onClick={() => setReplyModalMsg(m)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 font-semibold"
                        >
                          <Reply className="w-3 h-3" /> Log Reply
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {templates.map((t) => (
              <div key={t.id} className="card-elevated p-5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-sm font-bold text-slate-900">
                      {t.name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {t.journeyType.replace(/_/g, " ")} • Language:{" "}
                      {t.language.toUpperCase()}
                    </div>
                  </div>
                  <button
                    onClick={() => toggleTemplateApproval(t)}
                    title="Click to toggle approval status"
                  >
                    <StatusBadge
                      label={t.approvalStatus}
                      variant={
                        t.approvalStatus === "APPROVED"
                          ? "success"
                          : t.approvalStatus === "REJECTED"
                            ? "danger"
                            : "warning"
                      }
                    />
                  </button>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-700 leading-relaxed">
                  {t.body}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Send Message Modal */}
      <Modal
        open={showSendModal}
        onClose={() => setShowSendModal(false)}
        title="Send Consent-Aware WhatsApp Message"
        subtitle="Automatically enforces WhatsApp opt-in, marketing opt-in, approved templates & frequency limits."
      >
        <form onSubmit={handleSend} className="space-y-3.5 text-sm">
          <div>
            <label className="block text-xs font-semibold mb-1">Customer</label>
            <select
              value={sendForm.customerId}
              onChange={(e) =>
                setSendForm({ ...sendForm, customerId: e.target.value })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.mobile}) — WA:{c.whatsappOptIn ? "IN" : "OUT"} | MKT:
                  {c.marketingOptIn ? "IN" : "OUT"}
                </option>
              ))}
            </select>
          </div>

          {selectedCustomer &&
            (!selectedCustomer.whatsappOptIn ||
              (sendForm.journeyType === "OFFER" &&
                !selectedCustomer.marketingOptIn)) && (
              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>
                  Note: Customer consent will block this send — submit to verify CRM
                  guardrails.
                </span>
              </div>
            )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Journey Type</label>
              <select
                value={sendForm.journeyType}
                onChange={(e) =>
                  setSendForm({ ...sendForm, journeyType: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                <option value="REMINDER">Reminder</option>
                <option value="BIRTHDAY">Birthday Greeting</option>
                <option value="OFFER">Marketing Offer</option>
                <option value="BILL_FEEDBACK">Bill + Feedback</option>
                <option value="GOOGLE_INVITE">Google Invite</option>
                <option value="COMPLAINT_RECOVERY">Complaint Recovery</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Template</label>
              <select
                value={sendForm.templateName}
                onChange={(e) => {
                  const tpl = templates.find((t) => t.name === e.target.value);
                  setSendForm({
                    ...sendForm,
                    templateName: e.target.value,
                    journeyType: tpl?.journeyType || sendForm.journeyType,
                    body: tpl?.body || sendForm.body,
                  });
                }}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                <option value="">Freeform (No template check)</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.name}>
                    {t.name} ({t.approvalStatus})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Message Body *</label>
            <textarea
              required
              rows={3}
              value={sendForm.body}
              onChange={(e) => setSendForm({ ...sendForm, body: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={sendForm.bypassFrequencyCheck}
              onChange={(e) =>
                setSendForm({
                  ...sendForm,
                  bypassFrequencyCheck: e.target.checked,
                })
              }
            />
            Bypass frequency cooldown (for manual urgent service recovery)
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowSendModal(false)}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold hover:bg-emerald-700"
            >
              Send via WhatsApp
            </button>
          </div>
        </form>
      </Modal>

      {/* New Template Modal */}
      <Modal
        open={showTplModal}
        onClose={() => setShowTplModal(false)}
        title="Create WhatsApp Template"
      >
        <form onSubmit={handleCreateTemplate} className="space-y-3 text-sm">
          <div>
            <label className="block text-xs font-semibold mb-1">Template Name *</label>
            <input
              required
              value={tplForm.name}
              onChange={(e) => setTplForm({ ...tplForm, name: e.target.value })}
              placeholder="e.g. vip_birthday_gift"
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-mono"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-semibold mb-1">Journey</label>
              <select
                value={tplForm.journeyType}
                onChange={(e) =>
                  setTplForm({ ...tplForm, journeyType: e.target.value })
                }
                className="w-full px-2.5 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                <option value="REMINDER">REMINDER</option>
                <option value="BIRTHDAY">BIRTHDAY</option>
                <option value="OFFER">OFFER</option>
                <option value="BILL_FEEDBACK">BILL_FEEDBACK</option>
                <option value="GOOGLE_INVITE">GOOGLE_INVITE</option>
                <option value="COMPLAINT_RECOVERY">COMPLAINT_RECOVERY</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Language</label>
              <select
                value={tplForm.language}
                onChange={(e) =>
                  setTplForm({ ...tplForm, language: e.target.value })
                }
                className="w-full px-2.5 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                <option value="en">en</option>
                <option value="ar">ar</option>
                <option value="hi">hi</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Status</label>
              <select
                value={tplForm.approvalStatus}
                onChange={(e) =>
                  setTplForm({ ...tplForm, approvalStatus: e.target.value })
                }
                className="w-full px-2.5 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                <option value="APPROVED">APPROVED</option>
                <option value="PENDING">PENDING</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Template Body *</label>
            <textarea
              required
              rows={3}
              value={tplForm.body}
              onChange={(e) => setTplForm({ ...tplForm, body: e.target.value })}
              placeholder="Hi {{name}}, enjoy 15% off at {{branch}}..."
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowTplModal(false)}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold"
            >
              Save Template
            </button>
          </div>
        </form>
      </Modal>

      {/* Simulate Customer Reply Modal */}
      <Modal
        open={Boolean(replyModalMsg)}
        onClose={() => setReplyModalMsg(null)}
        title="Record / Simulate Customer Reply"
      >
        <form onSubmit={handleSimulateReply} className="space-y-3 text-sm">
          <div>
            <label className="block text-xs font-semibold mb-1">
              Customer Reply Text
            </label>
            <textarea
              required
              rows={3}
              value={simReplyText}
              onChange={(e) => setSimReplyText(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReplyModalMsg(null)}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold"
            >
              Save Reply & Mark Read
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
