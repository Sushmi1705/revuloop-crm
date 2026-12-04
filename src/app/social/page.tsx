"use client";

import React, { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import {
  PageHeader,
  StatCard,
  StatusBadge,
  Modal,
  ToastBanner,
} from "@/components/ui";
import {
  Share2,
  Eye,
  Heart,
  MessageSquare,
  RefreshCw,
  Send,
  Lock,
  Sparkles,
} from "lucide-react";

interface BranchSocial {
  id: string;
  name: string;
  code: string;
  fbPageName: string | null;
  fbConnected: boolean;
  igUsername: string | null;
  igConnected: boolean;
  socialLastSyncAt: string | null;
}

interface SocialPostRow {
  id: string;
  platform: string;
  caption: string;
  mediaType: string;
  publishedAt: string;
  viewsCount: number;
  likesCount: number;
  commentsCount: number;
  isPilotPublished: boolean;
  branch: { id: string; name: string };
}

interface SocialCommentRow {
  id: string;
  platform: string;
  authorName: string;
  commentText: string;
  commentDate: string;
  replyText: string | null;
  repliedAt: string | null;
  canReply: boolean;
  branch: { id: string; name: string };
  post: { id: string; caption: string; platform: string };
}

export default function SocialPage() {
  const [branches, setBranches] = useState<BranchSocial[]>([]);
  const [posts, setPosts] = useState<SocialPostRow[]>([]);
  const [comments, setComments] = useState<SocialCommentRow[]>([]);
  const [pilotEnabled, setPilotEnabled] = useState(false);

  const [platform, setPlatform] = useState("ALL");
  const [postId, setPostId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<{ msg: string; tone: "success" | "error" | "info" }>({
    msg: "",
    tone: "success",
  });

  const [showPublishModal, setShowPublishModal] = useState(false);
  const [pubForm, setPubForm] = useState({
    branchId: "",
    platform: "INSTAGRAM",
    caption: "",
  });

  async function load() {
    const params = new URLSearchParams();
    if (platform !== "ALL") params.set("platform", platform);
    if (postId) params.set("postId", postId);
    if (dateFrom) params.set("dateFrom", dateFrom);
    const res = await fetch(`/api/social?${params.toString()}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      setBranches(data.branches || []);
      setPosts(data.posts || []);
      setComments(data.comments || []);
      setPilotEnabled(Boolean(data.socialPublishingPilot));
      if (!pubForm.branchId && data.branches?.[0]) {
        setPubForm((f) => ({ ...f, branchId: data.branches[0].id }));
      }
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [platform, postId, dateFrom]);

  async function toggleAuth(branchId: string, plat: "FACEBOOK" | "INSTAGRAM") {
    await fetch("/api/social", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "TOGGLE_AUTH", branchId, platform: plat }),
    });
    setBanner({ msg: `${plat} authorization updated.`, tone: "info" });
    load();
  }

  async function syncComments(branchId: string) {
    await fetch("/api/social", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "SYNC_COMMENTS", branchId }),
    });
    setBanner({ msg: "Synced latest posts, metrics & comments.", tone: "success" });
    load();
  }

  async function replyComment(commentId: string) {
    const text = replyDrafts[commentId]?.trim();
    if (!text) return;
    const res = await fetch("/api/social", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "REPLY_COMMENT", commentId, replyText: text }),
    });
    const data = await res.json();
    if (!res.ok) {
      setBanner({ msg: data.error || "Permission denied", tone: "error" });
      return;
    }
    setBanner({ msg: "Social comment reply posted.", tone: "success" });
    load();
  }

  async function publishPilotPost(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/social", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "PILOT_PUBLISH_POST", ...pubForm }),
    });
    const data = await res.json();
    if (!res.ok) {
      setBanner({ msg: data.error || "Pilot publishing failed", tone: "error" });
      return;
    }
    setShowPublishModal(false);
    setPubForm({ ...pubForm, caption: "" });
    setBanner({ msg: "Pilot post published & metrics initialized.", tone: "success" });
    load();
  }

  const totalViews = posts.reduce((s, p) => s + p.viewsCount, 0);
  const totalLikes = posts.reduce((s, p) => s + p.likesCount, 0);
  const totalComments = posts.reduce((s, p) => s + p.commentsCount, 0);

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Facebook & Instagram Engagement"
          subtitle="Authorize Facebook Pages & Instagram Professional accounts, sync comments, track views/reactions/comments, and reply where permissions permit."
          badge="Phase 2 • Section 15"
          actions={
            pilotEnabled ? (
              <button
                onClick={() => setShowPublishModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white rounded-xl text-xs font-semibold shadow-sm"
              >
                <Sparkles className="w-3.5 h-3.5" /> Pilot: Publish Post
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-500 text-xs font-semibold">
                <Lock className="w-3.5 h-3.5" /> Publishing Pilot Disabled
              </span>
            )
          }
        />

        <ToastBanner
          message={banner.msg}
          tone={banner.tone}
          onDismiss={() => setBanner({ msg: "", tone: "success" })}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            label="Post Views"
            value={totalViews.toLocaleString()}
            subtext={`Across ${posts.length} synced posts`}
            icon={Eye}
            tone="sky"
          />
          <StatCard
            label="Reactions / Likes"
            value={totalLikes.toLocaleString()}
            subtext="Total Facebook & Instagram engagement"
            icon={Heart}
            tone="rose"
          />
          <StatCard
            label="Synced Comments"
            value={totalComments.toLocaleString()}
            subtext={`${comments.length} matching active filters`}
            icon={MessageSquare}
            tone="indigo"
          />
        </div>

        {/* Connected Accounts Per Branch */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {branches.map((b) => (
            <div key={b.id} className="card-elevated p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-900">
                    {b.name} <span className="text-xs font-mono text-slate-400">({b.code})</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Last Sync:{" "}
                    {b.socialLastSyncAt
                      ? new Date(b.socialLastSyncAt).toLocaleString()
                      : "Never"}
                  </div>
                </div>
                <button
                  onClick={() => syncComments(b.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Sync Comments
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-800">Facebook Page</div>
                    <div className="text-slate-500 truncate">
                      {b.fbPageName || "Not linked"}
                    </div>
                  </div>
                  <button
                    onClick={() => toggleAuth(b.id, "FACEBOOK")}
                    className={`px-2.5 py-1 rounded-lg font-semibold shrink-0 ${
                      b.fbConnected
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {b.fbConnected ? "Authorized" : "Connect"}
                  </button>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-800">Instagram Pro</div>
                    <div className="text-slate-500 truncate">
                      {b.igUsername || "Not linked"}
                    </div>
                  </div>
                  <button
                    onClick={() => toggleAuth(b.id, "INSTAGRAM")}
                    className={`px-2.5 py-1 rounded-lg font-semibold shrink-0 ${
                      b.igConnected
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {b.igConnected ? "Authorized" : "Connect"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="card-elevated p-4 flex flex-wrap items-center gap-3">
          <div className="flex gap-1.5">
            {["ALL", "FACEBOOK", "INSTAGRAM"].map((p) => (
              <button
                key={p}
                onClick={() => setPlatform(p)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                  platform === p
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
          <select
            value={postId}
            onChange={(e) => setPostId(e.target.value)}
            className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs bg-white max-w-xs"
          >
            <option value="">Filter comments by Post (All Posts)</option>
            {posts.map((p) => (
              <option key={p.id} value={p.id}>
                [{p.platform}] {p.caption.slice(0, 48)}...
              </option>
            ))}
          </select>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500 font-medium">From date:</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs"
            />
          </div>
        </div>

        {/* Posts & Comments Split */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Share2 className="w-4 h-4 text-indigo-600" />
              Tracked Posts & Metrics ({posts.length})
            </h2>
            {posts.map((p) => (
              <div
                key={p.id}
                onClick={() => setPostId(postId === p.id ? "" : p.id)}
                className={`card-elevated p-4 cursor-pointer transition-all ${
                  postId === p.id ? "ring-2 ring-indigo-500" : ""
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      label={p.platform}
                      variant={p.platform === "INSTAGRAM" ? "purple" : "sky"}
                    />
                    <span className="text-xs text-slate-500">{p.branch.name}</span>
                    {p.isPilotPublished && (
                      <StatusBadge label="Pilot Post" variant="warning" />
                    )}
                  </div>
                  <span className="text-[11px] text-slate-400">
                    {new Date(p.publishedAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-xs text-slate-800 leading-relaxed">{p.caption}</p>
                <div className="flex items-center gap-4 mt-3 pt-2.5 border-t border-slate-100 text-xs text-slate-600 font-semibold">
                  <span className="flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5 text-sky-500" /> {p.viewsCount} views
                  </span>
                  <span className="flex items-center gap-1">
                    <Heart className="w-3.5 h-3.5 text-rose-500" /> {p.likesCount} likes
                  </span>
                  <span className="flex items-center gap-1">
                    <MessageSquare className="w-3.5 h-3.5 text-indigo-500" />{" "}
                    {p.commentsCount} comments
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-emerald-600" />
              Comments Inbox ({comments.length})
            </h2>
            {comments.map((cm) => (
              <div key={cm.id} className="card-elevated p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{cm.authorName}</span>
                    <StatusBadge
                      label={cm.platform}
                      variant={cm.platform === "INSTAGRAM" ? "purple" : "sky"}
                      dot={false}
                    />
                  </div>
                  <span className="text-[11px] text-slate-400">
                    {new Date(cm.commentDate).toLocaleString()}
                  </span>
                </div>
                <p className="text-slate-800 text-sm">{cm.commentText}</p>
                <div className="text-[11px] text-slate-400 truncate">
                  On post: “{cm.post.caption}”
                </div>
                {cm.replyText ? (
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
                    <strong>Replied:</strong> {cm.replyText}
                  </div>
                ) : cm.canReply ? (
                  <div className="flex gap-2">
                    <input
                      value={replyDrafts[cm.id] || ""}
                      onChange={(e) =>
                        setReplyDrafts({ ...replyDrafts, [cm.id]: e.target.value })
                      }
                      placeholder="Reply to comment..."
                      className="flex-1 px-3 py-1.5 border border-slate-200 rounded-xl"
                    />
                    <button
                      onClick={() => replyComment(cm.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700"
                    >
                      <Send className="w-3 h-3" /> Reply
                    </button>
                  </div>
                ) : (
                  <div className="text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1.5 rounded-lg font-medium">
                    Reply disabled by connected account permissions
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Pilot Publish Modal */}
      <Modal
        open={showPublishModal}
        onClose={() => setShowPublishModal(false)}
        title="Pilot: Publish Social Post"
        subtitle="Phase 3 pilot addition — enabled in Workspace Settings."
      >
        <form onSubmit={publishPilotPost} className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Branch</label>
              <select
                value={pubForm.branchId}
                onChange={(e) => setPubForm({ ...pubForm, branchId: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Platform</label>
              <select
                value={pubForm.platform}
                onChange={(e) => setPubForm({ ...pubForm, platform: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                <option value="INSTAGRAM">Instagram</option>
                <option value="FACEBOOK">Facebook</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Post Caption *</label>
            <textarea
              required
              rows={3}
              value={pubForm.caption}
              onChange={(e) => setPubForm({ ...pubForm, caption: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowPublishModal(false)}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold"
            >
              Publish Pilot Post
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
