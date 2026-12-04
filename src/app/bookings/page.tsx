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
  CalendarClock,
  Plus,
  BellRing,
  CheckCircle2,
  UserCheck,
} from "lucide-react";

interface BookingRow {
  id: string;
  bookingCode: string;
  scheduledAt: string;
  status: string;
  reminderSent: boolean;
  notes: string | null;
  source: string;
  branch: { id: string; name: string };
  customer: { id: string; name: string; mobile: string };
  service: { id: string; name: string; price: number };
  staff: { id: string; name: string };
}

export default function BookingsPage() {
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [branches, setBranches] = useState<Array<{ id: string; name: string }>>([]);
  const [customers, setCustomers] = useState<Array<{ id: string; name: string }>>([]);
  const [services, setServices] = useState<Array<{ id: string; name: string; price: number }>>([]);
  const [staff, setStaff] = useState<Array<{ id: string; name: string }>>([]);
  const [showNew, setShowNew] = useState(false);
  const [banner, setBanner] = useState<{ msg: string; tone: "success" | "error" | "info" }>({
    msg: "",
    tone: "success",
  });

  const [form, setForm] = useState({
    branchId: "",
    customerId: "",
    serviceId: "",
    staffId: "",
    scheduledAt: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
    notes: "",
  });

  async function load() {
    const res = await fetch("/api/extensions", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setBookings(data.bookings || []);
      setBranches(data.branches || []);
      setCustomers(data.customers || []);
      setServices(data.services || []);
      setStaff(data.staff || []);
      if (!form.branchId && data.branches?.[0]) {
        setForm((f) => ({
          ...f,
          branchId: data.branches[0].id,
          customerId: data.customers?.[0]?.id || "",
          serviceId: data.services?.[0]?.id || "",
          staffId: data.staff?.[0]?.id || "",
        }));
      }
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function createBooking(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/extensions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "CREATE_BOOKING", ...form }),
    });
    if (res.ok) {
      setShowNew(false);
      setForm({ ...form, notes: "" });
      setBanner({ msg: "Appointment booking confirmed.", tone: "success" });
      load();
    }
  }

  async function sendReminder(bookingId: string) {
    const res = await fetch("/api/extensions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "SEND_BOOKING_REMINDER", bookingId }),
    });
    const data = await res.json();
    setBanner({
      msg: data.whatsappResult?.sent
        ? "Consent-checked WhatsApp reminder delivered!"
        : `Reminder blocked (${data.whatsappResult?.reason || "Check consent"})`,
      tone: data.whatsappResult?.sent ? "success" : "error",
    });
    load();
  }

  async function checkInOrComplete(bookingId: string, completeVisit: boolean) {
    const res = await fetch("/api/extensions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CHECK_IN_OR_COMPLETE_BOOKING",
        bookingId,
        completeVisit,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setBanner({
        msg: completeVisit
          ? `Converted to Completed Visit ${data.visit.visitCode} + POS Bill + Automated Journeys!`
          : `Checked in! Active Visit ${data.visit.visitCode} & POS Bill created.`,
        tone: "success",
      });
      load();
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Bookings & Appointment Flow"
          subtitle="Proposed Extension (Phase 3): Schedule bookings, dispatch consent-aware WhatsApp reminders, and convert check-ins directly into Visits & POS Bills."
          badge="Phase 3 • Extension"
          actions={
            <button
              onClick={() => setShowNew(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700"
            >
              <Plus className="w-4 h-4" /> New Booking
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
            label="Total Bookings"
            value={bookings.length}
            subtext="All scheduled appointments"
            icon={CalendarClock}
            tone="indigo"
          />
          <StatCard
            label="Confirmed Upcoming"
            value={bookings.filter((b) => b.status === "CONFIRMED").length}
            subtext="Ready for check-in"
            icon={UserCheck}
            tone="amber"
          />
          <StatCard
            label="Converted to Visits"
            value={
              bookings.filter((b) =>
                ["CHECKED_IN", "COMPLETED"].includes(b.status)
              ).length
            }
            subtext="Linked to POS bills"
            icon={CheckCircle2}
            tone="emerald"
          />
        </div>

        <div className="card-elevated overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-[11px] uppercase border-b border-slate-200">
              <tr>
                <th className="p-3.5">Booking # & Time</th>
                <th className="p-3.5">Customer</th>
                <th className="p-3.5">Service, Staff & Branch</th>
                <th className="p-3.5">Status & Reminder</th>
                <th className="p-3.5 text-right">Workflow Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {bookings.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/70">
                  <td className="p-3.5">
                    <div className="font-mono font-bold text-slate-900">
                      {b.bookingCode}
                    </div>
                    <div className="text-slate-500">
                      {new Date(b.scheduledAt).toLocaleString()}
                    </div>
                  </td>
                  <td className="p-3.5">
                    <Link
                      href={`/customers/${b.customer.id}`}
                      className="font-bold text-indigo-600 hover:underline"
                    >
                      {b.customer.name}
                    </Link>
                    <div className="text-slate-500">{b.customer.mobile}</div>
                  </td>
                  <td className="p-3.5">
                    <div className="font-semibold text-slate-800">
                      {b.service.name} (AED {b.service.price})
                    </div>
                    <div className="text-slate-500">
                      {b.branch.name} • Staff: {b.staff.name} • {b.source}
                    </div>
                  </td>
                  <td className="p-3.5 space-y-1">
                    <StatusBadge
                      label={b.status}
                      variant={
                        b.status === "COMPLETED"
                          ? "success"
                          : b.status === "CHECKED_IN"
                            ? "info"
                            : "warning"
                      }
                    />
                    <div className="text-[11px] text-slate-500">
                      Reminder: {b.reminderSent ? "Sent" : "Pending"}
                    </div>
                  </td>
                  <td className="p-3.5 text-right space-x-1.5">
                    <button
                      onClick={() => sendReminder(b.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 font-semibold"
                    >
                      <BellRing className="w-3 h-3" /> Reminder
                    </button>
                    {b.status === "CONFIRMED" && (
                      <>
                        <button
                          onClick={() => checkInOrComplete(b.id, false)}
                          className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700"
                        >
                          Check In
                        </button>
                        <button
                          onClick={() => checkInOrComplete(b.id, true)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700"
                        >
                          Complete Visit
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={showNew}
        onClose={() => setShowNew(false)}
        title="Schedule New Booking"
      >
        <form onSubmit={createBooking} className="space-y-3 text-sm">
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
              <label className="block text-xs font-semibold mb-1">Service</label>
              <select
                value={form.serviceId}
                onChange={(e) => setForm({ ...form, serviceId: e.target.value })}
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
              <label className="block text-xs font-semibold mb-1">Staff</label>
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
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Scheduled Date & Time
            </label>
            <input
              type="datetime-local"
              required
              value={form.scheduledAt}
              onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
            />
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
              Confirm Booking
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
