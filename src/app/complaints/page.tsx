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
import { AlertTriangle, Plus, CheckCircle2, Clock, ShieldAlert } from "lucide-react";

interface ComplaintRow {
  id: string;
  ticketNumber: string;
  description: string;
  severity: string;
  dueDate: string;
  status: string;
  computedStatus: string;
  resolutionAction: string | null;
  goodwillCouponCode: string | null;
  closingNotes: string | null;
  resolvedAt: string | null;
  branch: { id: string; name: string };
  customer: { id: string; name: string; mobile: string };
  visit: { id: string; visitCode: string } | null;
  service: { name: string } | null;
  staff: { name: string } | null;
  assignedTo: { id: string; name: string } | null;
}

const RESOLUTION_ACTIONS = [
  { value: "CALL", label: "Phone Call" },
  { value: "EMAIL", label: "Email" },
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "REDO_SERVICE", label: "Redo Service" },
  { value: "REFUND", label: "Refund" },
  { value: "GOODWILL_CODE", label: "Goodwill Code (Auto-creates Coupon)" },
  { value: "OTHER", label: "Other Documented Action" },
];

export default function ComplaintsPage() {
  const [complaints, setComplaints] = useState<ComplaintRow[]>([]);
  const [owners, setOwners] = useState<Array<{ id: string; name: string }>>([]);
  const [branches, setBranches] = useState<Array<{ id: string; name: string }>>([]);
  const [customers, setCustomers] = useState<Array<{ id: string; name: string }>>([]);
  const [services, setServices] = useState<Array<{ id: string; name: string }>>([]);
  const [staff, setStaff] = useState<Array<{ id: string; name: string }>>([]);
  const [visits, setVisits] = useState<
    Array<{ id: string; visitCode: string; customerId: string; serviceId: string; staffId: string }>
  >([]);

  const [statusTab, setStatusTab] = useState("ALL");
  const [branchFilter, setBranchFilter] = useState("");
  const [resolving, setResolving] = useState<ComplaintRow | null>(null);
  const [resolutionForm, setResolutionForm] = useState({
    resolutionAction: "CALL",
    closingNotes: "",
  });
  const [showNew, setShowNew] = useState(false);
  const [banner, setBanner] = useState("");
  const [newForm, setNewForm] = useState({
    branchId: "",
    customerId: "",
    visitId: "",
    serviceId: "",
    staffId: "",
    severity: "MEDIUM",
    assignedToId: "",
    description: "",
  });

  async function load() {
    const params = new URLSearchParams();
    params.set("status", statusTab);
    if (branchFilter) params.set("branchId", branchFilter);
    const res = await fetch(`/api/complaints?${params.toString()}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      setComplaints(data.complaints || []);
      setOwners(data.owners || []);
      setBranches(data.branches || []);
      setCustomers(data.customers || []);
      setServices(data.services || []);
      setStaff(data.staff || []);
      setVisits(data.visits || []);
      if (!newForm.branchId && data.branches?.[0]) {
        setNewForm((f) => ({
          ...f,
          branchId: data.branches[0].id,
          customerId: data.customers?.[0]?.id || "",
          assignedToId: data.owners?.[0]?.id || "",
        }));
      }
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusTab, branchFilter]);

  async function updateTicket(id: string, patch: Record<string, unknown>) {
    await fetch("/api/complaints", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    setBanner("Complaint ticket updated.");
    load();
  }

  async function handleResolve(e: React.FormEvent) {
    e.preventDefault();
    if (!resolving) return;
    await updateTicket(resolving.id, {
      status: "RESOLVED",
      resolutionAction: resolutionForm.resolutionAction,
      closingNotes: resolutionForm.closingNotes,
    });
    setResolving(null);
    setResolutionForm({ resolutionAction: "CALL", closingNotes: "" });
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/complaints", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newForm),
    });
    setShowNew(false);
    setNewForm({ ...newForm, description: "", visitId: "" });
    setBanner("Service recovery ticket logged with SLA due target.");
    load();
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Complaints & Service Recovery"
          subtitle="Track visit-linked service recovery tickets, severity SLAs, ticket ownership, goodwill codes & documented resolution actions."
          badge="Core CRM • Section 11"
          actions={
            <button
              onClick={() => setShowNew(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-rose-600 text-white rounded-xl text-xs font-semibold hover:bg-rose-700 shadow-sm"
            >
              <Plus className="w-4 h-4" /> Log Complaint Ticket
            </button>
          }
        />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Tickets Shown"
            value={complaints.length}
            subtext="Matching active view"
            icon={AlertTriangle}
            tone="rose"
          />
          <StatCard
            label="Open / In Progress"
            value={complaints.filter((c) => c.status !== "RESOLVED").length}
            subtext="Active service recovery"
            icon={Clock}
            tone="amber"
          />
          <StatCard
            label="SLA Overdue"
            value={
              complaints.filter((c) => c.computedStatus === "OVERDUE").length
            }
            subtext="Requires immediate escalation"
            icon={ShieldAlert}
            tone="rose"
          />
          <StatCard
            label="Resolved"
            value={complaints.filter((c) => c.status === "RESOLVED").length}
            subtext="With documented action"
            icon={CheckCircle2}
            tone="emerald"
          />
        </div>

        <ToastBanner message={banner} onDismiss={() => setBanner("")} />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {["ALL", "OPEN", "IN_PROGRESS", "OVERDUE", "RESOLVED"].map((t) => (
              <button
                key={t}
                onClick={() => setStatusTab(t)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                  statusTab === t
                    ? "bg-indigo-600 text-white"
                    : "bg-white border border-slate-200 text-slate-600"
                }`}
              >
                {t.replace("_", " ")}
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

        <div className="space-y-3">
          {complaints.map((c) => (
            <div
              key={c.id}
              className="card-elevated p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono font-bold text-slate-900 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                    {c.ticketNumber}
                  </span>
                  <StatusBadge
                    label={c.severity}
                    variant={
                      c.severity === "CRITICAL" || c.severity === "HIGH"
                        ? "danger"
                        : "warning"
                    }
                  />
                  <StatusBadge
                    label={c.computedStatus}
                    variant={
                      c.computedStatus === "RESOLVED"
                        ? "success"
                        : c.computedStatus === "OVERDUE"
                          ? "danger"
                          : "info"
                    }
                  />
                </div>
                <p className="text-sm text-slate-800">{c.description}</p>
                <div className="text-xs text-slate-500 flex flex-wrap gap-x-2">
                  <span>
                    Customer:{" "}
                    <Link
                      href={`/customers/${c.customer.id}`}
                      className="text-indigo-600 font-semibold hover:underline"
                    >
                      {c.customer.name}
                    </Link>
                  </span>
                  <span>• Branch: {c.branch.name}</span>
                  {c.visit && (
                    <span>
                      • Visit:{" "}
                      <Link
                        href={`/visits/${c.visit.id}`}
                        className="font-mono text-indigo-600 hover:underline"
                      >
                        {c.visit.visitCode}
                      </Link>
                    </span>
                  )}
                  {c.staff && <span>• Served by: {c.staff.name}</span>}
                  {c.service && <span>• Service: {c.service.name}</span>}
                </div>
                <div className="text-[11px] text-slate-400">
                  SLA Target: {new Date(c.dueDate).toLocaleString()}
                  {c.resolvedAt &&
                    ` • Resolved: ${new Date(c.resolvedAt).toLocaleString()}`}
                </div>
                {c.status === "RESOLVED" && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 mt-1">
                    <strong>Resolved ({c.resolutionAction}):</strong>{" "}
                    {c.closingNotes}
                    {c.goodwillCouponCode && (
                      <span className="ml-2 px-2 py-0.5 bg-white rounded-md border border-emerald-300 font-mono font-bold">
                        Code: {c.goodwillCouponCode}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <select
                  value={c.assignedTo?.id || ""}
                  onChange={(e) =>
                    updateTicket(c.id, { assignedToId: e.target.value })
                  }
                  className="px-2.5 py-1.5 border border-slate-200 rounded-xl text-xs bg-white"
                >
                  <option value="">Unassigned</option>
                  {owners.map((o) => (
                    <option key={o.id} value={o.id}>
                      Owner: {o.name}
                    </option>
                  ))}
                </select>
                {c.status !== "RESOLVED" && (
                  <>
                    <button
                      onClick={() => updateTicket(c.id, { status: "IN_PROGRESS" })}
                      className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs font-semibold hover:bg-slate-50"
                    >
                      Mark In Progress
                    </button>
                    <button
                      onClick={() => setResolving(c)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 text-white rounded-xl text-xs font-semibold hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Resolve Ticket
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Resolve Modal */}
      <Modal
        open={Boolean(resolving)}
        onClose={() => setResolving(null)}
        title={`Resolve ${resolving?.ticketNumber || ""}`}
      >
        <form onSubmit={handleResolve} className="space-y-3 text-sm">
          <div>
            <label className="block text-xs font-semibold mb-1">
              Resolution Action
            </label>
            <select
              value={resolutionForm.resolutionAction}
              onChange={(e) =>
                setResolutionForm({
                  ...resolutionForm,
                  resolutionAction: e.target.value,
                })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
            >
              {RESOLUTION_ACTIONS.map((a) => (
                <option key={a.value} value={a.value}>
                  {a.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Closing Notes *
            </label>
            <textarea
              required
              rows={3}
              value={resolutionForm.closingNotes}
              onChange={(e) =>
                setResolutionForm({
                  ...resolutionForm,
                  closingNotes: e.target.value,
                })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setResolving(null)}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold"
            >
              Confirm Resolution
            </button>
          </div>
        </form>
      </Modal>

      {/* New Complaint Modal */}
      <Modal
        open={showNew}
        onClose={() => setShowNew(false)}
        title="Log Complaint Ticket"
        subtitle="Link to customer, branch, visit, service, staff involved & ticket owner."
      >
        <form onSubmit={handleCreate} className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Customer</label>
              <select
                value={newForm.customerId}
                onChange={(e) =>
                  setNewForm({ ...newForm, customerId: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Branch</label>
              <select
                value={newForm.branchId}
                onChange={(e) =>
                  setNewForm({ ...newForm, branchId: e.target.value })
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
              <label className="block text-xs font-semibold mb-1">
                Linked Visit (Optional)
              </label>
              <select
                value={newForm.visitId}
                onChange={(e) => {
                  const v = visits.find((x) => x.id === e.target.value);
                  setNewForm({
                    ...newForm,
                    visitId: e.target.value,
                    serviceId: v?.serviceId || newForm.serviceId,
                    staffId: v?.staffId || newForm.staffId,
                  });
                }}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                <option value="">None</option>
                {visits.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.visitCode}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Severity</label>
              <select
                value={newForm.severity}
                onChange={(e) =>
                  setNewForm({ ...newForm, severity: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Service</label>
              <select
                value={newForm.serviceId}
                onChange={(e) =>
                  setNewForm({ ...newForm, serviceId: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                <option value="">Unspecified</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Staff Involved
              </label>
              <select
                value={newForm.staffId}
                onChange={(e) =>
                  setNewForm({ ...newForm, staffId: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                <option value="">Unspecified</option>
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Assigned Owner</label>
            <select
              value={newForm.assignedToId}
              onChange={(e) =>
                setNewForm({ ...newForm, assignedToId: e.target.value })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
            >
              {owners.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Description *</label>
            <textarea
              required
              rows={3}
              value={newForm.description}
              onChange={(e) =>
                setNewForm({ ...newForm, description: e.target.value })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
            />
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
              className="px-4 py-2 bg-rose-600 text-white rounded-xl text-xs font-semibold"
            >
              Create Ticket
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
