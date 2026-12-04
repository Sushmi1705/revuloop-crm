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
  CheckSquare,
  Plus,
  Calendar,
  Clock,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

interface TaskRow {
  id: string;
  type: string;
  dueDate: string;
  priority: string;
  status: string;
  computedStatus: string;
  notes: string | null;
  completionDate: string | null;
  branch: { id: string; name: string };
  customer: { id: string; name: string; mobile: string };
  assignedTo: { id: string; name: string };
  complaint: { ticketNumber: string } | null;
}

export default function FollowUpsPage() {
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [customers, setCustomers] = useState<Array<{ id: string; name: string }>>([]);
  const [branches, setBranches] = useState<Array<{ id: string; name: string }>>([]);
  const [users, setUsers] = useState<Array<{ id: string; name: string }>>([]);
  const [tab, setTab] = useState<"MY" | "TEAM" | "CALENDAR">("TEAM");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [showNew, setShowNew] = useState(false);
  const [banner, setBanner] = useState("");

  const [form, setForm] = useState({
    customerId: "",
    branchId: "",
    assignedToId: "",
    type: "SERVICE_DUE_REMINDER",
    priority: "MEDIUM",
    dueDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    notes: "",
  });

  async function load() {
    const res = await fetch(`/api/followups?tab=${tab}`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setTasks(data.tasks || []);
      setCustomers(data.customers || []);
      setBranches(data.branches || []);
      setUsers(data.users || []);
      if (!form.branchId && data.branches?.[0]) {
        setForm((f) => ({
          ...f,
          branchId: data.branches[0].id,
          customerId: data.customers?.[0]?.id || "",
          assignedToId: data.users?.[0]?.id || "",
        }));
      }
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  async function updateStatus(id: string, status: string) {
    await fetch("/api/followups", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    setBanner(`Follow-up task marked as ${status.replace("_", " ")}.`);
    load();
  }

  async function createTask(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/followups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setShowNew(false);
    setForm({ ...form, notes: "" });
    setBanner("New follow-up task scheduled.");
    load();
  }

  const visibleTasks =
    statusFilter === "ALL"
      ? tasks
      : tasks.filter((t) => t.computedStatus === statusFilter);

  const groupedByDate = visibleTasks.reduce<Record<string, TaskRow[]>>((acc, t) => {
    const day = new Date(t.dueDate).toLocaleDateString();
    if (!acc[day]) acc[day] = [];
    acc[day].push(t);
    return acc;
  }, {});

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Follow-ups & Tasks"
          subtitle="Turn customer history into actionable complaint follow-ups, service-due reminders, appointment reminders & customer callbacks."
          badge="Core CRM • Section 12"
          actions={
            <button
              onClick={() => setShowNew(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700 shadow-sm"
            >
              <Plus className="w-4 h-4" /> New Follow-up Task
            </button>
          }
        />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Total Tasks"
            value={tasks.length}
            subtext="In current queue"
            icon={CheckSquare}
            tone="indigo"
          />
          <StatCard
            label="Pending / In Progress"
            value={
              tasks.filter((t) =>
                ["PENDING", "IN_PROGRESS"].includes(t.computedStatus)
              ).length
            }
            subtext="Active reminders & callbacks"
            icon={Clock}
            tone="amber"
          />
          <StatCard
            label="Overdue"
            value={tasks.filter((t) => t.computedStatus === "OVERDUE").length}
            subtext="Past due target"
            icon={AlertCircle}
            tone="rose"
          />
          <StatCard
            label="Completed"
            value={tasks.filter((t) => t.computedStatus === "COMPLETED").length}
            subtext="Tracked with completion date"
            icon={CheckCircle2}
            tone="emerald"
          />
        </div>

        <ToastBanner message={banner} onDismiss={() => setBanner("")} />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            {(
              [
                ["MY", "My Tasks"],
                ["TEAM", "Team Tasks"],
                ["CALENDAR", "Calendar Schedule"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${
                  tab === key
                    ? "bg-indigo-600 text-white"
                    : "bg-white border border-slate-200 text-slate-600"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {["ALL", "PENDING", "IN_PROGRESS", "OVERDUE", "COMPLETED"].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                  statusFilter === s
                    ? "bg-slate-900 text-white"
                    : "bg-white border border-slate-200 text-slate-600"
                }`}
              >
                {s.replace("_", " ")}
              </button>
            ))}
          </div>
        </div>

        {tab === "CALENDAR" ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {Object.entries(groupedByDate).map(([day, items]) => (
              <div key={day} className="card-elevated p-4 space-y-2.5">
                <div className="font-bold text-sm text-slate-900 flex items-center gap-1.5 border-b border-slate-100 pb-2">
                  <Calendar className="w-4 h-4 text-indigo-600" /> {day}
                </div>
                {items.map((t) => (
                  <div
                    key={t.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1.5"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div className="font-semibold text-slate-900">
                        {t.customer.name} • {t.type.replace(/_/g, " ")}
                      </div>
                      <StatusBadge
                        label={t.computedStatus}
                        variant={
                          t.computedStatus === "COMPLETED"
                            ? "success"
                            : t.computedStatus === "OVERDUE"
                              ? "danger"
                              : "warning"
                        }
                      />
                    </div>
                    <div className="text-slate-500">Owner: {t.assignedTo.name}</div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {visibleTasks.map((t) => (
              <div
                key={t.id}
                className="card-elevated p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <CheckSquare className="w-4 h-4 text-indigo-600" />
                    <span className="font-bold text-slate-900 text-sm">
                      {t.type.replace(/_/g, " ")}
                    </span>
                    <StatusBadge
                      label={t.computedStatus}
                      variant={
                        t.computedStatus === "COMPLETED"
                          ? "success"
                          : t.computedStatus === "OVERDUE"
                            ? "danger"
                            : "warning"
                      }
                    />
                    <StatusBadge label={t.priority} variant="neutral" dot={false} />
                  </div>
                  <div className="text-xs text-slate-600">
                    Customer:{" "}
                    <Link
                      href={`/customers/${t.customer.id}`}
                      className="text-indigo-600 font-semibold hover:underline"
                    >
                      {t.customer.name}
                    </Link>{" "}
                    • Owner: {t.assignedTo.name} • Due:{" "}
                    {new Date(t.dueDate).toLocaleDateString()}
                    {t.complaint && ` • Ticket: ${t.complaint.ticketNumber}`}
                    {t.completionDate &&
                      ` • Completed: ${new Date(
                        t.completionDate
                      ).toLocaleDateString()}`}
                  </div>
                  {t.notes && <div className="text-xs text-slate-500">{t.notes}</div>}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={t.status}
                    onChange={(e) => updateStatus(t.id, e.target.value)}
                    className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs font-semibold bg-white"
                  >
                    <option value="PENDING">Pending</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="COMPLETED">Completed</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={showNew}
        onClose={() => setShowNew(false)}
        title="New Follow-up Task"
      >
        <form onSubmit={createTask} className="space-y-3 text-sm">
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
                    {c.name}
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
              <label className="block text-xs font-semibold mb-1">Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                <option value="COMPLAINT_FOLLOWUP">Complaint Follow-up</option>
                <option value="SERVICE_DUE_REMINDER">Service-Due Reminder</option>
                <option value="APPOINTMENT_REMINDER">Appointment Reminder</option>
                <option value="CUSTOMER_CALLBACK">Customer Callback</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Assigned Owner
              </label>
              <select
                value={form.assignedToId}
                onChange={(e) =>
                  setForm({ ...form, assignedToId: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Due Date</label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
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
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold"
            >
              Create Task
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
