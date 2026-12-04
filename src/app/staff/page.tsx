"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import {
  PageHeader,
  StatCard,
  StatusBadge,
  StarDisplay,
  ProgressBar,
} from "@/components/ui";
import {
  UserCheck,
  Star,
  AlertTriangle,
  CalendarCheck,
  ChevronDown,
  ChevronUp,
  ExternalLink,
} from "lucide-react";

interface StaffPerfRow {
  id: string;
  name: string;
  email: string;
  title: string;
  role: string;
  branch: { id: string; name: string } | null;
  responseCount: number;
  avgStaffRating: number | null;
  distribution: Record<number, number>;
  openComplaints: number;
  resolvedComplaints: number;
  totalVisits: number;
  recentVisits: Array<{
    id: string;
    visitCode: string;
    visitDate: string;
    status: string;
    customer: { id: string; name: string };
    service: { name: string };
    branch: { name: string };
  }>;
}

export default function StaffPerformancePage() {
  const [performance, setPerformance] = useState<StaffPerfRow[]>([]);
  const [branches, setBranches] = useState<Array<{ id: string; name: string }>>([]);
  const [services, setServices] = useState<Array<{ id: string; name: string }>>([]);
  const [branchId, setBranchId] = useState("");
  const [month, setMonth] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  async function load() {
    const params = new URLSearchParams();
    if (branchId) params.set("branchId", branchId);
    if (month) params.set("month", month);
    if (serviceId) params.set("serviceId", serviceId);
    const res = await fetch(`/api/staff?${params.toString()}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      setPerformance(data.performance || []);
      setBranches(data.branches || []);
      setServices(data.services || []);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchId, month, serviceId]);

  const ratedStaff = performance.filter((s) => s.avgStaffRating !== null);
  const teamAvg =
    ratedStaff.length > 0
      ? Number(
          (
            ratedStaff.reduce((s, m) => s + (m.avgStaffRating || 0), 0) /
            ratedStaff.length
          ).toFixed(2)
        )
      : null;
  const totalResponses = performance.reduce((s, m) => s + m.responseCount, 0);
  const totalOpenComplaints = performance.reduce(
    (s, m) => s + m.openComplaints,
    0
  );

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Staff Performance & Rating Attribution"
          subtitle="Private staff ratings, rating distribution, branch/month/service filters, complaint attribution, and drill-down into underlying visits. Shows 'No data' when unrated."
          badge="Core CRM • Section 13"
        />

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <StatCard
            label="Active Staff Members"
            value={performance.length}
            subtext="Team members in scope"
            icon={UserCheck}
            tone="indigo"
          />
          <StatCard
            label="Team Avg Staff Rating"
            value={teamAvg !== null ? `${teamAvg} / 5.0` : "No data"}
            subtext={<StarDisplay rating={teamAvg} />}
            icon={Star}
            tone="amber"
          />
          <StatCard
            label="Private Responses"
            value={totalResponses}
            subtext="Matching active filters"
            icon={CalendarCheck}
            tone="emerald"
          />
          <StatCard
            label="Open Staff Complaints"
            value={totalOpenComplaints}
            subtext="Linked service recovery tickets"
            icon={AlertTriangle}
            tone="rose"
          />
        </div>

        {/* Filters */}
        <div className="card-elevated p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <select
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-xl bg-white"
          >
            <option value="">All Branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-xl bg-white"
          />
          <select
            value={serviceId}
            onChange={(e) => setServiceId(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-xl bg-white"
          >
            <option value="">All Services</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <button
            onClick={() => {
              setBranchId("");
              setMonth("");
              setServiceId("");
            }}
            className="px-3 py-2 border border-slate-200 rounded-xl font-semibold text-slate-600 hover:bg-slate-50"
          >
            Reset Filters
          </button>
        </div>

        {/* Staff Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {performance.map((member) => {
            const isExpanded = expandedId === member.id;
            return (
              <div key={member.id} className="card-elevated p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 to-sky-600 text-white font-extrabold flex items-center justify-center text-sm shadow-sm">
                      {member.name
                        .split(" ")
                        .map((p) => p[0])
                        .slice(0, 2)
                        .join("")}
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 text-base">
                        {member.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {member.title} • {member.branch?.name || "Multi-branch"}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <StarDisplay rating={member.avgStaffRating} showNoData />
                    <div className="text-[11px] text-slate-400 mt-1">
                      {member.responseCount}{" "}
                      {member.responseCount === 1 ? "response" : "responses"} •{" "}
                      {member.totalVisits} visits
                    </div>
                  </div>
                </div>

                {/* Rating Distribution 5 -> 1 */}
                <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-100 space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Private Rating Distribution
                  </div>
                  {[5, 4, 3, 2, 1].map((stars) => {
                    const count = member.distribution[stars] || 0;
                    return (
                      <div key={stars} className="flex items-center gap-2.5 text-xs">
                        <span className="w-8 font-semibold text-slate-600 tabular-nums">
                          {stars} ★
                        </span>
                        <div className="flex-1">
                          <ProgressBar
                            value={count}
                            max={Math.max(1, member.responseCount)}
                            colorClass={
                              stars >= 4
                                ? "bg-emerald-500"
                                : stars === 3
                                  ? "bg-amber-400"
                                  : "bg-rose-500"
                            }
                            heightClass="h-1.5"
                          />
                        </div>
                        <span className="w-6 text-right font-mono text-slate-500">
                          {count}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Complaints & Drilldown Toggle */}
                <div className="flex items-center justify-between pt-1">
                  <div className="flex gap-2">
                    <StatusBadge
                      label={`${member.openComplaints} Open Complaints`}
                      variant={member.openComplaints > 0 ? "danger" : "success"}
                    />
                    <StatusBadge
                      label={`${member.resolvedComplaints} Resolved`}
                      variant="neutral"
                    />
                  </div>
                  <button
                    onClick={() =>
                      setExpandedId(isExpanded ? null : member.id)
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    {isExpanded ? (
                      <>
                        Hide Visits <ChevronUp className="w-3.5 h-3.5" />
                      </>
                    ) : (
                      <>
                        Open Underlying Visits ({member.recentVisits.length}){" "}
                        <ChevronDown className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>

                {isExpanded && (
                  <div className="border-t border-slate-100 pt-3 space-y-2">
                    {member.recentVisits.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        No visits match current filters.
                      </p>
                    ) : (
                      member.recentVisits.map((v) => (
                        <div
                          key={v.id}
                          className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs"
                        >
                          <div>
                            <Link
                              href={`/visits/${v.id}`}
                              className="font-bold text-indigo-600 hover:underline inline-flex items-center gap-1"
                            >
                              {v.visitCode} <ExternalLink className="w-3 h-3" />
                            </Link>
                            <span className="text-slate-700 font-medium ml-2">
                              {v.service.name}
                            </span>
                            <div className="text-slate-500">
                              Customer:{" "}
                              <Link
                                href={`/customers/${v.customer.id}`}
                                className="hover:underline text-slate-700 font-medium"
                              >
                                {v.customer.name}
                              </Link>{" "}
                              • {v.branch.name} •{" "}
                              {new Date(v.visitDate).toLocaleDateString()}
                            </div>
                          </div>
                          <StatusBadge label={v.status} variant="info" dot={false} />
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
