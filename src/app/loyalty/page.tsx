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
} from "@/components/ui";
import { Award, Plus, Gift, TrendingUp } from "lucide-react";

interface LoyaltyCustomer {
  id: string;
  customerCode: string;
  name: string;
  mobile: string;
  loyaltyPoints: number;
  loyaltyTier: string;
}

interface LoyaltyTxn {
  id: string;
  points: number;
  type: string;
  description: string;
  createdAt: string;
  customer: { name: string; customerCode: string };
}

export default function LoyaltyPage() {
  const [customers, setCustomers] = useState<LoyaltyCustomer[]>([]);
  const [txns, setTxns] = useState<LoyaltyTxn[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [banner, setBanner] = useState<{ msg: string; tone: "success" | "error" | "info" }>({
    msg: "",
    tone: "success",
  });
  const [form, setForm] = useState({
    customerId: "",
    type: "EARN",
    points: 100,
    description: "Bonus loyalty reward",
  });

  async function load() {
    const res = await fetch("/api/extensions", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setCustomers(data.customers || []);
      setTxns(data.loyaltyTxns || []);
      if (!form.customerId && data.customers?.[0]) {
        setForm((f) => ({ ...f, customerId: data.customers[0].id }));
      }
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleAdjust(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/extensions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "LOYALTY_ADJUST", ...form }),
    });
    const data = await res.json();
    if (!res.ok) {
      setBanner({ msg: data.error || "Could not adjust points", tone: "error" });
      return;
    }
    setShowModal(false);
    setBanner({
      msg: `Points updated! New balance: ${data.newPoints} pts (${data.tier} tier).`,
      tone: "success",
    });
    load();
  }

  const totalPoints = customers.reduce((s, c) => s + c.loyaltyPoints, 0);
  const goldPlus = customers.filter((c) =>
    ["GOLD", "PLATINUM"].includes(c.loyaltyTier)
  ).length;

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Loyalty Points & Tiers"
          subtitle="Proposed Extension (Phase 3): Earn points automatically on paid POS visits, manage tier progression (Bronze → Platinum), and redeem rewards."
          badge="Phase 3 • Extension"
          actions={
            <button
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700"
            >
              <Plus className="w-4 h-4" /> Earn / Redeem Points
            </button>
          }
        />

        <ToastBanner
          message={banner.msg}
          tone={banner.tone}
          onDismiss={() => setBanner({ msg: "", tone: "success" })}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            label="Total Points Outstanding"
            value={totalPoints.toLocaleString()}
            subtext={`Across ${customers.length} enrolled profiles`}
            icon={Award}
            tone="amber"
          />
          <StatCard
            label="Gold & Platinum Members"
            value={goldPlus}
            subtext="500+ points tier"
            icon={TrendingUp}
            tone="indigo"
          />
          <StatCard
            label="Recent Ledger Entries"
            value={txns.length}
            subtext="Earn, Redeem & Adjust events"
            icon={Gift}
            tone="emerald"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card-elevated overflow-x-auto">
            <div className="p-4 border-b border-slate-100 font-bold text-sm text-slate-900">
              Customer Loyalty Leaderboard
            </div>
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 uppercase border-b border-slate-200">
                <tr>
                  <th className="p-3.5">Customer</th>
                  <th className="p-3.5">Tier</th>
                  <th className="p-3.5 text-right">Points Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td className="p-3.5">
                      <Link
                        href={`/customers/${c.id}`}
                        className="font-bold text-indigo-600 hover:underline"
                      >
                        {c.name}
                      </Link>
                      <div className="text-slate-400 font-mono">
                        {c.customerCode}
                      </div>
                    </td>
                    <td className="p-3.5">
                      <StatusBadge
                        label={c.loyaltyTier}
                        variant={
                          c.loyaltyTier === "PLATINUM"
                            ? "purple"
                            : c.loyaltyTier === "GOLD"
                              ? "warning"
                              : c.loyaltyTier === "SILVER"
                                ? "info"
                                : "neutral"
                        }
                      />
                    </td>
                    <td className="p-3.5 text-right font-extrabold text-slate-900 tabular-nums">
                      {c.loyaltyPoints.toLocaleString()} pts
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="card-elevated p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">
              Recent Loyalty Transactions
            </h2>
            <div className="space-y-2.5">
              {txns.map((t) => (
                <div
                  key={t.id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-semibold text-slate-900">
                      {t.customer.name}{" "}
                      <span className="font-mono text-slate-400">
                        ({t.customer.customerCode})
                      </span>
                    </div>
                    <div className="text-slate-500 mt-0.5">{t.description}</div>
                  </div>
                  <div className="text-right">
                    <span
                      className={`font-extrabold tabular-nums ${
                        t.points >= 0 ? "text-emerald-600" : "text-rose-600"
                      }`}
                    >
                      {t.points >= 0 ? `+${t.points}` : t.points} pts
                    </span>
                    <div className="text-[11px] text-slate-400">
                      {new Date(t.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title="Earn / Redeem Loyalty Points"
      >
        <form onSubmit={handleAdjust} className="space-y-3 text-sm">
          <div>
            <label className="block text-xs font-semibold mb-1">Customer</label>
            <select
              value={form.customerId}
              onChange={(e) => setForm({ ...form, customerId: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.loyaltyPoints} pts • {c.loyaltyTier})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Action Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                <option value="EARN">Earn Points (+)</option>
                <option value="REDEEM">Redeem Points (-)</option>
                <option value="ADJUST">Manual Adjust (+)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Points</label>
              <input
                type="number"
                required
                min={1}
                value={form.points}
                onChange={(e) =>
                  setForm({ ...form, points: Number(e.target.value) })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Description</label>
            <input
              required
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold"
            >
              Apply Points
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
