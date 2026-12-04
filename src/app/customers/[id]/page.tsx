"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import {
  StatusBadge,
  StarDisplay,
  Modal,
  ToastBanner,
  AvatarInitials,
} from "@/components/ui";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  XCircle,
  MessageCircle,
  CalendarCheck,
  AlertTriangle,
  Clock,
  Receipt,
  Pencil,
  ExternalLink,
} from "lucide-react";

interface Customer360Data {
  customer: {
    id: string;
    customerCode: string;
    name: string;
    mobile: string;
    email: string | null;
    primaryBranchId: string | null;
    preferredStaffId: string | null;
    preferredServiceId: string | null;
    whatsappOptIn: boolean;
    marketingOptIn: boolean;
    preferredLanguage: string;
    birthday: string | null;
    anniversary: string | null;
    preferencesNotes: string | null;
    customFields: string;
    loyaltyPoints: number;
    loyaltyTier: string;
    primaryBranch: { id: string; name: string } | null;
    preferredStaff: { id: string; name: string; title: string } | null;
    preferredService: { id: string; name: string; price: number } | null;
    visits: Array<{
      id: string;
      visitCode: string;
      visitDate: string;
      status: string;
      paymentStatus: string;
      posReference: string | null;
      branch: { name: string };
      staff: { name: string };
      service: { name: string };
    }>;
    posBills: Array<{
      id: string;
      billNumber: string;
      totalAmount: number;
      paidAmount: number;
      balanceDue: number;
      paymentStatus: string;
      transactionDate: string;
      branch: { name: string };
      items: Array<{ id: string; itemName: string; quantity: number; lineTotal: number }>;
    }>;
    feedbacks: Array<{
      id: string;
      token: string;
      staffRating: number | null;
      serviceRating: number | null;
      comment: string | null;
      aiSentiment: string | null;
      aiTopic: string | null;
      aiDraftReply: string | null;
      replyStatus: string;
      submittedAt: string | null;
    }>;
    complaints: Array<{
      id: string;
      ticketNumber: string;
      severity: string;
      status: string;
      description: string;
      resolutionAction: string | null;
      assignedTo: { name: string } | null;
    }>;
    whatsappMessages: Array<{
      id: string;
      journeyType: string;
      templateName: string | null;
      body: string;
      status: string;
      sentAt: string;
      customerReply: string | null;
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
    coupons?: Array<{
      id: string;
      code: string;
      type: string;
      value: number;
      reason: string;
    }>;
  };
  summary: {
    visitCount: number;
    relationshipStatus: string;
    totalSpend: number;
    totalBalanceDue: number;
    lastVisit: string | null;
    avgFeedback: number | null;
    openComplaints: number;
    googleInvitesCount: number;
  };
  timeline: Array<{
    id: string;
    type: string;
    date: string;
    title: string;
    subtitle: string;
    meta: string;
  }>;
  customFieldsSchema: Array<{ key: string; label: string; type: string }>;
  branches: Array<{ id: string; name: string }>;
  staffList: Array<{ id: string; name: string }>;
  servicesList: Array<{ id: string; name: string }>;
}

export default function Customer360Page() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<Customer360Data | null>(null);
  const [activeTab, setActiveTab] = useState<
    | "TIMELINE"
    | "VISITS"
    | "POS_BILLS"
    | "FEEDBACK"
    | "COMPLAINTS"
    | "COMMUNICATION"
    | "NEXT_ACTION"
  >("TIMELINE");
  const [showEdit, setShowEdit] = useState(false);
  const [banner, setBanner] = useState("");
  const [editForm, setEditForm] = useState({
    name: "",
    mobile: "",
    email: "",
    primaryBranchId: "",
    preferredLanguage: "en",
    preferredStaffId: "",
    preferredServiceId: "",
    birthday: "",
    anniversary: "",
    preferencesNotes: "",
    customFields: {} as Record<string, string>,
  });

