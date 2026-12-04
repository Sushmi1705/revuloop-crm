"use client";

import React, { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import {
  PageHeader,
  StatusBadge,
  Modal,
  ToastBanner,
  ProgressBar,
} from "@/components/ui";
import {
  Settings as SettingsIcon,
  Building2,
  Shield,
  PlugZap,
  CreditCard,
  Plus,
  CheckCircle2,
  Sliders,
} from "lucide-react";

interface SettingsPayload {
  business: {
    id: string;
    name: string;
    industry: string;
    planName: string;
    subscriptionStatus: string;
    renewalDate: string;
    monthlyPrice: number;
    storageUsedMb: number;
    storageLimitMb: number;
    aiTokensUsed: number;
    aiTokenLimit: number;
    messagesUsed: number;
    messageLimit: number;
    customFieldsSchema: string;
    slaHoursLow: number;
    slaHoursMedium: number;
    slaHoursHigh: number;
    slaHoursCritical: number;
    whatsappFrequencyLimitDays: number;
    socialPublishingPilot: boolean;
  } | null;
  allBusinesses: Array<{
    id: string;
    name: string;
    planName: string;
    subscriptionStatus: string;
    monthlyPrice: number;
    branches: Array<{ id: string }>;
    invoices: Array<{ id: string; invoiceNumber: string; status: string }>;
  }>;
  branches: Array<{
    id: string;
    name: string;
    code: string;
    address: string;
    phone: string;
    googleConnected: boolean;
    fbConnected: boolean;
    igConnected: boolean;
  }>;
  users: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    title: string;
    isActive: boolean;
    permissions: string;
    branch: { name: string } | null;
  }>;
  invoices: Array<{
    id: string;
    invoiceNumber: string;
    amount: number;
    status: string;
    billingPeriod: string;
    dueDate: string;
    paidAt: string | null;
  }>;
  defaultRolePermissions: Record<string, Record<string, boolean>>;
  integrationStatus: {
    mode: string;
    whatsappConfigured: boolean;
    googleConfigured: boolean;
    metaConfigured: boolean;
    openaiConfigured: boolean;
    stripeConfigured: boolean;
  };
}

