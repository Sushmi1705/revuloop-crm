"use client";

import React, { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import {
  PageHeader,
  StatusBadge,
  Modal,
  ToastBanner,
} from "@/components/ui";
import {
  Megaphone,
  Users,
  Plus,
  Send,
  ShieldCheck,
  CheckCircle2,
  XCircle,
} from "lucide-react";

const SEGMENTS = [
  { key: "NEW_CUSTOMERS", label: "New Customers", desc: "1 or fewer recorded visits" },
  { key: "RETURNING_CUSTOMERS", label: "Returning Customers", desc: "2+ visits on profile" },
  { key: "HIGH_VALUE", label: "High-Value Customers", desc: "Spend ≥ AED 500" },
  { key: "FREQUENT_VISITORS", label: "Frequent Visitors", desc: "2+ visits recorded" },
  { key: "INACTIVE", label: "Inactive Customers", desc: "60+ days since last visit" },
  { key: "BIRTHDAY", label: "Birthday Audience", desc: "Birthday in current month" },
  { key: "SERVICE_DUE", label: "Service-Due Audience", desc: "Past service due cycle" },
  { key: "MARKETING_CONSENT", label: "Marketing Consent", desc: "Opted into WA & Marketing" },
  { key: "CUSTOM_HISTORY", label: "Purchase History Match", desc: "Spend ≥ AED 200" },
];

interface CampaignRow {
  id: string;
  name: string;
  segmentType: string;
  templateName: string;
  messageBody: string;
  status: string;
  targetCount: number;
  eligibleCount: number;
  skippedOptOutCount: number;
  skippedFrequencyCount: number;
  sentCount: number;
  sentAt: string | null;
  branch: { name: string } | null;
}

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<CampaignRow[]>([]);
  const [templates, setTemplates] = useState<
    Array<{ id: string; name: string; journeyType: string; body: string }>
  >([]);
  const [branches, setBranches] = useState<Array<{ id: string; name: string }>>([]);
  const [segmentCounts, setSegmentCounts] = useState<
    Record<
      string,
      { target: number; eligible: number; skippedOptOut: number; skippedFrequency: number }
    >
  >({});
  const [selectedSegment, setSelectedSegment] = useState("MARKETING_CONSENT");
  const [previewAudience, setPreviewAudience] = useState<
    Array<{
      id: string;
      name: string;
      mobile: string;
      whatsappOptIn: boolean;
      marketingOptIn: boolean;
    }>
  >([]);
  const [showNew, setShowNew] = useState(false);
  const [banner, setBanner] = useState<{ msg: string; tone: "success" | "error" | "info" }>({
    msg: "",
    tone: "success",
  });

  const [form, setForm] = useState({
    name: "",
    segmentType: "MARKETING_CONSENT",
    branchId: "",
    templateName: "",
    messageBody: "",
    sendNow: true,
  });

  async function load(seg = selectedSegment) {
    const res = await fetch(`/api/campaigns?segment=${seg}`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setCampaigns(data.campaigns || []);
      setTemplates(data.templates || []);
      setBranches(data.branches || []);
      setSegmentCounts(data.segmentCounts || {});
      setPreviewAudience(data.previewAudience || []);
      if (!form.templateName && data.templates?.[0]) {
        const offerTpl =
          data.templates.find((t: { journeyType: string }) => t.journeyType === "OFFER") ||
          data.templates[0];
        setForm((f) => ({
          ...f,
          templateName: offerTpl.name,
          messageBody: offerTpl.body,
        }));
      }
    }
  }

  useEffect(() => {
    load(selectedSegment);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSegment]);

  async function launchCampaign(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/campaigns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setBanner({ msg: data.error || "Campaign launch failed", tone: "error" });
      return;
    }
    setShowNew(false);
    setForm({ ...form, name: "" });
    setBanner({
      msg: `Campaign "${data.campaign.name}" processed — ${data.campaign.sentCount} eligible messages dispatched.`,
      tone: "success",
    });
    load(selectedSegment);
  }

  const activeStats = segmentCounts[selectedSegment] || {
    target: 0,
    eligible: 0,
    skippedOptOut: 0,
    skippedFrequency: 0,
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Customer Segmentation & Campaigns"
          subtitle="Target 9 behavioral & profile segments. Automatically enforces opt-in/opt-out consent, approved templates, and frequency limits before every send."
          badge="Phase 2 • Section 16"
          actions={
            <button
              onClick={() => {
                setForm((f) => ({ ...f, segmentType: selectedSegment }));
                setShowNew(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700 shadow-sm"
            >
              <Plus className="w-4 h-4" /> Create Campaign
            </button>
          }
        />

        <ToastBanner
          message={banner.msg}
          tone={banner.tone}
          onDismiss={() => setBanner({ msg: "", tone: "success" })}
        />

        {/* 9 Segment Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {SEGMENTS.map((seg) => {
            const counts = segmentCounts[seg.key];
            const active = selectedSegment === seg.key;
            return (
              <button
                key={seg.key}
                onClick={() => setSelectedSegment(seg.key)}
                className={`text-left p-4 rounded-2xl border transition-all ${
                  active
                    ? "bg-gradient-to-br from-indigo-600 to-violet-600 text-white border-indigo-500 shadow-lg shadow-indigo-950/15"
                    : "bg-white border-slate-200 hover:border-indigo-300"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm">{seg.label}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-indigo-50 text-indigo-700"
                    }`}
                  >
                    {counts ? `${counts.eligible} eligible` : "…"}
                  </span>
                </div>
                <div
                  className={`text-xs mt-1 ${
                    active ? "text-indigo-100" : "text-slate-500"
                  }`}
                >
                  {seg.desc}
                </div>
                {counts && (
                  <div
                    className={`text-[11px] mt-2.5 flex gap-3 ${
                      active ? "text-indigo-100" : "text-slate-400"
                    }`}
                  >
                    <span>Matched: {counts.target}</span>
                    <span>Opt-out skip: {counts.skippedOptOut}</span>
                    <span>Freq skip: {counts.skippedFrequency}</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Live Audience Eligibility Preview */}
        <div className="card-elevated p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-600" />
                Live Segment Compliance Preview:{" "}
                {SEGMENTS.find((s) => s.key === selectedSegment)?.label}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pre-flight verification of WhatsApp & Marketing consent + frequency
                cooldown.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <StatusBadge label={`${activeStats.target} Matched`} variant="neutral" />
              <StatusBadge label={`${activeStats.eligible} Eligible`} variant="success" />
              <StatusBadge
                label={`${activeStats.skippedOptOut} Opt-out Skipped`}
                variant="danger"
              />
              <StatusBadge
                label={`${activeStats.skippedFrequency} Frequency Skipped`}
                variant="warning"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {previewAudience.map((c) => {
              const ok = c.whatsappOptIn && c.marketingOptIn;
              return (
                <div
                  key={c.id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-semibold text-slate-900">{c.name}</div>
                    <div className="text-slate-500">{c.mobile}</div>
                  </div>
                  {ok ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Eligible
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-rose-600 font-semibold">
                      <XCircle className="w-3.5 h-3.5" /> Opt-out
                    </span>
                  )}
                </div>
              );
            })}
            {previewAudience.length === 0 && (
              <div className="col-span-full text-xs text-slate-400 py-4 text-center">
                No customers currently match this segment criteria.
              </div>
            )}
          </div>
        </div>

        {/* Campaign History */}
        <div className="card-elevated overflow-x-auto">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-indigo-600" />
              Campaign History & Delivery Compliance
            </h2>
          </div>
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-[11px] uppercase border-b border-slate-200">
              <tr>
                <th className="p-3.5">Campaign</th>
                <th className="p-3.5">Segment & Template</th>
                <th className="p-3.5">Audience Breakdown</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Sent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {campaigns.map((cp) => (
                <tr key={cp.id}>
                  <td className="p-3.5">
                    <div className="font-bold text-slate-900">{cp.name}</div>
                    <div className="text-slate-500 line-clamp-1 max-w-xs">
                      {cp.messageBody}
                    </div>
                  </td>
                  <td className="p-3.5">
                    <div className="font-semibold text-slate-800">
                      {cp.segmentType.replace(/_/g, " ")}
                    </div>
                    <div className="font-mono text-[11px] text-slate-500">
                      {cp.templateName}
                    </div>
                  </td>
                  <td className="p-3.5 text-slate-600">
                    Target: <strong>{cp.targetCount}</strong> • Eligible:{" "}
                    <strong className="text-emerald-700">{cp.eligibleCount}</strong> •
                    Opt-out skip: {cp.skippedOptOutCount} • Freq skip:{" "}
                    {cp.skippedFrequencyCount}
                  </td>
                  <td className="p-3.5">
                    <StatusBadge
                      label={cp.status}
                      variant={cp.status === "SENT" ? "success" : "neutral"}
                    />
                  </td>
                  <td className="p-3.5 font-bold text-slate-900">
                    {cp.sentCount} sent
                    {cp.sentAt && (
                      <div className="text-[11px] font-normal text-slate-400">
                        {new Date(cp.sentAt).toLocaleDateString()}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Campaign Modal */}
      <Modal
        open={showNew}
        onClose={() => setShowNew(false)}
        title="Launch Segmented WhatsApp Campaign"
        subtitle="Only APPROVED templates are permitted; opt-outs and frequency limits are automatically excluded."
      >
        <form onSubmit={launchCampaign} className="space-y-3.5 text-sm">
          <div>
            <label className="block text-xs font-semibold mb-1">Campaign Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Winter VIP Loyalty Offer"
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Segment</label>
              <select
                value={form.segmentType}
                onChange={(e) => setForm({ ...form, segmentType: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                {SEGMENTS.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Branch Scope</label>
              <select
                value={form.branchId}
                onChange={(e) => setForm({ ...form, branchId: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                <option value="">All Branches</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Approved WhatsApp Template *
            </label>
            <select
              required
              value={form.templateName}
              onChange={(e) => {
                const tpl = templates.find((t) => t.name === e.target.value);
                setForm({
                  ...form,
                  templateName: e.target.value,
                  messageBody: tpl?.body || form.messageBody,
                });
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
            >
              {templates.map((t) => (
                <option key={t.id} value={t.name}>
                  {t.name} ({t.journeyType})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Message Copy</label>
            <textarea
              required
              rows={3}
              value={form.messageBody}
              onChange={(e) => setForm({ ...form, messageBody: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-900 text-xs flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>
              Consent, template approval & frequency checks will run automatically
              before dispatch.
            </span>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNew(false)}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700"
            >
              <Send className="w-3.5 h-3.5" /> Send Campaign Now
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