  async function load() {
    const res = await fetch(`/api/customers/${params.id}`, { cache: "no-store" });
    if (res.ok) {
      const d: Customer360Data = await res.json();
      setData(d);
      let cf: Record<string, string> = {};
      try {
        cf = JSON.parse(d.customer.customFields || "{}");
      } catch {
        cf = {};
      }
      setEditForm({
        name: d.customer.name,
        mobile: d.customer.mobile,
        email: d.customer.email || "",
        primaryBranchId: d.customer.primaryBranchId || "",
        preferredLanguage: d.customer.preferredLanguage || "en",
        preferredStaffId: d.customer.preferredStaffId || "",
        preferredServiceId: d.customer.preferredServiceId || "",
        birthday: d.customer.birthday ? d.customer.birthday.slice(0, 10) : "",
        anniversary: d.customer.anniversary
          ? d.customer.anniversary.slice(0, 10)
          : "",
        preferencesNotes: d.customer.preferencesNotes || "",
        customFields: cf,
      });
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  async function toggleConsent(
    field: "whatsappOptIn" | "marketingOptIn",
    val: boolean
  ) {
    await fetch(`/api/customers/${params.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: val }),
    });
    setBanner("Customer communication consent updated.");
    load();
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/customers/${params.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editForm),
    });
    if (res.ok) {
      setShowEdit(false);
      setBanner("Customer 360° profile updated.");
      load();
    }
  }

  if (!data) {
    return (
      <AppShell>
        <div className="p-12 text-center text-sm text-slate-500">
          Loading Customer 360° profile...
        </div>
      </AppShell>
    );
  }

  const c = data.customer;
  let parsedCustomFields: Record<string, string> = {};
  try {
    parsedCustomFields = JSON.parse(c.customFields || "{}");
  } catch {
    parsedCustomFields = {};
  }

  return (
    <AppShell>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <Link
            href="/customers"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Customers
          </Link>
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-slate-400">
              Customer 360° • {c.customerCode}
            </span>
            <button
              onClick={() => setShowEdit(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Pencil className="w-3.5 h-3.5" /> Edit Profile
            </button>
          </div>
        </div>

        <ToastBanner message={banner} onDismiss={() => setBanner("")} />

        {/* Section 1: Summary Banner */}
        <div className="card-elevated p-6 bg-gradient-to-br from-white via-white to-indigo-50/40">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <AvatarInitials name={c.name} size="lg" tone="indigo" />
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-2xl font-extrabold text-slate-900">
                    {c.name}
                  </h1>
                  <StatusBadge
                    label={data.summary.relationshipStatus}
                    variant={
                      data.summary.relationshipStatus === "Returning"
                        ? "info"
                        : "success"
                    }
                  />
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 inline-flex items-center gap-1 border border-amber-200">
                    <Award className="w-3.5 h-3.5" /> {c.loyaltyTier} (
                    {c.loyaltyPoints} pts)
                  </span>
                </div>
                <div className="text-xs text-slate-500 mt-1.5">
                  {c.mobile} {c.email ? `• ${c.email}` : ""} • Branch:{" "}
                  {c.primaryBranch?.name || "—"} • Language:{" "}
                  {c.preferredLanguage.toUpperCase()}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="bg-white px-3.5 py-2.5 rounded-xl border border-slate-200/80 shadow-sm">
                <div className="text-[10px] font-bold uppercase text-slate-400">
                  Visits
                </div>
                <div className="text-lg font-extrabold text-slate-900 tabular-nums">
                  {data.summary.visitCount}
                </div>
              </div>
              <div className="bg-white px-3.5 py-2.5 rounded-xl border border-slate-200/80 shadow-sm">
                <div className="text-[10px] font-bold uppercase text-slate-400">
                  Total Spend
                </div>
                <div className="text-lg font-extrabold text-slate-900 tabular-nums">
                  AED {data.summary.totalSpend.toLocaleString()}
                </div>
              </div>
              <div className="bg-white px-3.5 py-2.5 rounded-xl border border-slate-200/80 shadow-sm">
                <div className="text-[10px] font-bold uppercase text-slate-400">
                  Last Visit
                </div>
                <div className="text-sm font-bold text-slate-900 mt-0.5">
                  {data.summary.lastVisit
                    ? new Date(data.summary.lastVisit).toLocaleDateString()
                    : "None"}
                </div>
              </div>
              <div className="bg-white px-3.5 py-2.5 rounded-xl border border-slate-200/80 shadow-sm">
                <div className="text-[10px] font-bold uppercase text-slate-400">
                  Avg Feedback
                </div>
                <div className="text-lg font-extrabold text-slate-900 tabular-nums">
                  {data.summary.avgFeedback ?? "No data"}
                </div>
              </div>
              <div className="bg-white px-3.5 py-2.5 rounded-xl border border-slate-200/80 shadow-sm">
                <div className="text-[10px] font-bold uppercase text-slate-400">
                  Open Complaints
                </div>
                <div
                  className={`text-lg font-extrabold tabular-nums ${
                    data.summary.openComplaints > 0
                      ? "text-rose-600"
                      : "text-emerald-600"
                  }`}
                >
                  {data.summary.openComplaints}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Section 2: Profile, Preferences & Consent */}
          <div className="card-elevated p-5 space-y-4 h-fit">
            <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2.5">
              Profile, Consent & Preferences
            </h2>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">WhatsApp Opt-In</span>
                <button
                  onClick={() => toggleConsent("whatsappOptIn", !c.whatsappOptIn)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold ${
                    c.whatsappOptIn
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-rose-100 text-rose-700"
                  }`}
                >
                  {c.whatsappOptIn ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" /> Opted In
                    </>
                  ) : (
                    <>
                      <XCircle className="w-3.5 h-3.5" /> Opted Out
                    </>
                  )}
                </button>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Marketing Offers</span>
                <button
                  onClick={() =>
                    toggleConsent("marketingOptIn", !c.marketingOptIn)
                  }
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold ${
                    c.marketingOptIn
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {c.marketingOptIn ? "Allowed" : "Disallowed"}
                </button>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Preferred Staff</span>
                <span className="font-semibold text-slate-800">
                  {c.preferredStaff?.name || "None"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Preferred Service</span>
                <span className="font-semibold text-slate-800">
                  {c.preferredService?.name || "None"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Birthday</span>
                <span className="font-semibold text-slate-800">
                  {c.birthday ? new Date(c.birthday).toLocaleDateString() : "—"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Anniversary</span>
                <span className="font-semibold text-slate-800">
                  {c.anniversary
                    ? new Date(c.anniversary).toLocaleDateString()
                    : "—"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Balance Due</span>
                <span
                  className={`font-bold ${
                    data.summary.totalBalanceDue > 0
                      ? "text-amber-600"
                      : "text-slate-700"
                  }`}
                >
                  AED {data.summary.totalBalanceDue.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Google Invites Sent</span>
                <span className="font-semibold text-slate-800">
                  {data.summary.googleInvitesCount}
                </span>
              </div>
              {data.customFieldsSchema.map((cf) => (
                <div key={cf.key} className="flex justify-between">
                  <span className="text-slate-500">{cf.label}</span>
                  <span className="font-semibold text-slate-800">
                    {parsedCustomFields[cf.key] || "—"}
                  </span>
                </div>
              ))}
              {c.coupons && c.coupons.length > 0 && (
                <div className="pt-2 border-t border-slate-100">
                  <div className="text-slate-500 mb-1.5">Customer Coupons</div>
                  <div className="flex flex-wrap gap-1.5">
                    {c.coupons.map((cp) => (
                      <span
                        key={cp.id}
                        className="px-2 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-indigo-700 font-mono font-bold"
                      >
                        {cp.code}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {c.preferencesNotes && (
                <div className="pt-2 border-t border-slate-100">
                  <div className="text-slate-500 mb-1">Notes</div>
                  <div className="p-2.5 bg-slate-50 rounded-xl text-slate-700">
                    {c.preferencesNotes}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right 2 Columns */}
          <div className="lg:col-span-2 card-elevated p-5">
            <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-3 mb-4">
              {(
                [
                  ["TIMELINE", "Timeline"],
                  ["VISITS", `Visits (${c.visits.length})`],
                  ["POS_BILLS", `POS Bills (${c.posBills.length})`],
                  ["FEEDBACK", `Feedback (${c.feedbacks.length})`],
                  ["COMPLAINTS", `Complaints (${c.complaints.length})`],
                  ["COMMUNICATION", `WhatsApp (${c.whatsappMessages.length})`],
                  ["NEXT_ACTION", `Next Actions (${c.followUps.length})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setActiveTab(key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                    activeTab === key
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {activeTab === "TIMELINE" && (
              <div className="relative pl-5 space-y-3 before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-[2px] before:bg-slate-200">
                {data.timeline.map((item) => (
                  <div
                    key={item.id}
                    className="relative p-3.5 rounded-xl border border-slate-100 bg-slate-50/70 flex items-start justify-between gap-3 text-xs"
                  >
                    <span
                      className={`absolute -left-[19px] top-4 w-2.5 h-2.5 rounded-full ring-4 ring-white ${
                        item.type === "COMPLAINT"
                          ? "bg-rose-500"
                          : item.type === "FEEDBACK"
                            ? "bg-amber-400"
                            : item.type === "WHATSAPP"
                              ? "bg-emerald-500"
                              : "bg-indigo-500"
                      }`}
                    />
                    <div>
                      <div className="font-bold text-slate-900">{item.title}</div>
                      <div className="text-slate-600 mt-0.5">{item.subtitle}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <StatusBadge label={item.meta} variant="neutral" dot={false} />
                      <div className="text-[11px] text-slate-400 mt-1">
                        {new Date(item.date).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === "VISITS" && (
              <div className="space-y-3">
                {c.visits.map((v) => (
                  <Link
                    key={v.id}
                    href={`/visits/${v.id}`}
                    className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between text-xs hover:border-indigo-300 transition-colors"
                  >
                    <div>
                      <div className="font-bold text-slate-900 flex items-center gap-1.5">
                        <CalendarCheck className="w-3.5 h-3.5 text-indigo-600" />
                        {v.service.name} ({v.visitCode})
                        <ExternalLink className="w-3 h-3 text-slate-400" />
                      </div>
                      <div className="text-slate-500 mt-0.5">
                        {new Date(v.visitDate).toLocaleString()} • {v.branch.name} •
                        Staff: {v.staff.name} • POS: {v.posReference || "—"}
                      </div>
                    </div>
                    <StatusBadge
                      label={v.paymentStatus}
                      variant={v.paymentStatus === "PAID" ? "success" : "warning"}
                    />
                  </Link>
                ))}
              </div>
            )}

            {activeTab === "POS_BILLS" && (
              <div className="space-y-3">
                {c.posBills.map((b) => (
                  <div
                    key={b.id}
                    className="p-3.5 rounded-xl border border-slate-200 text-xs space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-slate-900 flex items-center gap-1.5 font-mono">
                        <Receipt className="w-3.5 h-3.5 text-emerald-600" />
                        {b.billNumber}
                      </div>
                      <StatusBadge
                        label={b.paymentStatus}
                        variant={
                          b.paymentStatus === "PAID" ? "success" : "warning"
                        }
                      />
                    </div>
                    <div className="text-slate-500">
                      {b.branch.name} •{" "}
                      {new Date(b.transactionDate).toLocaleDateString()} • Total:
                      AED {b.totalAmount} • Paid: AED {b.paidAmount} • Due: AED{" "}
                      {b.balanceDue}
                    </div>
                    {b.items.length > 0 && (
                      <div className="text-slate-700 bg-slate-50 p-2 rounded-lg">
                        {b.items
                          .map(
                            (it) =>
                              `${it.quantity}× ${it.itemName} (AED ${it.lineTotal})`
                          )
                          .join(" • ")}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {activeTab === "FEEDBACK" && (
              <div className="space-y-3">
                {c.feedbacks.map((f) => (
                  <div
                    key={f.id}
                    className="p-3.5 rounded-xl border border-slate-200 text-xs space-y-2"
                  >
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-3">
                        <span>
                          Staff: <StarDisplay rating={f.staffRating} />
                        </span>
                        <span>
                          Service: <StarDisplay rating={f.serviceRating} />
                        </span>
                      </div>
                      <StatusBadge
                        label={f.aiSentiment || f.replyStatus}
                        variant={
                          f.aiSentiment === "POSITIVE"
                            ? "success"
                            : f.aiSentiment === "COMPLAINT" ||
                                f.aiSentiment === "NEGATIVE"
                              ? "danger"
                              : "info"
                        }
                      />
                    </div>
                    {f.comment && <p className="text-slate-700">“{f.comment}”</p>}
                    {f.aiDraftReply && (
                      <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-slate-600">
                        <strong>AI Draft ({f.replyStatus}):</strong>{" "}
                        {f.aiDraftReply}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {activeTab === "COMPLAINTS" && (
              <div className="space-y-3">
                {c.complaints.length === 0 ? (
                  <p className="text-xs text-slate-400">No complaints recorded.</p>
                ) : (
                  c.complaints.map((cmp) => (
                    <div
                      key={cmp.id}
                      className="p-3.5 rounded-xl border border-slate-200 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                          {cmp.ticketNumber} ({cmp.severity})
                        </span>
                        <StatusBadge
                          label={cmp.status}
                          variant={
                            cmp.status === "RESOLVED" ? "success" : "danger"
                          }
                        />
                      </div>
                      <p className="text-slate-600">{cmp.description}</p>
                      <div className="text-slate-400">
                        Owner: {cmp.assignedTo?.name || "Unassigned"}{" "}
                        {cmp.resolutionAction
                          ? `• Resolution: ${cmp.resolutionAction}`
                          : ""}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === "COMMUNICATION" && (
              <div className="space-y-3">
                {c.whatsappMessages.map((m) => (
                  <div
                    key={m.id}
                    className="p-3.5 rounded-xl border border-slate-200 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                        <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                        {m.journeyType} {m.templateName ? `(${m.templateName})` : ""}
                      </span>
                      <StatusBadge
                        label={m.status}
                        variant={
                          m.status === "FAILED" ? "danger" : "success"
                        }
                      />
                    </div>
                    <p className="text-slate-600">{m.body}</p>
                    {m.customerReply && (
                      <div className="p-2 bg-indigo-50 text-indigo-800 rounded-lg">
                        Customer Reply: {m.customerReply}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {activeTab === "NEXT_ACTION" && (
              <div className="space-y-3">
                {c.followUps.map((t) => (
                  <div
                    key={t.id}
                    className="p-3.5 rounded-xl border border-slate-200 text-xs flex items-center justify-between"
                  >
                    <div>
                      <div className="font-bold text-slate-900 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                        {t.type.replace(/_/g, " ")} ({t.priority})
                      </div>
                      <div className="text-slate-500 mt-0.5">
                        Owner: {t.assignedTo.name} • Due{" "}
                        {new Date(t.dueDate).toLocaleDateString()} • {t.notes}
                      </div>
                    </div>
                    <StatusBadge
                      label={t.status}
                      variant={
                        t.status === "COMPLETED" ? "success" : "warning"
                      }
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Edit Customer Profile Modal */}
      <Modal
        open={showEdit}
        onClose={() => setShowEdit(false)}
        title={`Edit ${c.name}`}
        maxWidth="max-w-xl"
      >
        <form onSubmit={saveProfile} className="space-y-3 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Full Name</label>
              <input
                required
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Mobile</label>
              <input
                required
                value={editForm.mobile}
                onChange={(e) =>
                  setEditForm({ ...editForm, mobile: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Email</label>
              <input
                type="email"
                value={editForm.email}
                onChange={(e) =>
                  setEditForm({ ...editForm, email: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Branch</label>
              <select
                value={editForm.primaryBranchId}
                onChange={(e) =>
                  setEditForm({ ...editForm, primaryBranchId: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                {data.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Preferred Language</label>
              <select
                value={editForm.preferredLanguage}
                onChange={(e) =>
                  setEditForm({ ...editForm, preferredLanguage: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                <option value="en">English (en)</option>
                <option value="ar">Arabic (ar)</option>
                <option value="hi">Hindi (hi)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Birthday</label>
              <input
                type="date"
                value={editForm.birthday}
                onChange={(e) =>
                  setEditForm({ ...editForm, birthday: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Anniversary</label>
              <input
                type="date"
                value={editForm.anniversary}
                onChange={(e) =>
                  setEditForm({ ...editForm, anniversary: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Preferred Staff</label>
              <select
                value={editForm.preferredStaffId}
                onChange={(e) =>
                  setEditForm({ ...editForm, preferredStaffId: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                <option value="">None</option>
                {data.staffList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Preferred Service</label>
              <select
                value={editForm.preferredServiceId}
                onChange={(e) =>
                  setEditForm({
                    ...editForm,
                    preferredServiceId: e.target.value,
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                <option value="">None</option>
                {data.servicesList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {data.customFieldsSchema.length > 0 && (
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
              {data.customFieldsSchema.map((cf) => (
                <div key={cf.key}>
                  <label className="block text-xs font-semibold mb-1">
                    {cf.label}
                  </label>
                  <input
                    value={editForm.customFields[cf.key] || ""}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        customFields: {
                          ...editForm.customFields,
                          [cf.key]: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-xl text-xs"
                  />
                </div>
              ))}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold mb-1">Notes</label>
            <textarea
              rows={2}
              value={editForm.preferencesNotes}
              onChange={(e) =>
                setEditForm({ ...editForm, preferencesNotes: e.target.value })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowEdit(false)}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold"
            >
              Save Changes
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
