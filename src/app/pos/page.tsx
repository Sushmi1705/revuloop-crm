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
import {
  Receipt,
  CreditCard,
  TicketPercent,
  Plus,
  Wallet,
  Banknote,
  AlertCircle,
} from "lucide-react";

interface PosBillRow {
  id: string;
  billNumber: string;
  subtotal: number;
  discountAmount: number;
  couponCode: string | null;
  totalAmount: number;
  paidAmount: number;
  balanceDue: number;
  paymentStatus: string;
  transactionDate: string;
  posSource: string;
  branch: { id: string; name: string };
  customer: { id: string; name: string; customerCode: string };
  visit: { id: string; visitCode: string } | null;
  items: Array<{
    id: string;
    itemName: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    staff: { name: string } | null;
  }>;
}

export default function PosPage() {
  const [bills, setBills] = useState<PosBillRow[]>([]);
  const [totals, setTotals] = useState({
    totalBilled: 0,
    totalPaid: 0,
    totalBalanceDue: 0,
    unpaidCount: 0,
  });
  const [branches, setBranches] = useState<Array<{ id: string; name: string }>>([]);
  const [customers, setCustomers] = useState<Array<{ id: string; name: string; customerCode: string }>>([]);
  const [services, setServices] = useState<Array<{ id: string; name: string; price: number }>>([]);
  const [staff, setStaff] = useState<Array<{ id: string; name: string }>>([]);

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [branchFilter, setBranchFilter] = useState("");
  const [couponInputs, setCouponInputs] = useState<Record<string, string>>({});
  const [payAmounts, setPayAmounts] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<{ msg: string; tone: "success" | "error" | "info" }>({
    msg: "",
    tone: "success",
  });

  const [showSyncModal, setShowSyncModal] = useState(false);
  const [syncForm, setSyncForm] = useState({
    branchId: "",
    customerId: "",
    paidAmount: 0,
    items: [{ serviceId: "", staffId: "", itemName: "", quantity: 1, unitPrice: 150 }],
  });

  async function load() {
    const params = new URLSearchParams();
    if (statusFilter !== "ALL") params.set("status", statusFilter);
    if (branchFilter) params.set("branchId", branchFilter);
    const res = await fetch(`/api/pos?${params.toString()}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      setBills(data.bills || []);
      setTotals(data.totals || totals);
      setBranches(data.branches || []);
      setCustomers(data.customers || []);
      setServices(data.services || []);
      setStaff(data.staff || []);
      if (!syncForm.branchId && data.branches?.[0]) {
        const svc = data.services?.[0];
        setSyncForm({
          branchId: data.branches[0].id,
          customerId: data.customers?.[0]?.id || "",
          paidAmount: svc?.price || 150,
          items: [
            {
              serviceId: svc?.id || "",
              staffId: data.staff?.[0]?.id || "",
              itemName: svc?.name || "Salon Service",
              quantity: 1,
              unitPrice: svc?.price || 150,
            },
          ],
        });
      }
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, branchFilter]);

  async function settleBalance(bill: PosBillRow, method: string) {
    const customAmt = payAmounts[bill.id]
      ? Number(payAmounts[bill.id])
      : bill.balanceDue;
    const res = await fetch("/api/pos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "RECORD_PAYMENT",
        billId: bill.id,
        amount: customAmt,
        method,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setBanner({ msg: data.error || "Payment failed", tone: "error" });
      return;
    }
    setBanner({
      msg: `Recorded AED ${Math.min(customAmt, bill.balanceDue)} payment (${method}) for ${bill.billNumber}.`,
      tone: "success",
    });
    load();
  }

  async function applyCoupon(billId: string) {
    const code = couponInputs[billId];
    if (!code) return;
    const res = await fetch("/api/pos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "APPLY_COUPON",
        billId,
        couponCode: code,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setBanner({ msg: data.error || "Coupon failed", tone: "error" });
    } else {
      setBanner({
        msg: `Applied coupon ${code.toUpperCase()}!`,
        tone: "success",
      });
      load();
    }
  }

  async function handleSyncBill(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/pos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "SYNC_POS_BILL", ...syncForm }),
    });
    const data = await res.json();
    if (!res.ok) {
      setBanner({ msg: data.error || "Failed to sync bill", tone: "error" });
      return;
    }
    setShowSyncModal(false);
    setBanner({
      msg: `Synced POS bill ${data.bill.billNumber} with staff line attribution.`,
      tone: "success",
    });
    load();
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="POS Bills, Payments & Balances"
          subtitle="Consumes POS bills carrying staff attribution per bill line, quantities, balances due, coupon discounts, and payment settlements."
          badge="Core CRM • Section 7"
          actions={
            <button
              onClick={() => setShowSyncModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700 shadow-sm"
            >
              <Plus className="w-4 h-4" /> Sync / Create POS Bill
            </button>
          }
        />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Total Billed"
            value={`AED ${totals.totalBilled.toLocaleString()}`}
            subtext={`${bills.length} matching bills`}
            icon={Receipt}
            tone="indigo"
          />
          <StatCard
            label="Total Collected"
            value={`AED ${totals.totalPaid.toLocaleString()}`}
            subtext="Settled across card/cash/links"
            icon={Banknote}
            tone="emerald"
          />
          <StatCard
            label="Outstanding Balance"
            value={`AED ${totals.totalBalanceDue.toLocaleString()}`}
            subtext="Remaining receivable"
            icon={Wallet}
            tone="amber"
          />
          <StatCard
            label="Unpaid / Partial Bills"
            value={totals.unpaidCount}
            subtext="Ready for collection"
            icon={AlertCircle}
            tone="rose"
          />
        </div>

        <ToastBanner
          message={banner.msg}
          tone={banner.tone}
          onDismiss={() => setBanner({ msg: "", tone: "success" })}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            {["ALL", "PAID", "PARTIAL", "UNPAID"].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                  statusFilter === s
                    ? "bg-indigo-600 text-white"
                    : "bg-white border border-slate-200 text-slate-600"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs bg-white"
          >
            <option value="">All Branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        <div className="card-elevated overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-[11px] uppercase border-b border-slate-200">
              <tr>
                <th className="p-3.5">Bill # / Date</th>
                <th className="p-3.5">Customer & Visit</th>
                <th className="p-3.5">Line Items (Staff Attribution)</th>
                <th className="p-3.5">Total / Paid / Due</th>
                <th className="p-3.5">Coupon & Payment Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bills.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/70">
                  <td className="p-3.5 text-xs">
                    <div className="font-mono font-bold text-slate-900 flex items-center gap-1.5">
                      <Receipt className="w-3.5 h-3.5 text-indigo-600" />
                      {b.billNumber}
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      {new Date(b.transactionDate).toLocaleDateString()} •{" "}
                      {b.branch.name}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400">
                      {b.posSource}
                    </div>
                  </td>
                  <td className="p-3.5 text-xs">
                    <Link
                      href={`/customers/${b.customer.id}`}
                      className="font-bold text-indigo-600 hover:underline"
                    >
                      {b.customer.name}
                    </Link>
                    <div className="text-slate-500 mt-0.5">
                      {b.visit ? (
                        <Link
                          href={`/visits/${b.visit.id}`}
                          className="font-mono text-indigo-600 hover:underline"
                        >
                          {b.visit.visitCode}
                        </Link>
                      ) : (
                        "Standalone POS"
                      )}
                    </div>
                  </td>
                  <td className="p-3.5 text-xs space-y-1">
                    {b.items.map((it) => (
                      <div key={it.id}>
                        <span className="font-semibold text-slate-800">
                          {it.quantity}× {it.itemName}
                        </span>{" "}
                        <span className="tabular-nums">(AED {it.lineTotal})</span>
                        {it.staff && (
                          <span className="text-slate-500">
                            {" "}
                            • Staff: {it.staff.name}
                          </span>
                        )}
                      </div>
                    ))}
                  </td>
                  <td className="p-3.5 text-xs">
                    <div className="font-extrabold tabular-nums">
                      Total: AED {b.totalAmount}
                    </div>
                    <div className="text-emerald-600 font-semibold tabular-nums">
                      Paid: AED {b.paidAmount}
                    </div>
                    <div
                      className={
                        b.balanceDue > 0
                          ? "text-amber-600 font-bold tabular-nums"
                          : "text-slate-400"
                      }
                    >
                      Due: AED {b.balanceDue}
                    </div>
                    {b.couponCode && (
                      <div className="text-[11px] text-indigo-600 font-mono">
                        Coupon: {b.couponCode} (-AED {b.discountAmount})
                      </div>
                    )}
                  </td>
                  <td className="p-3.5 text-xs space-y-2">
                    {b.balanceDue > 0 ? (
                      <>
                        <div className="flex flex-wrap gap-1.5 items-center">
                          <input
                            type="number"
                            min={1}
                            max={b.balanceDue}
                            placeholder={String(b.balanceDue)}
                            value={payAmounts[b.id] || ""}
                            onChange={(e) =>
                              setPayAmounts({
                                ...payAmounts,
                                [b.id]: e.target.value,
                              })
                            }
                            className="px-2 py-1 border border-slate-200 rounded-lg text-xs w-20"
                          />
                          <button
                            onClick={() => settleBalance(b, "CARD")}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-600 text-white rounded-lg font-semibold hover:bg-emerald-700"
                          >
                            <CreditCard className="w-3 h-3" /> Card
                          </button>
                          <button
                            onClick={() => settleBalance(b, "CASH")}
                            className="px-2.5 py-1 bg-slate-800 text-white rounded-lg font-semibold hover:bg-slate-700"
                          >
                            Cash
                          </button>
                          <button
                            onClick={() => settleBalance(b, "PAYMENT_LINK")}
                            className="px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-lg font-semibold hover:bg-indigo-100"
                          >
                            Pay Link
                          </button>
                        </div>
                        <div className="flex gap-1">
                          <input
                            placeholder="Coupon (e.g. VIP50)"
                            value={couponInputs[b.id] || ""}
                            onChange={(e) =>
                              setCouponInputs({
                                ...couponInputs,
                                [b.id]: e.target.value,
                              })
                            }
                            className="px-2 py-1 border border-slate-200 rounded-lg text-xs w-36"
                          />
                          <button
                            onClick={() => applyCoupon(b.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg font-semibold hover:bg-slate-200"
                          >
                            <TicketPercent className="w-3 h-3" /> Apply
                          </button>
                        </div>
                      </>
                    ) : (
                      <StatusBadge label="SETTLED" variant="success" />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sync External POS Bill Modal */}
      <Modal
        open={showSyncModal}
        onClose={() => setShowSyncModal(false)}
        title="Sync / Create Multi-Line POS Bill"
        subtitle="Carries staff attribution on each POS bill line item (Section 7)."
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSyncBill} className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Branch</label>
              <select
                value={syncForm.branchId}
                onChange={(e) =>
                  setSyncForm({ ...syncForm, branchId: e.target.value })
                }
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
              <label className="block text-xs font-semibold mb-1">Customer</label>
              <select
                value={syncForm.customerId}
                onChange={(e) =>
                  setSyncForm({ ...syncForm, customerId: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.customerCode})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">
                Bill Line Items
              </span>
              <button
                type="button"
                onClick={() =>
                  setSyncForm({
                    ...syncForm,
                    items: [
                      ...syncForm.items,
                      {
                        serviceId: services[0]?.id || "",
                        staffId: staff[0]?.id || "",
                        itemName: services[0]?.name || "Service",
                        quantity: 1,
                        unitPrice: services[0]?.price || 150,
                      },
                    ],
                  })
                }
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                + Add Line Item
              </button>
            </div>
            {syncForm.items.map((item, idx) => (
              <div
                key={idx}
                className="grid grid-cols-4 gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs"
              >
                <select
                  value={item.serviceId}
                  onChange={(e) => {
                    const svc = services.find((s) => s.id === e.target.value);
                    const next = [...syncForm.items];
                    next[idx] = {
                      ...next[idx],
                      serviceId: e.target.value,
                      itemName: svc?.name || next[idx].itemName,
                      unitPrice: svc?.price || next[idx].unitPrice,
                    };
                    setSyncForm({ ...syncForm, items: next });
                  }}
                  className="col-span-2 px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                >
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} (AED {s.price})
                    </option>
                  ))}
                </select>
                <select
                  value={item.staffId}
                  onChange={(e) => {
                    const next = [...syncForm.items];
                    next[idx] = { ...next[idx], staffId: e.target.value };
                    setSyncForm({ ...syncForm, items: next });
                  }}
                  className="px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                >
                  {staff.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  value={item.quantity}
                  onChange={(e) => {
                    const next = [...syncForm.items];
                    next[idx] = {
                      ...next[idx],
                      quantity: Number(e.target.value),
                    };
                    setSyncForm({ ...syncForm, items: next });
                  }}
                  className="px-2 py-1.5 border border-slate-200 rounded-lg"
                />
              </div>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              Paid Amount (AED) — Leave lower than total for Partial/Unpaid
            </label>
            <input
              type="number"
              value={syncForm.paidAmount}
              onChange={(e) =>
                setSyncForm({ ...syncForm, paidAmount: Number(e.target.value) })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowSyncModal(false)}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold"
            >
              Sync POS Bill
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
