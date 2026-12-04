"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import {
  PageHeader,
  StatusBadge,
  Modal,
  ToastBanner,
} from "@/components/ui";
import { Plus, CheckCircle2, ExternalLink } from "lucide-react";

interface VisitRow {
  id: string;
  visitCode: string;
  visitDate: string;
  status: string;
  paymentStatus: string;
  posReference: string | null;
  notes: string | null;
  feedbackRequestSent: boolean;
  googleInviteSent: boolean;
  branch: { id: string; name: string };
  customer: {
    id: string;
    name: string;
    customerCode: string;
    whatsappOptIn: boolean;
  };
  staff: { id: string; name: string };
  service: { id: string; name: string; price: number };
  posBill: { id: string; billNumber: string; totalAmount: number; balanceDue: number } | null;
  feedback: { id: string; token: string; status: string; staffRating: number | null; serviceRating: number | null } | null;
}

export default function VisitsPage() {
  const [visits, setVisits] = useState<VisitRow[]>([]);
  const [branches, setBranches] = useState<Array<{ id: string; name: string }>>([]);
  const [customers, setCustomers] = useState<Array<{ id: string; name: string; customerCode: string }>>([]);
  const [staff, setStaff] = useState<Array<{ id: string; name: string }>>([]);
  const [services, setServices] = useState<Array<{ id: string; name: string; price: number }>>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [branchFilter, setBranchFilter] = useState("");
  const [staffFilter, setStaffFilter] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [banner, setBanner] = useState("");

  const [form, setForm] = useState({
    branchId: "",
    customerId: "",
    staffId: "",
    serviceId: "",
    status: "COMPLETED",
    paymentStatus: "PAID",
    paymentMethod: "CARD",
    billAmount: 220,
    paidAmount: 220,
    notes: "",
  });

  async function load() {
    const params = new URLSearchParams();
    if (statusFilter !== "ALL") params.set("status", statusFilter);
    if (branchFilter) params.set("branchId", branchFilter);
    if (staffFilter) params.set("staffId", staffFilter);
    const res = await fetch(`/api/visits?${params.toString()}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      setVisits(data.visits || []);
      setBranches(data.branches || []);
      setCustomers(data.customers || []);
      setStaff(data.staff || []);
      setServices(data.services || []);
      if (!form.branchId && data.branches?.[0]) {
        const svc = data.services?.[0];
        setForm((f) => ({
          ...f,
          branchId: data.branches[0].id,
          customerId: data.customers?.[0]?.id || "",
          staffId: data.staff?.[0]?.id || "",
          serviceId: svc?.id || "",
          billAmount: svc?.price || 220,
          paidAmount: svc?.price || 220,
        }));
      }
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, branchFilter, staffFilter]);

  async function handleCreateVisit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/visits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      const data = await res.json();
      setShowNew(false);
      if (data.workflowResult) {
        setBanner(
          `Visit recorded & completed! Private feedback link /f/${data.workflowResult.feedbackToken} created.${
            data.workflowResult.isFirstTimeVisitor
              ? " First-time visitor detected -> Google Review Invite triggered independently."
              : ""
          }`
        );
      } else {
        setBanner(`Visit ${data.visit.visitCode} recorded (${data.visit.status}).`);
      }
      load();
    }
  }

  async function completeVisit(id: string) {
    const res = await fetch(`/api/visits/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "COMPLETED" }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.workflowResult) {
        setBanner(
          `Visit completed! Feedback link /f/${data.workflowResult.feedbackToken} ready.`
        );
      }
      load();
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Visits & Service History"
          subtitle="Central business event linking Customer, Branch, Staff, Service, POS Bill & Automated Journeys."
          badge="Core CRM • Section 6"
          actions={
            <button
              onClick={() => setShowNew(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700 shadow-sm"
            >
              <Plus className="w-4 h-4" /> Record Visit & POS Bill
            </button>
          }
        />

        <ToastBanner message={banner} onDismiss={() => setBanner("")} />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {["ALL", "COMPLETED", "IN_PROGRESS", "SCHEDULED"].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                  statusFilter === s
                    ? "bg-indigo-600 text-white"
                    : "bg-white border border-slate-200 text-slate-600"
                }`}
              >
                {s.replace("_", " ")}
              </button>
            ))}
          </div>
          <div className="flex gap-2 text-xs">
            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="px-3 py-1.5 border border-slate-200 rounded-xl bg-white"
            >
              <option value="">All Branches</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <select
              value={staffFilter}
              onChange={(e) => setStaffFilter(e.target.value)}
              className="px-3 py-1.5 border border-slate-200 rounded-xl bg-white"
            >
              <option value="">All Staff</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="card-elevated overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-[11px] uppercase border-b border-slate-200">
              <tr>
                <th className="p-3.5">Visit</th>
                <th className="p-3.5">Customer</th>
                <th className="p-3.5">Branch / Staff / Service</th>
                <th className="p-3.5">POS Bill</th>
                <th className="p-3.5">Journeys</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visits.map((v) => (
                <tr key={v.id} className="hover:bg-slate-50/70">
                  <td className="p-3.5 text-xs">
                    <Link
                      href={`/visits/${v.id}`}
                      className="font-mono font-bold text-indigo-600 hover:underline inline-flex items-center gap-1"
                    >
                      {v.visitCode}
                    </Link>
                    <div className="text-slate-500">
                      {new Date(v.visitDate).toLocaleDateString()}
                    </div>
                    <div className="mt-1">
                      <StatusBadge
                        label={v.status}
                        variant={
                          v.status === "COMPLETED" ? "success" : "warning"
                        }
                      />
                    </div>
                  </td>
                  <td className="p-3.5 text-xs">
                    <Link
                      href={`/customers/${v.customer.id}`}
                      className="font-bold text-indigo-600 hover:underline"
                    >
                      {v.customer.name}
                    </Link>
                    <div className="text-slate-400 font-mono">
                      {v.customer.customerCode}
                    </div>
                  </td>
                  <td className="p-3.5 text-xs">
                    <div className="font-semibold text-slate-800">
                      {v.service.name}
                    </div>
                    <div className="text-slate-500">
                      {v.branch.name} • Staff: {v.staff.name}
                    </div>
                  </td>
                  <td className="p-3.5 text-xs">
                    {v.posBill ? (
                      <>
                        <div className="font-semibold font-mono">
                          {v.posBill.billNumber} (AED {v.posBill.totalAmount})
                        </div>
                        <div className="mt-1">
                          <StatusBadge
                            label={v.paymentStatus}
                            variant={
                              v.paymentStatus === "PAID" ? "success" : "warning"
                            }
                          />
                        </div>
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="p-3.5 text-xs space-y-1">
                    <div>
                      Feedback Req:{" "}
                      <span className="font-semibold">
                        {v.feedbackRequestSent ? "Sent" : "No"}
                      </span>
                    </div>
                    <div>
                      Google Invite:{" "}
                      <span className="font-semibold">
                        {v.googleInviteSent ? "Sent (1st Visit)" : "N/A"}
                      </span>
                    </div>
                  </td>
                  <td className="p-3.5 text-right space-x-2">
                    <Link
                      href={`/visits/${v.id}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-200"
                    >
                      Details
                    </Link>
                    {v.status !== "COMPLETED" && (
                      <button
                        onClick={() => completeVisit(v.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-xs font-semibold"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Complete
                      </button>
                    )}
                    {v.feedback && (
                      <Link
                        href={`/f/${v.feedback.token}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-semibold hover:bg-indigo-100"
                      >
                        Feedback Form <ExternalLink className="w-3 h-3" />
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Visit Modal */}
      <Modal
        open={showNew}
        onClose={() => setShowNew(false)}
        title="Record Visit & Linked POS Bill"
        subtitle="Connects Customer, Branch, Staff, Service, POS Bill & triggers consent-checked journeys."
      >
        <form onSubmit={handleCreateVisit} className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Customer</label>
              <select
                value={form.customerId}
                onChange={(e) => setForm({ ...form, customerId: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.customerCode})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Branch</label>
              <select
                value={form.branchId}
                onChange={(e) => setForm({ ...form, branchId: e.target.value })}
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
              <label className="block text-xs font-semibold mb-1">Service</label>
              <select
                value={form.serviceId}
                onChange={(e) => {
                  const svc = services.find((s) => s.id === e.target.value);
                  setForm({
                    ...form,
                    serviceId: e.target.value,
                    billAmount: svc?.price || form.billAmount,
                    paidAmount: svc?.price || form.paidAmount,
                  });
                }}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} (AED {s.price})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Staff Member</label>
              <select
                value={form.staffId}
                onChange={(e) => setForm({ ...form, staffId: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Visit Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                <option value="COMPLETED">Completed (Triggers Journeys)</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="SCHEDULED">Scheduled</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Payment Method</label>
              <select
                value={form.paymentMethod}
                onChange={(e) =>
                  setForm({ ...form, paymentMethod: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                <option value="CARD">Card</option>
                <option value="CASH">Cash</option>
                <option value="PAYMENT_LINK">Payment Link</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Bill Total (AED)</label>
              <input
                type="number"
                value={form.billAmount}
                onChange={(e) =>
                  setForm({ ...form, billAmount: Number(e.target.value) })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Paid Now (AED)</label>
              <input
                type="number"
                value={form.paidAmount}
                onChange={(e) =>
                  setForm({ ...form, paidAmount: Number(e.target.value) })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Visit Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
            />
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
              Save Visit & Trigger Journeys
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
