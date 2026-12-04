"use client";

import React, { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import {
  PageHeader,
  StatCard,
  StatusBadge,
  StarDisplay,
  ToastBanner,
} from "@/components/ui";
import {
  Star,
  RefreshCw,
  MapPin,
  ShieldCheck,
  MessageSquareReply,
  Link2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface BranchRow {
  id: string;
  name: string;
  code: string;
  googleLocationId: string | null;
  googleConnected: boolean;
  googleAvgRating: number;
  googleReviewCount: number;
  googleLastSyncAt: string | null;
}

interface ReviewRow {
  id: string;
  reviewerName: string;
  rating: number;
  comment: string;
  reviewDate: string;
  replyText: string | null;
  repliedAt: string | null;
  syncedAt: string;
  branch: { id: string; name: string; code: string };
}

export default function GoogleReviewsPage() {
  const [branches, setBranches] = useState<BranchRow[]>([]);
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [branchId, setBranchId] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 50,
    totalReviews: 0,
    totalPages: 1,
  });
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<{ msg: string; tone: "success" | "error" | "info" }>({
    msg: "",
    tone: "success",
  });
  const [syncingId, setSyncingId] = useState("");

  async function load() {
    const params = new URLSearchParams();
    if (branchId) params.set("branchId", branchId);
    params.set("page", String(page));
    params.set("pageSize", String(pageSize));
    const res = await fetch(`/api/google-reviews?${params.toString()}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      setBranches(data.branches || []);
      setReviews(data.reviews || []);
      setPagination(data.pagination || pagination);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchId, page, pageSize]);

  async function toggleConnect(bId: string) {
    const res = await fetch("/api/google-reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "TOGGLE_CONNECT", branchId: bId }),
    });
    if (res.ok) {
      setBanner({ msg: "Branch Google Business Profile connection updated.", tone: "info" });
      load();
    }
  }

  async function syncNow(bId: string) {
    setSyncingId(bId);
    const res = await fetch("/api/google-reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "SYNC_NOW", branchId: bId }),
    });
    const data = await res.json();
    setSyncingId("");
    if (!res.ok) {
      setBanner({ msg: data.error || "Sync failed", tone: "error" });
      return;
    }
    setBanner({
      msg: `Fetched public Google reviews on demand (+${data.syncedNew} new review).`,
      tone: "success",
    });
    load();
  }

  async function submitReply(reviewId: string) {
    const text = replyDrafts[reviewId]?.trim();
    if (!text) return;
    const res = await fetch("/api/google-reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "REPLY_REVIEW", reviewId, replyText: text }),
    });
    if (res.ok) {
      setBanner({ msg: "Public reply published to Google review.", tone: "success" });
      load();
    }
  }

  const totalCount = branches.reduce((s, b) => s + b.googleReviewCount, 0);
  const weightedAvg =
    totalCount > 0
      ? Number(
          (
            branches.reduce((s, b) => s + b.googleAvgRating * b.googleReviewCount, 0) /
            totalCount
          ).toFixed(2)
        )
      : null;

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Google Reviews & Public Reputation"
          subtitle="Connect authorized branches, monitor Google average rating & review counts, fetch public reviews on demand (up to 50/page) and publish owner replies."
          badge="Phase 2 • Section 14"
          actions={
            <select
              value={branchId}
              onChange={(e) => {
                setBranchId(e.target.value);
                setPage(1);
              }}
              className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
            >
              <option value="">All Branches</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.code})
                </option>
              ))}
            </select>
          }
        />

        {/* Strict Separation Notice */}
        <div className="p-3.5 rounded-2xl bg-sky-50/80 border border-sky-200 text-xs text-sky-900 flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0" />
          <span>
            <strong>Separation Policy:</strong> Public Google Reviews are kept
            strictly separate from Private Feedback. First-time visitor Google
            invites never depend on private feedback scores.
          </span>
        </div>

        <ToastBanner
          message={banner.msg}
          tone={banner.tone}
          onDismiss={() => setBanner({ msg: "", tone: "success" })}
        />

        {/* Overall KPI */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            label="Overall Google Rating"
            value={weightedAvg ? `${weightedAvg} / 5.0` : "No data"}
            subtext={<StarDisplay rating={weightedAvg} />}
            icon={Star}
            tone="amber"
          />
          <StatCard
            label="Total Public Reviews"
            value={totalCount.toLocaleString()}
            subtext="Aggregated across connected branches"
            icon={MapPin}
            tone="indigo"
          />
          <StatCard
            label="Connected Branches"
            value={`${branches.filter((b) => b.googleConnected).length} / ${branches.length}`}
            subtext="Authorized Google Business locations"
            icon={Link2}
            tone="emerald"
          />
        </div>

        {/* Connected Branch Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {branches.map((b) => (
            <div key={b.id} className="card-elevated p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-bold text-slate-900 flex items-center gap-2">
                    {b.name}
                    <span className="text-xs font-mono text-slate-400">({b.code})</span>
                  </div>
                  <div className="text-xs text-slate-500 font-mono mt-0.5">
                    {b.googleLocationId || "Location ID not linked"}
                  </div>
                </div>
                <StatusBadge
                  label={b.googleConnected ? "Connected" : "Disconnected"}
                  variant={b.googleConnected ? "success" : "neutral"}
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                <div>
                  <div className="text-slate-400">Google Rating</div>
                  <div className="mt-0.5">
                    <StarDisplay rating={b.googleReviewCount > 0 ? b.googleAvgRating : null} />
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Review Count</div>
                  <div className="font-bold text-slate-900 text-sm mt-0.5">
                    {b.googleReviewCount}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-slate-400">Last Refresh</div>
                  <div className="font-medium text-slate-700 mt-0.5">
                    {b.googleLastSyncAt
                      ? new Date(b.googleLastSyncAt).toLocaleString()
                      : "Never"}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  onClick={() => toggleConnect(b.id)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {b.googleConnected ? "Disconnect" : "Connect Branch"}
                </button>
                <button
                  disabled={!b.googleConnected || syncingId === b.id}
                  onClick={() => syncNow(b.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${syncingId === b.id ? "animate-spin" : ""}`}
                  />
                  Fetch Public Reviews
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Pagination Controls (up to 50/page per Section 14) */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-semibold text-slate-600">
            Showing {reviews.length} of {pagination.totalReviews} synced reviews
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500">Per page:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg font-semibold"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50 (Max)</option>
            </select>
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-semibold text-slate-700">
              Page {pagination.page} / {pagination.totalPages}
            </span>
            <button
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Reviews List */}
        <div className="space-y-3">
          {reviews.map((r) => (
            <div key={r.id} className="card-elevated p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-bold text-slate-900">{r.reviewerName}</span>
                    <StarDisplay rating={r.rating} />
                    <StatusBadge label={r.branch.name} variant="info" dot={false} />
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    Reviewed {new Date(r.reviewDate).toLocaleDateString()} • Synced{" "}
                    {new Date(r.syncedAt).toLocaleString()}
                  </div>
                </div>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">{r.comment}</p>
              {r.replyText ? (
                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-900">
                  <div className="font-semibold flex items-center gap-1.5">
                    <MessageSquareReply className="w-3.5 h-3.5 text-emerald-600" />
                    Owner Reply{" "}
                    {r.repliedAt ? `• ${new Date(r.repliedAt).toLocaleDateString()}` : ""}
                  </div>
                  <div className="mt-1">{r.replyText}</div>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    value={replyDrafts[r.id] || ""}
                    onChange={(e) =>
                      setReplyDrafts({ ...replyDrafts, [r.id]: e.target.value })
                    }
                    placeholder="Write a public owner reply to this Google review..."
                    className="flex-1 px-3 py-2 border border-slate-200 rounded-xl text-xs"
                  />
                  <button
                    onClick={() => submitReply(r.id)}
                    className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800"
                  >
                    Publish Reply
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
