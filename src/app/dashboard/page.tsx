"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import {
  PageHeader,
  StatCard,
  StatusBadge,
  StarDisplay,
  RingGauge,
  ProgressBar,
  AvatarInitials,
} from "@/components/ui";
import {
  Users,
  CalendarCheck,
  Receipt,
  Star,
  AlertTriangle,
  Sparkles,
  Server,
  Building2,
  ArrowRight,
  Clock,
  UserCheck,
  Megaphone,
  ChevronRight,
} from "lucide-react";

interface DashboardPayload {
  role: string;
  business: {
    id: string;
    name: string;
    planName: string;
    subscriptionStatus: string;
    renewalDate: string;
    aiTokensUsed: number;
    aiTokenLimit: number;
    messagesUsed: number;
    messageLimit: number;
    storageUsedMb: number;
    storageLimitMb: number;
  } | null;
  branches: Array<{ id: string; name: string; code: string }>;
  kpis: {
    totalCustomers: number;
    newCustomers: number;
    returningCustomers: number;
    totalVisits: number;
    totalSales: number;
    totalPaid: number;
    totalBalanceDue: number;
    avgStaffRating: number | null;
    avgServiceRating: number | null;
    feedbackCount: number;
    pendingAiDrafts: number;
    openComplaints: number;
    resolvedComplaints: number;
    pendingFollowUps: number;
    overdueFollowUps: number;
    whatsappSent: number;
    whatsappDeliveredOrRead: number;
    whatsappFailed: number;
    campaignsSent: number;
    googleAvgRating: number | null;
    googleReviewCount: number;
  };
  recentVisits: Array<{
    id: string;
    visitCode: string;
    visitDate: string;
    status: string;
    paymentStatus: string;
    customer: { name: string };
    service: { name: string };
    staff: { name: string };
    branch: { name: string };
  }>;
  recentFeedbacks: Array<{
    id: string;
    staffRating: number | null;
    serviceRating: number | null;
    comment: string | null;
    aiSentiment: string | null;
    replyStatus: string;
    customer: { name: string };
    staff: { name: string };
    service: { name: string };
  }>;
  recentComplaints: Array<{
    id: string;
    ticketNumber: string;
    severity: string;
    status: string;
    description: string;
    customer: { name: string };
    assignedTo: { name: string } | null;
    branch: { name: string };
  }>;
  upcomingFollowUps: Array<{
    id: string;
    type: string;
    dueDate: string;
    priority: string;
    status: string;
    notes: string | null;
    customer: { name: string };
    assignedTo: { name: string };
  }>;
  branchComparison: Array<{
    id: string;
    name: string;
    code: string;
    visits: number;
    sales: number;
    avgPrivateRating: number | null;
    googleRating: number;
    googleReviews: number;
    openComplaints: number;
  }>;
  staffPerformance?: Array<{
    id: string;
    name: string;
    title: string;
    visits: number;
    responseCount: number;
    avgRating: number | null;
    openComplaints: number;
  }>;
  campaigns?: Array<{
    id: string;
    name: string;
    status: string;
    sentCount: number;
    eligibleCount: number;
  }>;
  platformAdminData: {
    totalBusinesses: number;
    totalBranches: number;
    totalAiTokens: number;
    totalMessages: number;
    totalStorageMb: number;
    serverHealth: {
      status: string;
      uptime: string;
      apiLatencyMs: number;
      dbStatus: string;
      queueBacklog: number;
    };
    businesses: Array<{
      id: string;
      name: string;
      planName: string;
      subscriptionStatus: string;
      renewalDate: string;
      monthlyPrice: number;
      aiTokensUsed: number;
      messagesUsed: number;
      storageUsedMb: number;
      branches: Array<{ id: string }>;
      users: Array<{ id: string }>;
      invoices: Array<{
        id: string;
        invoiceNumber: string;
        amount: number;
        status: string;
        billingPeriod: string;
      }>;
    }>;
  } | null;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [branchId, setBranchId] = useState("");
  const [loading, setLoading] = useState(true);

