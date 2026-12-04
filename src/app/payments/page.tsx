"use client";

import React, { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { PageHeader, StatCard, StatusBadge, ToastBanner } from "@/components/ui";
import { CreditCard, Receipt, Link2, CheckCircle2 } from "lucide-react";

interface PaymentTxn {
  id: string;
  amount: number;
  method: string;
  provider: string;
  providerRef: string;
  status: string;
  paymentLinkUrl: string | null;
  createdAt: string;
  customer: { name: string };
  bill: { billNumber: string; totalAmount: number };
}

interface UnpaidBill {
  id: string;
  billNumber: string;
  totalAmount: number;
  balanceDue: number;
  customer: { name: string };
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentTxn[]>([]);
  const [unpaidBills, setUnpaidBills] = useState<UnpaidBill[]>([]);
  const [banner, setBanner] = useState("");

  async function load() {
    const res = await fetch("/api/extensions", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setPayments(data.payments || []);
      setUnpaidBills(data.unpaidBills || []);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function collectPayment(bill: UnpaidBill, method: "CARD" | "PAYMENT_LINK" | "CASH") {
    const res = await fetch("/api/pos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "RECORD_PAYMENT",
        billId: bill.id,
        amount: bill.balanceDue,
        method,
      }),
    });
    if (res.ok) {
      setBanner(
        `Processed ${method} payment of AED ${bill.balanceDue} for ${bill.billNumber}.`
      );
      load();
    }
  }

  const totalCollected = payments
    .filter((p) => p.status === "SUCCEEDED")
    .reduce((s, p) => s + p.amount, 0);

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Payment Provider & Checkout Links"
          subtitle="Proposed Extension (Phase 3): Process card/cash settlements, generate checkout payment links for unpaid POS bills, and inspect provider transaction logs."
          badge="Phase 3 • Extension"
        />

        <ToastBanner message={banner} onDismiss={() => setBanner("")} />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            label="Processed Volume"
            value={`AED ${totalCollected.toLocaleString()}`}
            subtext={`${payments.length} transactions`}
            icon={CreditCard}
            tone="emerald"
          />
          <StatCard
            label="Open Balances"
            value={unpaidBills.length}
            subtext={`AED ${unpaidBills
              .reduce((s, b) => s + b.balanceDue, 0)
              .toLocaleString()} receivable`}
            icon={Receipt}
            tone="amber"
          />
          <StatCard
            label="Payment Links Issued"
            value={payments.filter((p) => p.method === "PAYMENT_LINK").length}
            subtext="Stripe / Checkout Simulator"
            icon={Link2}
            tone="indigo"
          />
        </div>

        {unpaidBills.length > 0 && (
          <div className="card-elevated p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">
              Unpaid / Partial Bills Ready for Settlement
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {unpaidBills.map((b) => (
                <div
                  key={b.id}
                  className="p-3.5 rounded-xl bg-amber-50/50 border border-amber-200 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-mono font-bold text-slate-900">
                      {b.billNumber} — {b.customer.name}
                    </div>
                    <div className="text-amber-700 font-semibold mt-0.5">
                      Balance Due: AED {b.balanceDue} (of AED {b.totalAmount})
                    </div>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      onClick={() => collectPayment(b, "CARD")}
                      className="px-2.5 py-1.5 bg-emerald-600 text-white rounded-lg font-semibold"
                    >
                      Pay Card
                    </button>
                    <button
                      onClick={() => collectPayment(b, "PAYMENT_LINK")}
                      className="px-2.5 py-1.5 bg-indigo-600 text-white rounded-lg font-semibold"
                    >
                      Send Link
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="card-elevated overflow-x-auto">
          <div className="p-4 border-b border-slate-100 font-bold text-sm text-slate-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Payment Transaction Ledger
          </div>
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 uppercase border-b border-slate-200">
              <tr>
                <th className="p-3.5">Provider Ref</th>
                <th className="p-3.5">Customer & Bill</th>
                <th className="p-3.5">Method & Provider</th>
                <th className="p-3.5">Amount</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="p-3.5 font-mono font-semibold text-slate-800">
                    {p.providerRef}
                    {p.paymentLinkUrl && (
                      <div className="text-[11px] text-indigo-600 truncate max-w-[200px]">
                        {p.paymentLinkUrl}
                      </div>
                    )}
                  </td>
                  <td className="p-3.5">
                    <div className="font-bold text-slate-900">{p.customer.name}</div>
                    <div className="font-mono text-slate-500">
                      {p.bill.billNumber}
                    </div>
                  </td>
                  <td className="p-3.5">
                    <StatusBadge label={p.method} variant="info" dot={false} />
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {p.provider}
                    </div>
                  </td>
                  <td className="p-3.5 font-extrabold text-slate-900 tabular-nums">
                    AED {p.amount.toLocaleString()}
                  </td>
                  <td className="p-3.5">
                    <StatusBadge
                      label={p.status}
                      variant={p.status === "SUCCEEDED" ? "success" : "warning"}
                    />
                  </td>
                  <td className="p-3.5 text-slate-500">
                    {new Date(p.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
