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
  AvatarInitials,
} from "@/components/ui";
import {
  Search,
  UserPlus,
  CheckCircle2,
  XCircle,
  ArrowUpRight,
  Users,
  Sparkles,
  MessageCircle,
} from "lucide-react";

interface CustomerRow {
  id: string;
  customerCode: string;
  name: string;
  mobile: string;
  email: string | null;
  whatsappOptIn: boolean;
  marketingOptIn: boolean;
  preferredLanguage: string;
  loyaltyPoints: number;
  loyaltyTier: string;
  visitCount: number;
  relationshipStatus: "New" | "Returning";
  lastVisit: string | null;
  totalSpend: number;
  balanceDue: number;
  openComplaintsCount: number;
  primaryBranch: { id: string; name: string } | null;
  preferredStaff: { id: string; name: string } | null;
  preferredService: { id: string; name: string } | null;
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [branches, setBranches] = useState<Array<{ id: string; name: string }>>([]);
  const [staff, setStaff] = useState<Array<{ id: string; name: string }>>([]);
  const [services, setServices] = useState<Array<{ id: string; name: string }>>([]);
  const [customFieldsSchema, setCustomFieldsSchema] = useState<
    Array<{ key: string; label: string; type: string }>
  >([]);

  const [q, setQ] = useState("");
  const [status, setStatus] = useState("ALL");
  const [branchId, setBranchId] = useState("");
  const [consent, setConsent] = useState("ALL");
  const [staffId, setStaffId] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [lastVisit, setLastVisit] = useState("ALL");
  const [loading, setLoading] = useState(true);

  const [showAdd, setShowAdd] = useState(false);
  const [formError, setFormError] = useState("");
  const [banner, setBanner] = useState("");
  const [form, setForm] = useState({
    name: "",
    mobile: "",
    email: "",
    primaryBranchId: "",
    preferredLanguage: "en",
    preferredStaffId: "",
    preferredServiceId: "",
    whatsappOptIn: true,
    marketingOptIn: true,
    birthday: "",
    anniversary: "",
    preferencesNotes: "",
    customFields: {} as Record<string, string>,
  });

  async function loadCustomers() {
    setLoading(true);
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status !== "ALL") params.set("status", status);
    if (branchId) params.set("branchId", branchId);
    if (consent !== "ALL") params.set("consent", consent);
    if (staffId) params.set("staffId", staffId);
    if (serviceId) params.set("serviceId", serviceId);
    if (lastVisit !== "ALL") params.set("lastVisit", lastVisit);