  async function fetchDashboard(selectedBranch = "") {
    setLoading(true);
    const qs = selectedBranch ? `?branchId=${selectedBranch}` : "";
    const res = await fetch(`/api/dashboard${qs}`, { cache: "no-store" });
    if (res.ok) {
      setData(await res.json());
    }
    setLoading(false);
  }

  useEffect(() => {
    fetchDashboard(branchId);
  }, [branchId]);

  const roleTitle =
    data?.role === "IGHNA_ADMIN"
      ? "Ighna Platform Admin Command Center"
      : data?.role === "BRANCH_MANAGER"
        ? "Branch Manager Operations Dashboard"
        : data?.role === "STAFF"
          ? "My Staff Activity & Follow-up Queue"
          : "Owner & General Manager Executive Dashboard";

  const maxBranchSales =
    data?.branchComparison.reduce((m, b) => Math.max(m, b.sales), 1) || 1;

  const journeyStages = data
    ? [
        {
          step: "1. Customer",
          metric: `${data.kpis.totalCustomers} profiles`,
          href: "/customers",
          accent: "text-sky-300",
        },
        {
          step: "2. Visit",
          metric: `${data.kpis.totalVisits} visits`,
          href: "/visits",
          accent: "text-indigo-300",
        },
        {
          step: "3. POS",
          metric: `AED ${data.kpis.totalSales.toLocaleString()}`,
          href: "/pos",
          accent: "text-emerald-300",
        },
        {
          step: "4. WhatsApp",
          metric: `${data.kpis.whatsappDeliveredOrRead}/${data.kpis.whatsappSent} sent`,
          href: "/whatsapp",
          accent: "text-teal-300",
        },
        {
          step: "5. Feedback",
          metric: `${data.kpis.feedbackCount} private`,
          href: "/feedback",
          accent: "text-amber-300",
        },
        {
          step: "6. AI Drafts",
          metric: `${data.kpis.pendingAiDrafts} pending`,
          href: "/feedback",
          accent: "text-violet-300",
        },
        {
          step: "7. Complaints",
          metric: `${data.kpis.openComplaints} open`,
          href: "/complaints",
          accent: "text-rose-300",
        },
        {
          step: "8. Follow-ups",
          metric: `${data.kpis.pendingFollowUps} tasks`,
          href: "/follow-ups",
          accent: "text-cyan-300",
        },
      ]
    : [];

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title={roleTitle}
          subtitle="Real-time operational layer connecting Customer Profiles, Visits, POS Bills, WhatsApp Journeys, Private Feedback, AI Drafts, Complaints & Branch Analytics."
          badge={
            data?.business?.planName
              ? `${data.business.planName} Plan • Live Telemetry`
              : "Live Workspace"
          }
          actions={
            data &&
            data.branches.length > 0 &&
            data.role !== "STAFF" && (
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 shadow-sm"
              >
                <option value="">All Authorized Branches</option>
                {data.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </select>
            )
          }
        />

        {/* Signature Live 8-Stage RevuLoop Telemetry Loop */}
        {journeyStages.length > 0 && (
          <div
            className="rounded-2xl p-4 bg-[#090D16] text-white border border-slate-800/90 shadow-xl"
            style={{
              backgroundImage:
                "radial-gradient(circle at 12% 20%, rgba(79,70,229,0.22), transparent 45%), radial-gradient(circle at 88% 80%, rgba(16,185,129,0.14), transparent 45%)",
            }}
          >
            <div className="flex items-center justify-between px-1 mb-3">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-slate-300">
                  RevuLoop Live Journey Pipeline
                </span>
              </div>
              <span className="text-[11px] text-slate-400 hidden sm:inline">
                Click any stage to drill into live records
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
              {journeyStages.map((j) => (
                <Link
                  key={j.step}
                  href={j.href}
                  className="group p-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.11] border border-white/[0.08] hover:border-sky-400/40 transition-all"
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300">
                    <span>{j.step}</span>
                    <ChevronRight className="w-3 h-3 text-slate-400 group-hover:text-sky-300 group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <div
                    className={`text-sm font-extrabold mt-1 tabular-nums truncate ${j.accent}`}
                  >
                    {j.metric}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {loading || !data ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-32 bg-white rounded-2xl border border-slate-200 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <>
            {/* Ighna Platform Admin Section */}
            {data.platformAdminData && (
              <div className="space-y-4 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white rounded-2xl p-6 shadow-xl border border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center">
                      <Server className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold">
                        Ighna Multi-Tenant Health, Usage & Billing
                      </h2>
                      <p className="text-xs text-slate-400">
                        Platform-wide workspaces, AI tokens, message quotas & server
                        diagnostics
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 font-semibold">
                      {data.platformAdminData.serverHealth.status} • Uptime{" "}
                      {data.platformAdminData.serverHealth.uptime}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-white/10 text-slate-200 font-mono">
                      {data.platformAdminData.serverHealth.apiLatencyMs}ms
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  <div className="bg-white/[0.07] border border-white/10 rounded-xl p-3.5">
                    <div className="text-[11px] text-slate-300 uppercase">
                      Workspaces
                    </div>
                    <div className="text-2xl font-extrabold mt-1">
                      {data.platformAdminData.totalBusinesses}
                    </div>
                  </div>
                  <div className="bg-white/[0.07] border border-white/10 rounded-xl p-3.5">
                    <div className="text-[11px] text-slate-300 uppercase">
                      Active Branches
                    </div>
                    <div className="text-2xl font-extrabold mt-1">
                      {data.platformAdminData.totalBranches}
                    </div>
                  </div>
                  <div className="bg-white/[0.07] border border-white/10 rounded-xl p-3.5">
                    <div className="text-[11px] text-slate-300 uppercase">
                      AI Tokens Used
                    </div>
                    <div className="text-2xl font-extrabold mt-1">
                      {data.platformAdminData.totalAiTokens.toLocaleString()}
                    </div>
                  </div>
                  <div className="bg-white/[0.07] border border-white/10 rounded-xl p-3.5">
                    <div className="text-[11px] text-slate-300 uppercase">
                      WA Messages
                    </div>
                    <div className="text-2xl font-extrabold mt-1">
                      {data.platformAdminData.totalMessages.toLocaleString()}
                    </div>
                  </div>
                  <div className="bg-white/[0.07] border border-white/10 rounded-xl p-3.5">
                    <div className="text-[11px] text-slate-300 uppercase">
                      Storage Used
                    </div>
                    <div className="text-2xl font-extrabold mt-1">
                      {data.platformAdminData.totalStorageMb.toFixed(0)} MB
                    </div>
                  </div>
                </div>

                <div className="bg-white/[0.04] rounded-xl overflow-x-auto border border-white/10">
                  <table className="w-full text-xs text-left">
                    <thead className="text-slate-300 border-b border-white/10 uppercase text-[10px]">
                      <tr>
                        <th className="p-3">Business Workspace</th>
                        <th className="p-3">Plan & Status</th>
                        <th className="p-3">Branches / Staff</th>
                        <th className="p-3">AI Tokens / Msgs</th>
                        <th className="p-3">Latest Invoice</th>
                        <th className="p-3">Renewal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {data.platformAdminData.businesses.map((b) => (
                        <tr key={b.id}>
                          <td className="p-3 font-bold">{b.name}</td>
                          <td className="p-3">
                            {b.planName} ({b.subscriptionStatus}) • $
                            {b.monthlyPrice}/mo
                          </td>
                          <td className="p-3">
                            {b.branches.length} branches / {b.users.length} users
                          </td>
                          <td className="p-3 font-mono">
                            {b.aiTokensUsed.toLocaleString()} tok /{" "}
                            {b.messagesUsed.toLocaleString()} msg
                          </td>
                          <td className="p-3">
                            {b.invoices[0]
                              ? `${b.invoices[0].invoiceNumber} (${b.invoices[0].status})`
                              : "—"}
                          </td>
                          <td className="p-3">
                            {new Date(b.renewalDate).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Primary KPI Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                label="Customers & Visits"
                value={
                  <div className="flex items-baseline gap-2">
                    <span>{data.kpis.totalCustomers}</span>
                    <span className="text-xs font-semibold text-slate-400">
                      ({data.kpis.newCustomers} new / {data.kpis.returningCustomers}{" "}
                      ret.)
                    </span>
                  </div>
                }
                subtext={`${data.kpis.totalVisits} recorded visits`}
                icon={Users}
                tone="indigo"
              />
              <StatCard
                label="POS Sales & Balances"
                value={`AED ${data.kpis.totalSales.toLocaleString()}`}
                subtext={
                  <div className="flex justify-between">
                    <span className="text-emerald-600 font-semibold">
                      Paid: AED {data.kpis.totalPaid.toLocaleString()}
                    </span>
                    <span className="text-amber-600 font-semibold">
                      Due: AED {data.kpis.totalBalanceDue.toLocaleString()}
                    </span>
                  </div>
                }
                icon={Receipt}
                tone="emerald"
              />
              <StatCard
                label="Private vs Google Ratings"
                value={
                  <div className="flex items-baseline gap-2 text-lg">
                    <span>
                      {data.kpis.avgStaffRating ?? "—"}★{" "}
                      <span className="text-[11px] font-normal text-slate-400">
                        Staff
                      </span>
                    </span>
                    <span className="text-slate-300">/</span>
                    <span>
                      {data.kpis.avgServiceRating ?? "—"}★{" "}
                      <span className="text-[11px] font-normal text-slate-400">
                        Svc
                      </span>
                    </span>
                    <span className="text-slate-300">|</span>
                    <span className="text-sky-700">
                      {data.kpis.googleAvgRating ?? "—"}★{" "}
                      <span className="text-[11px] font-normal text-slate-400">
                        G ({data.kpis.googleReviewCount})
                      </span>
                    </span>
                  </div>
                }
                subtext={
                  <span className="inline-flex items-center gap-1 text-indigo-600 font-semibold">
                    <Sparkles className="w-3.5 h-3.5" />
                    {data.kpis.pendingAiDrafts} AI drafts awaiting approval
                  </span>
                }
                icon={Star}
                tone="amber"
              />
              <StatCard
                label="Complaints & Follow-ups"
                value={
                  <div className="flex items-baseline gap-2">
                    <span className="text-rose-600">
                      {data.kpis.openComplaints} open
                    </span>
                    <span className="text-xs font-semibold text-slate-400">
                      / {data.kpis.resolvedComplaints} resolved
                    </span>
                  </div>
                }
                subtext={
                  <span className="flex justify-between">
                    <span>{data.kpis.pendingFollowUps} follow-ups</span>
                    <span className="text-rose-600 font-semibold">
                      {data.kpis.overdueFollowUps} overdue
                    </span>
                  </span>
                }
                icon={AlertTriangle}
                tone="rose"
              />
            </div>

            {/* Visual Pulse Strip: Ring Gauges + Collection & Messaging */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="card-elevated p-5 flex items-center justify-around gap-4">
                <RingGauge
                  value={data.kpis.returningCustomers}
                  max={Math.max(1, data.kpis.totalCustomers)}
                  label={`${
                    data.kpis.totalCustomers > 0
                      ? Math.round(
                          (data.kpis.returningCustomers /
                            data.kpis.totalCustomers) *
                            100
                        )
                      : 0
                  }%`}
                  sublabel="Returning Rate"
                  color="#4f46e5"
                />
                <RingGauge
                  value={data.kpis.whatsappDeliveredOrRead}
                  max={Math.max(1, data.kpis.whatsappSent)}
                  label={`${
                    data.kpis.whatsappSent > 0
                      ? Math.round(
                          (data.kpis.whatsappDeliveredOrRead /
                            data.kpis.whatsappSent) *
                            100
                        )
                      : 0
                  }%`}
                  sublabel="WA Delivery"
                  color="#10b981"
                />
                <RingGauge
                  value={data.kpis.resolvedComplaints}
                  max={Math.max(
                    1,
                    data.kpis.openComplaints + data.kpis.resolvedComplaints
                  )}
                  label={`${
                    data.kpis.openComplaints + data.kpis.resolvedComplaints > 0
                      ? Math.round(
                          (data.kpis.resolvedComplaints /
                            (data.kpis.openComplaints +
                              data.kpis.resolvedComplaints)) *
                            100
                        )
                      : 100
                  }%`}
                  sublabel="Recovery Rate"
                  color="#0ea5e9"
                />
              </div>

              <div className="card-elevated p-5 space-y-3.5 lg:col-span-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Megaphone className="w-4 h-4 text-indigo-600" />
                    WhatsApp Delivery, POS Collection & Quota Health
                  </h2>
                  <Link
                    href="/campaigns"
                    className="text-xs text-indigo-600 font-semibold hover:underline"
                  >
                    Open Campaigns →
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-100">
                    <div className="text-slate-400 font-semibold">
                      Outbound WhatsApp
                    </div>
                    <div className="text-lg font-extrabold text-slate-900 mt-0.5 tabular-nums">
                      {data.kpis.whatsappDeliveredOrRead} /{" "}
                      {data.kpis.whatsappSent}
                    </div>
                    <div className="text-rose-600 text-[11px] font-medium mt-0.5">
                      {data.kpis.whatsappFailed} failed deliveries
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-100">
                    <div className="text-slate-400 font-semibold">
                      Campaigns Dispatched
                    </div>
                    <div className="text-lg font-extrabold text-slate-900 mt-0.5 tabular-nums">
                      {data.kpis.campaignsSent}
                    </div>
                    <div className="text-slate-500 text-[11px] mt-0.5">
                      Opt-in & template verified
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-100 space-y-1.5">
                    <div className="text-slate-400 font-semibold">
                      Workspace Quota
                    </div>
                    <div className="text-sm font-extrabold text-slate-900 tabular-nums">
                      {data.business?.messagesUsed ?? 0} /{" "}
                      {(data.business?.messageLimit ?? 10000).toLocaleString()}
                    </div>
                    <ProgressBar
                      value={data.business?.messagesUsed ?? 0}
                      max={data.business?.messageLimit ?? 10000}
                      colorClass="bg-emerald-500"
                      heightClass="h-1.5"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Branch Comparison for Owner/GM */}
            {data.branchComparison.length > 0 && (
              <div className="card-elevated p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-indigo-600" />
                    Authorized Branch Comparison
                  </h2>
                  {data.business && (
                    <span className="text-xs text-slate-500">
                      Plan: <strong>{data.business.planName}</strong> (
                      {data.business.subscriptionStatus}) • Renews{" "}
                      {new Date(data.business.renewalDate).toLocaleDateString()}
                    </span>
                  )}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-500 uppercase border-b border-slate-200">
                      <tr>
                        <th className="p-3">Branch</th>
                        <th className="p-3">Visits</th>
                        <th className="p-3 w-56">POS Sales</th>
                        <th className="p-3">Avg Private Rating</th>
                        <th className="p-3">Google Rating</th>
                        <th className="p-3">Open Complaints</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.branchComparison.map((b) => (
                        <tr key={b.id} className="hover:bg-slate-50/70">
                          <td className="p-3 font-bold text-slate-900">
                            {b.name}{" "}
                            <span className="font-mono text-slate-400 font-normal">
                              ({b.code})
                            </span>
                          </td>
                          <td className="p-3 font-semibold">{b.visits}</td>
                          <td className="p-3 space-y-1">
                            <div className="font-bold text-slate-900 tabular-nums">
                              AED {b.sales.toLocaleString()}
                            </div>
                            <ProgressBar
                              value={b.sales}
                              max={maxBranchSales}
                              colorClass="bg-indigo-600"
                              heightClass="h-1.5"
                            />
                          </td>
                          <td className="p-3">
                            <StarDisplay rating={b.avgPrivateRating} />
                          </td>
                          <td className="p-3">
                            <StarDisplay
                              rating={b.googleReviews > 0 ? b.googleRating : null}
                            />{" "}
                            <span className="text-slate-400">
                              ({b.googleReviews})
                            </span>
                          </td>
                          <td className="p-3">
                            <StatusBadge
                              label={String(b.openComplaints)}
                              variant={b.openComplaints > 0 ? "danger" : "success"}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Staff Performance Snapshot */}
            {data.staffPerformance && data.staffPerformance.length > 0 && (
              <div className="card-elevated p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-indigo-600" />
                    Staff Performance Snapshot
                  </h2>
                  <Link
                    href="/staff"
                    className="text-xs text-indigo-600 font-semibold flex items-center gap-1 hover:underline"
                  >
                    Full Scorecard <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {data.staffPerformance.map((st) => (
                    <div
                      key={st.id}
                      className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/70 space-y-2 text-xs hover:border-indigo-200 transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <AvatarInitials name={st.name} size="sm" tone="sky" />
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 truncate">
                            {st.name}
                          </div>
                          <div className="text-slate-500 truncate">
                            {st.title}
                          </div>
                        </div>
                      </div>
                      <StarDisplay rating={st.avgRating} />
                      <div className="text-[11px] text-slate-500 flex justify-between pt-1 border-t border-slate-200/60">
                        <span>{st.visits} visits</span>
                        <span
                          className={
                            st.openComplaints > 0
                              ? "text-rose-600 font-semibold"
                              : "text-emerald-600 font-medium"
                          }
                        >
                          {st.openComplaints} open cmp
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Two-column activity panels */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="card-elevated p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <CalendarCheck className="w-4 h-4 text-indigo-600" />
                    Recent Visits
                  </h2>
                  <Link
                    href="/visits"
                    className="text-xs text-indigo-600 font-semibold flex items-center gap-1 hover:underline"
                  >
                    View all <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
                <div className="divide-y divide-slate-100">
                  {data.recentVisits.map((v) => (
                    <Link
                      key={v.id}
                      href={`/visits/${v.id}`}
                      className="py-2.5 flex items-center justify-between text-xs hover:bg-slate-50 px-2 rounded-xl transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AvatarInitials
                          name={v.customer.name}
                          size="sm"
                          tone="indigo"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-800 truncate">
                            {v.customer.name} — {v.service.name}
                          </div>
                          <div className="text-slate-500 truncate">
                            <span className="font-mono">{v.visitCode}</span> •{" "}
                            {v.branch.name} • {v.staff.name}
                          </div>
                        </div>
                      </div>
                      <StatusBadge
                        label={v.paymentStatus}
                        variant={
                          v.paymentStatus === "PAID" ? "success" : "warning"
                        }
                      />
                    </Link>
                  ))}
                </div>
              </div>

              <div className="card-elevated p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-600" />
                    Action Queue: Upcoming Follow-ups
                  </h2>
                  <Link
                    href="/follow-ups"
                    className="text-xs text-indigo-600 font-semibold flex items-center gap-1 hover:underline"
                  >
                    Manage tasks <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
                <div className="space-y-2.5">
                  {data.upcomingFollowUps.map((t) => (
                    <div
                      key={t.id}
                      className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/70 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-semibold text-slate-800">
                          {t.customer.name} • {t.type.replace(/_/g, " ")}
                        </div>
                        <div className="text-slate-500 mt-0.5">
                          Owner: {t.assignedTo.name} • Due{" "}
                          {new Date(t.dueDate).toLocaleDateString()}
                        </div>
                      </div>
                      <StatusBadge
                        label={t.priority}
                        variant={
                          t.priority === "URGENT" || t.priority === "HIGH"
                            ? "danger"
                            : "warning"
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
