"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { PageHeader, StatusBadge, ToastBanner } from "@/components/ui";
import {
  MonitorSmartphone,
  UserPlus,
  CalendarCheck,
  CheckCircle2,
  ExternalLink,
  Sparkles,
} from "lucide-react";

interface KioskBooking {
  id: string;
  bookingCode: string;
  scheduledAt: string;
  status: string;
  customer: { name: string; mobile: string };
  service: { name: string; price: number };
  staff: { name: string };
  branch: { name: string };
}

export default function KioskPage() {
  const [bookings, setBookings] = useState<KioskBooking[]>([]);
  const [branches, setBranches] = useState<Array<{ id: string; name: string }>>([]);
  const [customers, setCustomers] = useState<Array<{ id: string; name: string; mobile: string }>>([]);
  const [services, setServices] = useState<Array<{ id: string; name: string; price: number }>>([]);
  const [staff, setStaff] = useState<Array<{ id: string; name: string }>>([]);
  const [banner, setBanner] = useState("");
  const [feedbackToken, setFeedbackToken] = useState("");

  const [walkIn, setWalkIn] = useState({
    branchId: "",
    customerId: "",
    serviceId: "",
    staffId: "",
  });

  async function load() {
    const res = await fetch("/api/extensions", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setBookings(
        (data.bookings || []).filter((b: KioskBooking) => b.status === "CONFIRMED")
      );
      setBranches(data.branches || []);
      setCustomers(data.customers || []);
      setServices(data.services || []);
      setStaff(data.staff || []);
      if (!walkIn.branchId && data.branches?.[0]) {
        setWalkIn({
          branchId: data.branches[0].id,
          customerId: data.customers?.[0]?.id || "",
          serviceId: data.services?.[0]?.id || "",
          staffId: data.staff?.[0]?.id || "",
        });
      }
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function checkInBooking(bookingId: string, completeVisit: boolean) {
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
      if (data.workflow?.feedbackToken) {
        setFeedbackToken(data.workflow.feedbackToken);
      }
      setBanner(
        `Kiosk check-in recorded! Visit ${data.visit.visitCode} created.`
      );
      load();
    }
  }

  async function submitWalkIn(e: React.FormEvent) {
    e.preventDefault();
    const svc = services.find((s) => s.id === walkIn.serviceId);
    const res = await fetch("/api/visits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...walkIn,
        status: "COMPLETED",
        paymentStatus: "PAID",
        billAmount: svc?.price || 150,
        paidAmount: svc?.price || 150,
        notes: "Self-service Kiosk Walk-in Check-in",
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.workflowResult?.feedbackToken) {
        setFeedbackToken(data.workflowResult.feedbackToken);
      }
      setBanner(
        `Walk-in visit ${data.visit.visitCode} completed & private feedback link ready!`
      );
      load();
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Branch Kiosk Check-In Mode"
          subtitle="Front-desk tablet self check-in for booked appointments and walk-in customers with instant Private Feedback handoff."
          badge="Phase 3 • Tablet Kiosk"
        />

        <div
          className="rounded-2xl p-5 bg-[#090D16] text-white border border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-lg"
          style={{
            backgroundImage:
              "radial-gradient(circle at 15% 20%, rgba(56,189,248,0.18), transparent 45%), radial-gradient(circle at 85% 80%, rgba(52,211,153,0.14), transparent 45%)",
          }}
        >
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-sky-300">
              Front-Desk Hospitality Station
            </div>
            <div className="text-lg font-extrabold mt-0.5">
              Welcome! Check in your appointment or register a walk-in visit.
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/10 font-semibold">
              {bookings.length} Pending Appointments
            </span>
          </div>
        </div>

        <ToastBanner message={banner} onDismiss={() => setBanner("")} />

        {feedbackToken && (
          <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-sky-600 text-white flex flex-wrap items-center justify-between gap-3 shadow-lg">
            <div className="flex items-center gap-2.5 text-sm font-semibold">
              <Sparkles className="w-5 h-5 text-amber-300" />
              Customer feedback form ready for tablet hand-off: /f/{feedbackToken}
            </div>
            <Link
              href={`/f/${feedbackToken}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-white text-indigo-700 rounded-xl text-xs font-bold hover:bg-indigo-50"
            >
              Launch Kiosk Feedback Form <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Scheduled Appointments Check-in */}
          <div className="card-elevated p-6 space-y-4">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <CalendarCheck className="w-5 h-5 text-indigo-600" />
              Upcoming Confirmed Bookings ({bookings.length})
            </div>
            {bookings.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                No pending confirmed bookings right now. Create one in Bookings or
                use Walk-in Check-in.
              </p>
            ) : (
              <div className="space-y-3">
                {bookings.map((b) => (
                  <div
                    key={b.id}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                  >
                    <div className="text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">
                          {b.customer.name}
                        </span>
                        <StatusBadge label={b.bookingCode} variant="info" dot={false} />
                      </div>
                      <div className="text-slate-600 mt-1">
                        {b.service.name} • {b.staff.name} • {b.branch.name}
                      </div>
                      <div className="text-slate-400">
                        {new Date(b.scheduledAt).toLocaleString()}
                      </div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button
                        onClick={() => checkInBooking(b.id, false)}
                        className="px-3.5 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700"
                      >
                        Check In
                      </button>
                      <button
                        onClick={() => checkInBooking(b.id, true)}
                        className="inline-flex items-center gap-1 px-3.5 py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Complete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Walk-In Quick Registration */}
          <div className="card-elevated p-6 space-y-4">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <MonitorSmartphone className="w-5 h-5 text-emerald-600" />
              Instant Walk-In Check-In & POS Bill
            </div>
            <form onSubmit={submitWalkIn} className="space-y-3.5 text-sm">
              <div>
                <label className="block text-xs font-semibold mb-1">Customer</label>
                <select
                  value={walkIn.customerId}
                  onChange={(e) =>
                    setWalkIn({ ...walkIn, customerId: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl bg-white text-xs"
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.mobile})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Branch</label>
                  <select
                    value={walkIn.branchId}
                    onChange={(e) =>
                      setWalkIn({ ...walkIn, branchId: e.target.value })
                    }
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-xl bg-white text-xs"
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
                    value={walkIn.serviceId}
                    onChange={(e) =>
                      setWalkIn({ ...walkIn, serviceId: e.target.value })
                    }
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-xl bg-white text-xs"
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
                    value={walkIn.staffId}
                    onChange={(e) =>
                      setWalkIn({ ...walkIn, staffId: e.target.value })
                    }
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-xl bg-white text-xs"
                  >
                    {staff.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-3 bg-gradient-to-r from-indigo-600 to-sky-600 text-white rounded-xl text-xs font-bold hover:opacity-95 shadow-md flex items-center justify-center gap-2"
              >
                <UserPlus className="w-4 h-4" /> Complete Kiosk Check-In & Generate
                Feedback Link
              </button>
            </form>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
