"use client";

import React, { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { PageHeader, StatCard, ProgressBar, RingGauge } from "@/components/ui";
import {
  BarChart3,
  Users,
  Receipt,
  MessageSquareHeart,
  AlertTriangle,
  MessageCircle,
  Download,
} from "lucide-react";

interface ReportsPayload {
  customerReport: {
    total: number;
    newCount: number;
    returningCount: number;
    whatsappOptInCount: number;
    marketingOptInCount: number;
  };
  salesReport: {
    billCount: number;
    totalBilled: number;
    totalPaid: number;
    totalBalanceDue: number;
    serviceBreakdown: Array<{ name: string; visits: number; revenue: number }>;
  };
  feedbackReport: {
    totalSubmitted: number;
    positive: number;
    neutral: number;
    negativeOrComplaint: number;
    approvedRepliesSent: number;
  };
  complaintReport: {
    total: number;
    open: number;
    resolved: number;
    byAction: Record<string, number>;
  };
  messagingReport: {
    totalSent: number;
    deliveredOrRead: number;
    failed: number;
    billableUnits: number;
  };
  staffCount: number;
}

export default function ReportsPage() {
  const [report, setReport] = useState<ReportsPayload | null>(null);
  const [branches, setBranches] = useState<Array<{ id: string; name: string }>>([]);
  const [branchId, setBranchId] = useState("");
  const [activeTab, setActiveTab] = useState<
    "ALL" | "CUSTOMER" | "SALES" | "FEEDBACK" | "COMPLAINTS"
  >("ALL");

  async function load() {
    const qs = branchId ? `?branchId=${branchId}` : "";
    const [rRes, dRes] = await Promise.all([
      fetch(`/api/reports${qs}`, { cache: "no-store" }),
      fetch("/api/dashboard", { cache: "no-store" }),
    ]);
    if (rRes.ok) setReport(await rRes.json());
    if (dRes.ok) {
      const d = await dRes.json();
      setBranches(d.branches || []);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchId]);

  function exportCsv() {
    if (!report) return;
    const rows = [
      ["Section", "Metric", "Value"],
      ["Customers", "Total", String(report.customerReport.total)],
      ["Customers", "New", String(report.customerReport.newCount)],
      ["Customers", "Returning", String(report.customerReport.returningCount)],
      ["Customers", "WhatsApp Opt-In", String(report.customerReport.whatsappOptInCount)],
      ["Customers", "Marketing Opt-In", String(report.customerReport.marketingOptInCount)],
      ["Sales", "Bills", String(report.salesReport.billCount)],
      ["Sales", "Total Billed (AED)", String(report.salesReport.totalBilled)],
      ["Sales", "Total Paid (AED)", String(report.salesReport.totalPaid)],
      ["Sales", "Balance Due (AED)", String(report.salesReport.totalBalanceDue)],
      ["Feedback", "Total Submitted", String(report.feedbackReport.totalSubmitted)],
      ["Feedback", "Positive", String(report.feedbackReport.positive)],
      ["Feedback", "Negative/Complaint", String(report.feedbackReport.negativeOrComplaint)],
      ["Complaints", "Total", String(report.complaintReport.total)],
      ["Complaints", "Open", String(report.complaintReport.open)],
      ["Complaints", "Resolved", String(report.complaintReport.resolved)],
      ["Messaging", "Total Sent", String(report.messagingReport.totalSent)],
      ["Messaging", "Delivered/Read", String(report.messagingReport.deliveredOrRead)],
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "revuloop-crm-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const maxServiceRev =
    report?.salesReport.serviceBreakdown.reduce(
      (m, s) => Math.max(m, s.revenue),
      1
    ) || 1;

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="CRM Analytics & Reports"
          subtitle="Unified Customer, Sales, Feedback, Staff & Complaint reporting with CSV export."
          badge="Section 17 & 19"
          actions={
            <div className="flex items-center gap-2">
              {branches.length > 0 && (
                <select
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold"
                >
                  <option value="">All Authorized Branches</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              )}
              <button
                onClick={exportCsv}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            </div>
          }
        />

        <div className="flex flex-wrap gap-2">
          {(
            [
              ["ALL", "Executive Summary"],
              ["CUSTOMER", "Customer Report"],
              ["SALES", "Sales & Services"],
              ["FEEDBACK", "Feedback & AI"],
              ["COMPLAINTS", "Complaints & Messaging"],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              onClick={() => setActiveTab(k)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${
                activeTab === k
                  ? "bg-indigo-600 text-white"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        {!report ? (
          <div className="p-12 text-center text-sm text-slate-400">
            Loading reports...
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <StatCard
                label="Customers"
                value={report.customerReport.total}
                subtext={`${report.customerReport.returningCount} returning`}
                icon={Users}
                tone="indigo"
              />
              <StatCard
                label="Total Billed"
                value={`AED ${report.salesReport.totalBilled.toLocaleString()}`}
                subtext={`${report.salesReport.billCount} POS bills`}
                icon={Receipt}
                tone="emerald"
              />
              <StatCard
                label="Feedback Submitted"
                value={report.feedbackReport.totalSubmitted}
                subtext={`${report.feedbackReport.positive} positive`}
                icon={MessageSquareHeart}
                tone="amber"
              />
              <StatCard
                label="Complaints"
                value={`${report.complaintReport.resolved} / ${report.complaintReport.total}`}
                subtext={`${report.complaintReport.open} open`}
                icon={AlertTriangle}
                tone="rose"
              />
              <StatCard
                label="WhatsApp Sent"
                value={report.messagingReport.totalSent}
                subtext={`${report.messagingReport.billableUnits} billable units`}
                icon={MessageCircle}
                tone="sky"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {(activeTab === "ALL" || activeTab === "CUSTOMER") && (
                <div className="card-elevated p-5 space-y-4">
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Users className="w-4 h-4 text-indigo-600" />
                    Customer Acquisition & Consent Health
                  </h2>
                  <div className="grid grid-cols-3 gap-4 py-2">
                    <RingGauge
                      value={report.customerReport.returningCount}
                      max={Math.max(1, report.customerReport.total)}
                      label={`${
                        report.customerReport.total > 0
                          ? Math.round(
                              (report.customerReport.returningCount /
                                report.customerReport.total) *
                                100
                            )
                          : 0
                      }%`}
                      sublabel="Returning Rate"
                      color="#4f46e5"
                    />
                    <RingGauge
                      value={report.customerReport.whatsappOptInCount}
                      max={Math.max(1, report.customerReport.total)}
                      label={`${
                        report.customerReport.total > 0
                          ? Math.round(
                              (report.customerReport.whatsappOptInCount /
                                report.customerReport.total) *
                                100
                            )
                          : 0
                      }%`}
                      sublabel="WA Opt-In"
                      color="#10b981"
                    />
                    <RingGauge
                      value={report.customerReport.marketingOptInCount}
                      max={Math.max(1, report.customerReport.total)}
                      label={`${
                        report.customerReport.total > 0
                          ? Math.round(
                              (report.customerReport.marketingOptInCount /
                                report.customerReport.total) *
                                100
                            )
                          : 0
                      }%`}
                      sublabel="Marketing Opt-In"
                      color="#0ea5e9"
                    />
                  </div>
                </div>
              )}

              {(activeTab === "ALL" || activeTab === "SALES") && (
                <div className="card-elevated p-5 space-y-3">
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-emerald-600" />
                    Revenue by Service
                  </h2>
                  <div className="space-y-3">
                    {report.salesReport.serviceBreakdown.map((srv) => (
                      <div key={srv.name} className="space-y-1 text-xs">
                        <div className="flex justify-between font-semibold">
                          <span className="text-slate-800">{srv.name}</span>
                          <span className="text-slate-600 tabular-nums">
                            {srv.visits} visits • AED {srv.revenue.toLocaleString()}
                          </span>
                        </div>
                        <ProgressBar
                          value={srv.revenue}
                          max={maxServiceRev}
                          colorClass="bg-emerald-500"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(activeTab === "ALL" || activeTab === "FEEDBACK") && (
                <div className="card-elevated p-5 space-y-3">
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <MessageSquareHeart className="w-4 h-4 text-amber-500" />
                    Private Feedback Sentiment & AI Replies
                  </h2>
                  <div className="space-y-2.5 text-xs">
                    <div className="flex justify-between">
                      <span>Positive</span>
                      <span className="font-bold text-emerald-700">
                        {report.feedbackReport.positive}
                      </span>
                    </div>
                    <ProgressBar
                      value={report.feedbackReport.positive}
                      max={Math.max(1, report.feedbackReport.totalSubmitted)}
                      colorClass="bg-emerald-500"
                    />
                    <div className="flex justify-between">
                      <span>Neutral</span>
                      <span className="font-bold text-amber-700">
                        {report.feedbackReport.neutral}
                      </span>
                    </div>
                    <ProgressBar
                      value={report.feedbackReport.neutral}
                      max={Math.max(1, report.feedbackReport.totalSubmitted)}
                      colorClass="bg-amber-400"
                    />
                    <div className="flex justify-between">
                      <span>Negative / Complaint</span>
                      <span className="font-bold text-rose-700">
                        {report.feedbackReport.negativeOrComplaint}
                      </span>
                    </div>
                    <ProgressBar
                      value={report.feedbackReport.negativeOrComplaint}
                      max={Math.max(1, report.feedbackReport.totalSubmitted)}
                      colorClass="bg-rose-500"
                    />
                    <div className="pt-2 border-t border-slate-100 text-slate-500">
                      Staff-Approved AI Replies Sent:{" "}
                      <strong className="text-slate-900">
                        {report.feedbackReport.approvedRepliesSent}
                      </strong>
                    </div>
                  </div>
                </div>
              )}

              {(activeTab === "ALL" || activeTab === "COMPLAINTS") && (
                <div className="card-elevated p-5 space-y-3">
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                    Complaint Resolution Actions & Staff Headcount ({report.staffCount})
                  </h2>
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    {Object.entries(report.complaintReport.byAction).map(
                      ([action, count]) => (
                        <div
                          key={action}
                          className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex justify-between items-center"
                        >
                          <span className="font-semibold text-slate-700">
                            {action.replace(/_/g, " ")}
                          </span>
                          <span className="font-extrabold text-slate-900 text-sm">
                            {count}
                          </span>
                        </div>
                      )
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
