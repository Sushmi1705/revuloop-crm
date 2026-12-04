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
import { TicketPercent, Plus, Sparkles, CheckCircle2 } from "lucide-react";

interface CouponRow {
  id: string;
  code: string;
  type: string;
  value: number;
  reason: string;
  maxUses: number;
  usedCount: number;
  expiresAt: string | null;
  isActive: boolean;
  customer: { name: string } | null;
}

export default function CouponsPage() {
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [customers, setCustomers] = useState<Array<{ id: string; name: string }>>([]);
  const [showNew, setShowNew] = useState(false);
  const [banner, setBanner] = useState("");
  const [form, setForm] = useState({
    code: "",
    type: "PERCENT",
    value: 20,
    reason: "CAMPAIGN",
    customerId: "",
    maxUses: 100,
    expiresAt: "",
  });

  async function load() {
    const res = await fetch("/api/extensions", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setCoupons(data.coupons || []);
      setCustomers(data.customers || []);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function createCoupon(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/extensions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "CREATE_COUPON", ...form }),
    });
    if (res.ok) {
      setShowNew(false);
      setForm({
        code: "",
        type: "PERCENT",
        value: 20,
        reason: "CAMPAIGN",
        customerId: "",
        maxUses: 100,
        expiresAt: "",
      });
      setBanner("Coupon created and ready to redeem on POS Bills.");
      load();
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Coupons & Goodwill Codes"
          subtitle="Proposed Extension (Phase 3): Create promotional, loyalty, or service-recovery goodwill coupons and apply them directly on POS Bills."
          badge="Phase 3 • Extension"
          actions={
            <button
              onClick={() => setShowNew(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700"
            >
              <Plus className="w-4 h-4" /> Create Coupon
            </button>
          }
        />

        <ToastBanner message={banner} onDismiss={() => setBanner("")} />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            label="Active Coupons"
            value={coupons.filter((c) => c.isActive).length}
            subtext="Available for POS checkout"
            icon={TicketPercent}
            tone="indigo"
          />
          <StatCard
            label="Goodwill Codes Issued"
            value={coupons.filter((c) => c.reason === "GOODWILL").length}
            subtext="Linked to complaint service recovery"
            icon={Sparkles}
            tone="rose"
          />
          <StatCard
            label="Total Redemptions"
            value={coupons.reduce((s, c) => s + c.usedCount, 0)}
            subtext="Applied to POS bills"
            icon={CheckCircle2}
            tone="emerald"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {coupons.map((c) => (
            <div key={c.id} className="card-elevated p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-mono text-lg font-extrabold text-indigo-700">
                    {c.code}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {c.type === "PERCENT" ? `${c.value}% OFF` : `AED ${c.value} OFF`} •{" "}
                    {c.reason}
                  </div>
                </div>
                <StatusBadge
                  label={c.isActive ? "Active" : "Inactive"}
                  variant={c.isActive ? "success" : "neutral"}
                />
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Usage</span>
                  <span className="font-bold text-slate-800">
                    {c.usedCount} / {c.maxUses}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Customer Scope</span>
                  <span className="font-semibold text-slate-800">
                    {c.customer?.name || "All Customers"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Expires</span>
                  <span className="text-slate-700">
                    {c.expiresAt
                      ? new Date(c.expiresAt).toLocaleDateString()
                      : "No expiry"}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <Modal
        open={showNew}
        onClose={() => setShowNew(false)}
        title="Create Coupon Code"
      >
        <form onSubmit={createCoupon} className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Coupon Code *</label>
              <input
                required
                value={form.code}
                onChange={(e) =>
                  setForm({ ...form, code: e.target.value.toUpperCase() })
                }
                placeholder="VIP50"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Reason</label>
              <select
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                <option value="CAMPAIGN">Campaign</option>
                <option value="GOODWILL">Goodwill Recovery</option>
                <option value="LOYALTY">Loyalty Reward</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Discount Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                <option value="PERCENT">Percentage (%)</option>
                <option value="FIXED">Fixed Amount (AED)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Value *</label>
              <input
                type="number"
                required
                value={form.value}
                onChange={(e) =>
                  setForm({ ...form, value: Number(e.target.value) })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Max Uses</label>
              <input
                type="number"
                value={form.maxUses}
                onChange={(e) =>
                  setForm({ ...form, maxUses: Number(e.target.value) })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Expires At</label>
              <input
                type="date"
                value={form.expiresAt}
                onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Restrict to Customer (Optional)
            </label>
            <select
              value={form.customerId}
              onChange={(e) => setForm({ ...form, customerId: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
            >
              <option value="">Any Customer</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowNew(false)}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold"
            >
              Save Coupon
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