export default function SettingsPage() {
  const [data, setData] = useState<SettingsPayload | null>(null);
  const [tab, setTab] = useState<
    "BUSINESS" | "BRANCHES" | "USERS" | "INTEGRATIONS" | "BILLING"
  >("BUSINESS");
  const [banner, setBanner] = useState<{ msg: string; tone: "success" | "error" | "info" }>({
    msg: "",
    tone: "success",
  });

  const [bizForm, setBizForm] = useState({
    name: "",
    industry: "",
    slaHoursLow: 48,
    slaHoursMedium: 24,
    slaHoursHigh: 8,
    slaHoursCritical: 2,
    whatsappFrequencyLimitDays: 7,
    socialPublishingPilot: false,
  });
  const [customFields, setCustomFields] = useState<
    Array<{ key: string; label: string; type: string }>
  >([]);
  const [newFieldLabel, setNewFieldLabel] = useState("");

  const [showBranchModal, setShowBranchModal] = useState(false);
  const [branchForm, setBranchForm] = useState({
    name: "",
    code: "",
    address: "",
    phone: "",
  });

  const [showUserModal, setShowUserModal] = useState(false);
  const [userForm, setUserForm] = useState({
    name: "",
    email: "",
    role: "STAFF",
    title: "Specialist",
    branchId: "",
  });

  async function load() {
    const res = await fetch("/api/settings", { cache: "no-store" });
    if (res.ok) {
      const payload: SettingsPayload = await res.json();
      setData(payload);
      if (payload.business) {
        setBizForm({
          name: payload.business.name,
          industry: payload.business.industry,
          slaHoursLow: payload.business.slaHoursLow,
          slaHoursMedium: payload.business.slaHoursMedium,
          slaHoursHigh: payload.business.slaHoursHigh,
          slaHoursCritical: payload.business.slaHoursCritical,
          whatsappFrequencyLimitDays: payload.business.whatsappFrequencyLimitDays,
          socialPublishingPilot: payload.business.socialPublishingPilot,
        });
        try {
          setCustomFields(JSON.parse(payload.business.customFieldsSchema || "[]"));
        } catch {
          setCustomFields([]);
        }
      }
      if (!userForm.branchId && payload.branches?.[0]) {
        setUserForm((f) => ({ ...f, branchId: payload.branches[0].id }));
      }
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function saveBusiness(e: React.FormEvent) {
    e.preventDefault();
    if (!data?.business) return;
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "UPDATE_BUSINESS",
        businessId: data.business.id,
        ...bizForm,
        customFieldsSchema: customFields,
      }),
    });
    const resJson = await res.json();
    if (!res.ok) {
      setBanner({ msg: resJson.error || "Failed to update settings", tone: "error" });
      return;
    }
    setBanner({ msg: "Workspace settings & SLAs updated.", tone: "success" });
    load();
  }

  async function createBranch(e: React.FormEvent) {
    e.preventDefault();
    if (!data?.business) return;
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CREATE_BRANCH",
        businessId: data.business.id,
        ...branchForm,
      }),
    });
    const resJson = await res.json();
    if (!res.ok) {
      setBanner({ msg: resJson.error || "Could not add branch", tone: "error" });
      return;
    }
    setShowBranchModal(false);
    setBranchForm({ name: "", code: "", address: "", phone: "" });
    setBanner({ msg: "Branch added to workspace.", tone: "success" });
    load();
  }

  async function createUser(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "CREATE_USER", ...userForm }),
    });
    const resJson = await res.json();
    if (!res.ok) {
      setBanner({ msg: resJson.error || "Could not create user", tone: "error" });
      return;
    }
    setShowUserModal(false);
    setUserForm({ ...userForm, name: "", email: "" });
    setBanner({ msg: "Team member invited (default password: demo123).", tone: "success" });
    load();
  }

  async function updateUserRole(userId: string, role: string, isActive: boolean) {
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "UPDATE_USER_PERMISSIONS",
        userId,
        role,
        isActive,
      }),
    });
    const resJson = await res.json();
    if (!res.ok) {
      setBanner({ msg: resJson.error || "Permission update blocked", tone: "error" });
      return;
    }
    setBanner({ msg: "User role / status updated.", tone: "success" });
    load();
  }

  async function markInvoicePaid(invoiceId: string) {
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "MARK_INVOICE_PAID", invoiceId }),
    });
    if (res.ok) {
      setBanner({ msg: "Platform invoice marked as PAID.", tone: "success" });
      load();
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Workspace & Platform Settings"
          subtitle="Configure business workspace rules, complaint escalation SLAs, custom customer fields, branches, RBAC permission matrix, integrations, and billing."
          badge="Section 18, 19 & 24"
        />

        <ToastBanner
          message={banner.msg}
          tone={banner.tone}
          onDismiss={() => setBanner({ msg: "", tone: "success" })}
        />

        <div className="flex flex-wrap gap-2">
          {(
            [
              ["BUSINESS", "Business & SLAs", Sliders],
              ["BRANCHES", "Branches", Building2],
              ["USERS", "Users & RBAC", Shield],
              ["INTEGRATIONS", "Integrations", PlugZap],
              ["BILLING", "Plan & Invoices", CreditCard],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                tab === key
                  ? "bg-slate-900 text-white shadow-sm"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {label}
            </button>
          ))}
        </div>

        {!data ? (
          <div className="p-12 text-center text-sm text-slate-400">
            Loading settings...
          </div>
        ) : (
          <>
            {tab === "BUSINESS" && (
              <form
                onSubmit={saveBusiness}
                className="card-elevated p-6 space-y-5 text-sm"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Workspace Name
                    </label>
                    <input
                      value={bizForm.name}
                      onChange={(e) =>
                        setBizForm({ ...bizForm, name: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Industry
                    </label>
                    <input
                      value={bizForm.industry}
                      onChange={(e) =>
                        setBizForm({ ...bizForm, industry: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
                    />
                  </div>
                </div>

                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Complaint Escalation SLA Targets (Hours)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Critical SLA (hrs)
                      </label>
                      <input
                        type="number"
                        value={bizForm.slaHoursCritical}
                        onChange={(e) =>
                          setBizForm({
                            ...bizForm,
                            slaHoursCritical: Number(e.target.value),
                          })
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        High SLA (hrs)
                      </label>
                      <input
                        type="number"
                        value={bizForm.slaHoursHigh}
                        onChange={(e) =>
                          setBizForm({
                            ...bizForm,
                            slaHoursHigh: Number(e.target.value),
                          })
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Medium SLA (hrs)
                      </label>
                      <input
                        type="number"
                        value={bizForm.slaHoursMedium}
                        onChange={(e) =>
                          setBizForm({
                            ...bizForm,
                            slaHoursMedium: Number(e.target.value),
                          })
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Low SLA (hrs)
                      </label>
                      <input
                        type="number"
                        value={bizForm.slaHoursLow}
                        onChange={(e) =>
                          setBizForm({
                            ...bizForm,
                            slaHoursLow: Number(e.target.value),
                          })
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      WhatsApp Marketing Frequency Limit (Days)
                    </label>
                    <input
                      type="number"
                      value={bizForm.whatsappFrequencyLimitDays}
                      onChange={(e) =>
                        setBizForm({
                          ...bizForm,
                          whatsappFrequencyLimitDays: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
                    />
                  </div>
                  <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 pt-4">
                    <input
                      type="checkbox"
                      checked={bizForm.socialPublishingPilot}
                      onChange={(e) =>
                        setBizForm({
                          ...bizForm,
                          socialPublishingPilot: e.target.checked,
                        })
                      }
                    />
                    Enable Phase 3 Social Publishing Pilot (Section 15)
                  </label>
                </div>

                {/* Business-specific Custom Customer Fields */}
                <div className="pt-3 border-t border-slate-100 space-y-2.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Business-Specific Customer Custom Fields
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {customFields.map((cf, idx) => (
                      <span
                        key={cf.key}
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-semibold text-slate-700"
                      >
                        {cf.label}{" "}
                        <span className="font-mono text-slate-400">({cf.key})</span>
                        <button
                          type="button"
                          onClick={() =>
                            setCustomFields(customFields.filter((_, i) => i !== idx))
                          }
                          className="text-rose-600 font-bold"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2 max-w-md">
                    <input
                      value={newFieldLabel}
                      onChange={(e) => setNewFieldLabel(e.target.value)}
                      placeholder="Add custom field (e.g. Skin Sensitivity)"
                      className="flex-1 px-3 py-1.5 border border-slate-300 rounded-xl text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newFieldLabel.trim()) return;
                        const key = newFieldLabel
                          .trim()
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, "_");
                        setCustomFields([
                          ...customFields,
                          { key, label: newFieldLabel.trim(), type: "text" },
                        ]);
                        setNewFieldLabel("");
                      }}
                      className="px-3 py-1.5 bg-slate-100 text-slate-800 rounded-xl text-xs font-semibold hover:bg-slate-200"
                    >
                      Add Field
                    </button>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700"
                  >
                    Save Workspace Settings
                  </button>
                </div>
              </form>
            )}

            {tab === "BRANCHES" && (
              <div className="space-y-4">
                <div className="flex justify-end">
                  <button
                    onClick={() => setShowBranchModal(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold"
                  >
                    <Plus className="w-4 h-4" /> Add Branch
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {data.branches.map((b) => (
                    <div key={b.id} className="card-elevated p-5 space-y-2 text-xs">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="text-sm font-bold text-slate-900">
                            {b.name}
                          </div>
                          <div className="font-mono text-slate-400">{b.code}</div>
                        </div>
                        <StatusBadge label="Active" variant="success" />
                      </div>
                      <div className="text-slate-600">{b.address}</div>
                      <div className="text-slate-500">{b.phone}</div>
                      <div className="flex gap-2 pt-2">
                        <StatusBadge
                          label={b.googleConnected ? "Google Linked" : "Google Off"}
                          variant={b.googleConnected ? "info" : "neutral"}
                        />
                        <StatusBadge
                          label={b.fbConnected ? "FB Linked" : "FB Off"}
                          variant={b.fbConnected ? "sky" : "neutral"}
                        />
                        <StatusBadge
                          label={b.igConnected ? "IG Linked" : "IG Off"}
                          variant={b.igConnected ? "purple" : "neutral"}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === "USERS" && (
              <div className="space-y-5">
                <div className="flex justify-end">
                  <button
                    onClick={() => setShowUserModal(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold"
                  >
                    <Plus className="w-4 h-4" /> Add Team Member
                  </button>
                </div>

                <div className="card-elevated overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-slate-500 text-[11px] uppercase border-b border-slate-200">
                      <tr>
                        <th className="p-3.5">User</th>
                        <th className="p-3.5">Branch</th>
                        <th className="p-3.5">Role</th>
                        <th className="p-3.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {data.users.map((u) => (
                        <tr key={u.id}>
                          <td className="p-3.5">
                            <div className="font-bold text-slate-900">{u.name}</div>
                            <div className="text-slate-500">
                              {u.email} • {u.title}
                            </div>
                          </td>
                          <td className="p-3.5 text-slate-600">
                            {u.branch?.name || "All Workspace Branches"}
                          </td>
                          <td className="p-3.5">
                            <select
                              value={u.role}
                              onChange={(e) =>
                                updateUserRole(u.id, e.target.value, u.isActive)
                              }
                              className="px-2.5 py-1 border border-slate-200 rounded-lg bg-white font-semibold"
                            >
                              <option value="OWNER_GM">OWNER_GM</option>
                              <option value="BRANCH_MANAGER">BRANCH_MANAGER</option>
                              <option value="STAFF">STAFF</option>
                              <option value="IGHNA_ADMIN">IGHNA_ADMIN</option>
                            </select>
                          </td>
                          <td className="p-3.5">
                            <button
                              onClick={() =>
                                updateUserRole(u.id, u.role, !u.isActive)
                              }
                            >
                              <StatusBadge
                                label={u.isActive ? "Active" : "Disabled"}
                                variant={u.isActive ? "success" : "danger"}
                              />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* RBAC Matrix Reference */}
                <div className="card-elevated p-5 overflow-x-auto">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                    Role Permission Matrix (Section 18 & 24)
                  </div>
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="p-2.5">Permission</th>
                        {Object.keys(data.defaultRolePermissions).map((r) => (
                          <th key={r} className="p-2.5">
                            {r}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {Object.keys(
                        data.defaultRolePermissions.OWNER_GM || {}
                      ).map((perm) => (
                        <tr key={perm}>
                          <td className="p-2.5 font-mono text-slate-700">{perm}</td>
                          {Object.keys(data.defaultRolePermissions).map((r) => (
                            <td key={r} className="p-2.5">
                              {data.defaultRolePermissions[r][perm] ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                              ) : (
                                <span className="text-slate-300">—</span>
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === "INTEGRATIONS" && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  {
                    name: "WhatsApp Cloud API",
                    configured: data.integrationStatus.whatsappConfigured,
                    desc: "Consent-aware bill, feedback, birthday & campaign delivery",
                  },
                  {
                    name: "Google Places / Business Profile",
                    configured: data.integrationStatus.googleConfigured,
                    desc: "Branch rating & paginated public review sync",
                  },
                  {
                    name: "Meta Graph (FB & IG)",
                    configured: data.integrationStatus.metaConfigured,
                    desc: "Facebook Page & Instagram Pro comments & post metrics",
                  },
                  {
                    name: "OpenAI Feedback Analyzer",
                    configured: data.integrationStatus.openaiConfigured,
                    desc: "Sentiment, topic extraction & multilingual reply drafting",
                  },
                  {
                    name: "Stripe Payment Provider",
                    configured: data.integrationStatus.stripeConfigured,
                    desc: "POS payment links & checkout settlement",
                  },
                ].map((intg) => (
                  <div key={intg.name} className="card-elevated p-5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 text-sm">
                        {intg.name}
                      </span>
                      <StatusBadge
                        label={
                          intg.configured
                            ? "Live Key Configured"
                            : "Simulator Active"
                        }
                        variant={intg.configured ? "success" : "info"}
                      />
                    </div>
                    <p className="text-xs text-slate-500">{intg.desc}</p>
                    <div className="text-[11px] font-mono text-slate-400">
                      Runtime Mode: {data.integrationStatus.mode}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === "BILLING" && data.business && (
              <div className="space-y-5">
                <div className="card-elevated p-5 grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div>
                    <div className="text-xs text-slate-400 font-bold uppercase">
                      Subscription Plan
                    </div>
                    <div className="text-xl font-extrabold text-slate-900 mt-1">
                      {data.business.planName} • ${data.business.monthlyPrice}/mo
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      Status: {data.business.subscriptionStatus} • Renews{" "}
                      {new Date(data.business.renewalDate).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between font-semibold">
                      <span>AI Token Usage</span>
                      <span>
                        {data.business.aiTokensUsed.toLocaleString()} /{" "}
                        {data.business.aiTokenLimit.toLocaleString()}
                      </span>
                    </div>
                    <ProgressBar
                      value={data.business.aiTokensUsed}
                      max={data.business.aiTokenLimit}
                    />
                    <div className="flex justify-between font-semibold pt-2">
                      <span>Message Quota</span>
                      <span>
                        {data.business.messagesUsed.toLocaleString()} /{" "}
                        {data.business.messageLimit.toLocaleString()}
                      </span>
                    </div>
                    <ProgressBar
                      value={data.business.messagesUsed}
                      max={data.business.messageLimit}
                      colorClass="bg-emerald-500"
                    />
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between font-semibold">
                      <span>Storage Used</span>
                      <span>
                        {data.business.storageUsedMb.toFixed(1)} MB /{" "}
                        {data.business.storageLimitMb} MB
                      </span>
                    </div>
                    <ProgressBar
                      value={data.business.storageUsedMb}
                      max={data.business.storageLimitMb}
                      colorClass="bg-sky-500"
                    />
                  </div>
                </div>

                <div className="card-elevated overflow-x-auto">
                  <div className="p-4 border-b border-slate-100 font-bold text-sm text-slate-900">
                    Platform Invoices
                  </div>
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-500 uppercase border-b border-slate-200">
                      <tr>
                        <th className="p-3.5">Invoice #</th>
                        <th className="p-3.5">Billing Period</th>
                        <th className="p-3.5">Amount</th>
                        <th className="p-3.5">Due Date</th>
                        <th className="p-3.5">Status</th>
                        <th className="p-3.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.invoices.map((inv) => (
                        <tr key={inv.id}>
                          <td className="p-3.5 font-mono font-bold text-slate-900">
                            {inv.invoiceNumber}
                          </td>
                          <td className="p-3.5">{inv.billingPeriod}</td>
                          <td className="p-3.5 font-bold">${inv.amount}</td>
                          <td className="p-3.5">
                            {new Date(inv.dueDate).toLocaleDateString()}
                          </td>
                          <td className="p-3.5">
                            <StatusBadge
                              label={inv.status}
                              variant={
                                inv.status === "PAID" ? "success" : "warning"
                              }
                            />
                          </td>
                          <td className="p-3.5 text-right">
                            {inv.status !== "PAID" &&
                              data.allBusinesses.length > 0 && (
                                <button
                                  onClick={() => markInvoicePaid(inv.id)}
                                  className="px-3 py-1 bg-emerald-600 text-white rounded-lg font-semibold"
                                >
                                  Mark Paid
                                </button>
                              )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Add Branch Modal */}
      <Modal
        open={showBranchModal}
        onClose={() => setShowBranchModal(false)}
        title="Add Branch"
      >
        <form onSubmit={createBranch} className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Branch Name *</label>
              <input
                required
                value={branchForm.name}
                onChange={(e) =>
                  setBranchForm({ ...branchForm, name: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Branch Code *</label>
              <input
                required
                value={branchForm.code}
                onChange={(e) =>
                  setBranchForm({ ...branchForm, code: e.target.value })
                }
                placeholder="LG-JBR"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-mono"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Address</label>
            <input
              value={branchForm.address}
              onChange={(e) =>
                setBranchForm({ ...branchForm, address: e.target.value })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Phone</label>
            <input
              value={branchForm.phone}
              onChange={(e) =>
                setBranchForm({ ...branchForm, phone: e.target.value })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowBranchModal(false)}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold"
            >
              Create Branch
            </button>
          </div>
        </form>
      </Modal>

      {/* Add User Modal */}
      <Modal
        open={showUserModal}
        onClose={() => setShowUserModal(false)}
        title="Add Team Member"
      >
        <form onSubmit={createUser} className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Full Name *</label>
              <input
                required
                value={userForm.name}
                onChange={(e) =>
                  setUserForm({ ...userForm, name: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Email *</label>
              <input
                type="email"
                required
                value={userForm.email}
                onChange={(e) =>
                  setUserForm({ ...userForm, email: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Role</label>
              <select
                value={userForm.role}
                onChange={(e) =>
                  setUserForm({ ...userForm, role: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
              >
                <option value="STAFF">STAFF</option>
                <option value="BRANCH_MANAGER">BRANCH_MANAGER</option>
                <option value="OWNER_GM">OWNER_GM</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Title</label>
              <input
                value={userForm.title}
                onChange={(e) =>
                  setUserForm({ ...userForm, title: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Assigned Branch</label>
            <select
              value={userForm.branchId}
              onChange={(e) =>
                setUserForm({ ...userForm, branchId: e.target.value })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
            >
              <option value="">All Branches</option>
              {data?.branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowUserModal(false)}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold"
            >
              Create User
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
