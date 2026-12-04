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
import { Scissors, Plus, Clock, Tag, Pencil } from "lucide-react";

interface ServiceRow {
  id: string;
  name: string;
  category: string;
  price: number;
  durationMinutes: number;
  serviceDueDays: number;
  isActive: boolean;
  _count: { visits: number; feedbacks: number; complaints: number };
}

export default function ServicesPage() {
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<ServiceRow | null>(null);
  const [banner, setBanner] = useState("");
  const [form, setForm] = useState({
    name: "",
    category: "Hair & Styling",
    price: 180,
    durationMinutes: 45,
    serviceDueDays: 30,
  });

  async function load() {
    const res = await fetch("/api/services", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setServices(data.services || []);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openNew() {
    setEditing(null);
    setForm({
      name: "",
      category: "Hair & Styling",
      price: 180,
      durationMinutes: 45,
      serviceDueDays: 30,
    });
    setShowModal(true);
  }

  function openEdit(s: ServiceRow) {
    setEditing(s);
    setForm({
      name: s.name,
      category: s.category,
      price: s.price,
      durationMinutes: s.durationMinutes,
      serviceDueDays: s.serviceDueDays,
    });
    setShowModal(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (editing) {
      await fetch("/api/services", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: editing.id, ...form }),
      });
      setBanner(`Updated service "${form.name}".`);
    } else {
      await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      setBanner(`Created service "${form.name}".`);
    }
    setShowModal(false);
    load();
  }

  async function toggleActive(s: ServiceRow) {
    await fetch("/api/services", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: s.id, isActive: !s.isActive }),
    });
    load();
  }

  const categories = ["ALL", ...Array.from(new Set(services.map((s) => s.category)))];
  const visible =
    categoryFilter === "ALL"
      ? services
      : services.filter((s) => s.category === categoryFilter);

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Services & Categories"
          subtitle="Manage service pricing, durations, and service-due reminder intervals used across Visits, POS Bills, Feedback & Campaigns."
          badge="Core CRM • Section 6 & 19"
          actions={
            <button
              onClick={openNew}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700"
            >
              <Plus className="w-4 h-4" /> Add Service
            </button>
          }
        />

        <ToastBanner message={banner} onDismiss={() => setBanner("")} />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            label="Total Services"
            value={services.length}
            subtext={`${services.filter((s) => s.isActive).length} active`}
            icon={Scissors}
            tone="indigo"
          />
          <StatCard
            label="Categories"
            value={Math.max(0, categories.length - 1)}
            subtext="Service groupings"
            icon={Tag}
            tone="sky"
          />
          <StatCard
            label="Total Recorded Visits"
            value={services.reduce((s, x) => s + x._count.visits, 0)}
            subtext="Linked across all services"
            icon={Clock}
            tone="emerald"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                categoryFilter === cat
                  ? "bg-indigo-600 text-white"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="card-elevated overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-[11px] uppercase border-b border-slate-200">
              <tr>
                <th className="p-3.5">Service Name</th>
                <th className="p-3.5">Category</th>
                <th className="p-3.5">Price</th>
                <th className="p-3.5">Duration / Due Cycle</th>
                <th className="p-3.5">Activity</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {visible.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="p-3.5 font-bold text-slate-900">{s.name}</td>
                  <td className="p-3.5">
                    <StatusBadge label={s.category} variant="info" dot={false} />
                  </td>
                  <td className="p-3.5 font-bold tabular-nums">
                    AED {s.price.toLocaleString()}
                  </td>
                  <td className="p-3.5 text-slate-600">
                    {s.durationMinutes} min • Due every {s.serviceDueDays} days
                  </td>
                  <td className="p-3.5 text-slate-500">
                    {s._count.visits} visits • {s._count.feedbacks} feedback •{" "}
                    {s._count.complaints} complaints
                  </td>
                  <td className="p-3.5">
                    <button onClick={() => toggleActive(s)}>
                      <StatusBadge
                        label={s.isActive ? "Active" : "Inactive"}
                        variant={s.isActive ? "success" : "neutral"}
                      />
                    </button>
                  </td>
                  <td className="p-3.5 text-right">
                    <button
                      onClick={() => openEdit(s)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 font-semibold"
                    >
                      <Pencil className="w-3 h-3" /> Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title={editing ? `Edit ${editing.name}` : "Add New Service"}
      >
        <form onSubmit={handleSave} className="space-y-3 text-sm">
          <div>
            <label className="block text-xs font-semibold mb-1">Service Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Category *</label>
              <input
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Price (AED) *</label>
              <input
                type="number"
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Duration (Minutes)
              </label>
              <input
                type="number"
                value={form.durationMinutes}
                onChange={(e) =>
                  setForm({ ...form, durationMinutes: Number(e.target.value) })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Service-Due Cycle (Days)
              </label>
              <input
                type="number"
                value={form.serviceDueDays}
                onChange={(e) =>
                  setForm({ ...form, serviceDueDays: Number(e.target.value) })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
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
              Save Service
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