    const res = await fetch(`/api/customers?${params.toString()}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      setCustomers(data.customers || []);
      setBranches(data.branches || []);
      setStaff(data.staff || []);
      setServices(data.services || []);
      setCustomFieldsSchema(data.customFieldsSchema || []);
      if (!form.primaryBranchId && data.branches?.[0]) {
        setForm((prev) => ({ ...prev, primaryBranchId: data.branches[0].id }));
      }
    }
    setLoading(false);
  }

  useEffect(() => {
    loadCustomers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, branchId, consent, staffId, serviceId, lastVisit]);

  async function handleCreateCustomer(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    const res = await fetch("/api/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (!res.ok) {
      const err = await res.json();
      setFormError(err.error || "Could not create customer");
      return;
    }
    setShowAdd(false);
    setBanner(`Customer "${form.name}" created successfully.`);
    setForm({
      ...form,
      name: "",
      mobile: "",
      email: "",
      birthday: "",
      anniversary: "",
      preferencesNotes: "",
      customFields: {},
    });
    loadCustomers();
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Customers"
          subtitle="Unified single customer profiles with consent tracking, preferences, custom fields & derived New/Returning status."
          badge="Core CRM • Section 4"
          actions={
            <button
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700 shadow-sm"
            >
              <UserPlus className="w-4 h-4" /> Add Customer
            </button>
          }
        />

        <ToastBanner message={banner} onDismiss={() => setBanner("")} />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Matching Customers"
            value={customers.length}
            subtext="Unique customer profiles"
            icon={Users}
            tone="indigo"
          />
          <StatCard
            label="Returning Visitors"
            value={customers.filter((c) => c.relationshipStatus === "Returning").length}
            subtext="2+ visits (deduplicated)"
            icon={Sparkles}
            tone="emerald"
          />
          <StatCard
            label="WhatsApp Opted-In"
            value={customers.filter((c) => c.whatsappOptIn).length}
            subtext="Eligible for visit & bill messages"
            icon={MessageCircle}
            tone="sky"
          />
          <StatCard
            label="Lifetime Spend (Filtered)"
            value={`AED ${customers
              .reduce((s, c) => s + c.totalSpend, 0)
              .toLocaleString()}`}
            subtext="Across linked POS bills"
            icon={CheckCircle2}
            tone="amber"
          />
        </div>

        {/* Search & CRM Filters */}
        <div className="card-elevated p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-8 gap-2.5 text-xs">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && loadCustomers()}
              placeholder="Search name, mobile, CUST ID..."
              className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl"
            />
          </div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="px-2.5 py-2 border border-slate-200 rounded-xl bg-white"
          >
            <option value="ALL">All Statuses</option>
            <option value="NEW">New (≤ 1 visit)</option>
            <option value="RETURNING">Returning (2+ visits)</option>
          </select>
          <select
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            className="px-2.5 py-2 border border-slate-200 rounded-xl bg-white"
          >
            <option value="">All Branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <select
            value={consent}
            onChange={(e) => setConsent(e.target.value)}
            className="px-2.5 py-2 border border-slate-200 rounded-xl bg-white"
          >
            <option value="ALL">All Consent</option>
            <option value="WHATSAPP">WA Opted-In</option>
            <option value="MARKETING">Marketing Opt-In</option>
            <option value="OPTED_OUT">WA Opted-Out</option>
          </select>
          <select
            value={staffId}
            onChange={(e) => setStaffId(e.target.value)}
            className="px-2.5 py-2 border border-slate-200 rounded-xl bg-white"
          >
            <option value="">All Staff</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            value={serviceId}
            onChange={(e) => setServiceId(e.target.value)}
            className="px-2.5 py-2 border border-slate-200 rounded-xl bg-white"
          >
            <option value="">All Services</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <div className="flex gap-1.5">
            <select
              value={lastVisit}
              onChange={(e) => setLastVisit(e.target.value)}
              className="w-full px-2 py-2 border border-slate-200 rounded-xl bg-white"
            >
              <option value="ALL">Last Visit: Any</option>
              <option value="7D">Last 7 Days</option>
              <option value="30D">Last 30 Days</option>
              <option value="INACTIVE_60">60+ Days Inactive</option>
              <option value="NEVER">Never Visited</option>
            </select>
            <button
              onClick={loadCustomers}
              className="px-3 py-2 bg-slate-900 text-white rounded-xl font-semibold shrink-0"
            >
              Go
            </button>
          </div>
        </div>

        {/* Customer Table */}
        <div className="card-elevated overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-[11px] uppercase border-b border-slate-200">
              <tr>
                <th className="p-3.5">Customer</th>
                <th className="p-3.5">Branch & Preferences</th>
                <th className="p-3.5">Status / Visits</th>
                <th className="p-3.5">Spend / Due</th>
                <th className="p-3.5">Consent</th>
                <th className="p-3.5">Last Visit</th>
                <th className="p-3.5 text-right">Customer 360°</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400 text-xs">
                    Loading customers...
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400 text-xs">
                    No customers match your filters.
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="p-3.5">
                      <div className="flex items-center gap-2.5">
                        <AvatarInitials
                          name={c.name}
                          size="sm"
                          tone={
                            c.relationshipStatus === "Returning"
                              ? "indigo"
                              : "emerald"
                          }
                        />
                        <div>
                          <div className="font-bold text-slate-900">
                            {c.name}{" "}
                            <span className="text-xs font-mono text-slate-400 font-normal">
                              {c.customerCode}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500">
                            {c.mobile} {c.email ? `• ${c.email}` : ""}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5 text-xs">
                      <div className="font-semibold text-slate-700">
                        {c.primaryBranch?.name || "Unassigned"}
                      </div>
                      <div className="text-slate-500">
                        Lang: {c.preferredLanguage.toUpperCase()} • Tier:{" "}
                        {c.loyaltyTier} ({c.loyaltyPoints} pts)
                      </div>
                    </td>
                    <td className="p-3.5">
                      <StatusBadge
                        label={c.relationshipStatus}
                        variant={
                          c.relationshipStatus === "Returning"
                            ? "info"
                            : "success"
                        }
                      />
                      <div className="text-xs text-slate-500 mt-1">
                        {c.visitCount} {c.visitCount === 1 ? "visit" : "visits"}
                      </div>
                    </td>
                    <td className="p-3.5 text-xs">
                      <div className="font-bold text-slate-800 tabular-nums">
                        AED {c.totalSpend.toLocaleString()}
                      </div>
                      {c.balanceDue > 0 && (
                        <div className="text-amber-600 font-semibold">
                          Due: AED {c.balanceDue}
                        </div>
                      )}
                    </td>
                    <td className="p-3.5 text-xs space-y-1">
                      <div className="flex items-center gap-1">
                        {c.whatsappOptIn ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-rose-500" />
                        )}
                        <span>WhatsApp</span>
                      </div>
                      <div className="flex items-center gap-1">
                        {c.marketingOptIn ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-slate-400" />
                        )}
                        <span>Marketing</span>
                      </div>
                    </td>
                    <td className="p-3.5 text-xs text-slate-500">
                      {c.lastVisit
                        ? new Date(c.lastVisit).toLocaleDateString()
                        : "Never"}
                    </td>
                    <td className="p-3.5 text-right">
                      <Link
                        href={`/customers/${c.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 font-semibold text-xs hover:bg-indigo-100"
                      >
                        Open 360° <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Customer Modal */}
      <Modal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        title="Create Customer Profile"
        subtitle="Capture contact details, branch assignment, preferences, dates & communication consent."
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleCreateCustomer} className="space-y-3 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Full Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Mobile *</label>
              <input
                required
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                placeholder="+97150..."
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Primary Branch</label>
              <select
                value={form.primaryBranchId}
                onChange={(e) =>
                  setForm({ ...form, primaryBranchId: e.target.value })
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
              <label className="block text-xs font-semibold mb-1">Preferred Language</label>
              <select
                value={form.preferredLanguage}
                onChange={(e) =>
                  setForm({ ...form, preferredLanguage: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                <option value="en">English (en)</option>
                <option value="ar">Arabic (ar)</option>
                <option value="hi">Hindi (hi)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Birthday</label>
              <input
                type="date"
                value={form.birthday}
                onChange={(e) => setForm({ ...form, birthday: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Anniversary</label>
              <input
                type="date"
                value={form.anniversary}
                onChange={(e) =>
                  setForm({ ...form, anniversary: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Preferred Staff</label>
              <select
                value={form.preferredStaffId}
                onChange={(e) =>
                  setForm({ ...form, preferredStaffId: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                <option value="">None</option>
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">Preferred Service</label>
              <select
                value={form.preferredServiceId}
                onChange={(e) =>
                  setForm({ ...form, preferredServiceId: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                <option value="">None</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {customFieldsSchema.length > 0 && (
            <div className="pt-2 border-t border-slate-100">
              <div className="text-xs font-semibold text-slate-600 mb-2">
                Business Custom Fields
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {customFieldsSchema.map((cf) => (
                  <div key={cf.key}>
                    <label className="block text-xs text-slate-600 mb-1">
                      {cf.label}
                    </label>
                    <input
                      value={form.customFields[cf.key] || ""}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          customFields: {
                            ...form.customFields,
                            [cf.key]: e.target.value,
                          },
                        })
                      }
                      className="w-full px-3 py-1.5 border border-slate-300 rounded-xl text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold mb-1">
              Preferences & Notes
            </label>
            <textarea
              rows={2}
              value={form.preferencesNotes}
              onChange={(e) =>
                setForm({ ...form, preferencesNotes: e.target.value })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>

          <div className="flex items-center gap-6 pt-1">
            <label className="flex items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={form.whatsappOptIn}
                onChange={(e) =>
                  setForm({ ...form, whatsappOptIn: e.target.checked })
                }
              />
              WhatsApp Opt-In
            </label>
            <label className="flex items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={form.marketingOptIn}
                onChange={(e) =>
                  setForm({ ...form, marketingOptIn: e.target.checked })
                }
              />
              Marketing Offers Opt-In
            </label>
          </div>

          {formError && (
            <div className="p-2.5 bg-rose-50 text-rose-700 text-xs rounded-xl">
              {formError}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700"
            >
              Save Customer
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
