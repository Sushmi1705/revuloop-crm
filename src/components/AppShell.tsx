"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  Receipt,
  MessageSquareHeart,
  AlertTriangle,
  CheckSquare,
  MessageCircle,
  Star,
  Share2,
  Megaphone,
  UserCheck,
  Scissors,
  BarChart3,
  Settings,
  Award,
  CalendarClock,
  TicketPercent,
  CreditCard,
  MonitorSmartphone,
  Bell,
  ShieldCheck,
  LogIn,
  ChevronDown,
  Menu,
  X,
  Sparkles,
  PlusCircle,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  ArrowRight,
} from "lucide-react";

export interface SessionInfo {
  user: {
    id: string;
    name: string;
    email: string;
    role: "IGHNA_ADMIN" | "OWNER_GM" | "BRANCH_MANAGER" | "STAFF";
    title: string;
    businessId: string | null;
    branchId: string | null;
  } | null;
  business: {
    id: string;
    name: string;
    planName: string;
    branches: Array<{ id: string; name: string; code: string }>;
  } | null;
  demoUsers: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    title: string;
    business?: { name: string } | null;
    branch?: { name: string } | null;
  }>;
}

const CORE_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/visits", label: "Visits", icon: CalendarCheck },
  { href: "/pos", label: "POS Bills", icon: Receipt },
  { href: "/feedback", label: "Private Feedback", icon: MessageSquareHeart },
  { href: "/complaints", label: "Complaints", icon: AlertTriangle },
  { href: "/follow-ups", label: "Follow-ups", icon: CheckSquare },
  { href: "/whatsapp", label: "WhatsApp", icon: MessageCircle },
];

const ENGAGEMENT_NAV = [
  { href: "/google-reviews", label: "Google Reviews", icon: Star },
  { href: "/social", label: "Social (FB & IG)", icon: Share2 },
  { href: "/campaigns", label: "Campaigns", icon: Megaphone },
  { href: "/staff", label: "Staff Performance", icon: UserCheck },
  { href: "/services", label: "Services", icon: Scissors },
  { href: "/reports", label: "Reports", icon: BarChart3 },
];

const EXTENSION_NAV = [
  { href: "/loyalty", label: "Loyalty", icon: Award },
  { href: "/bookings", label: "Bookings", icon: CalendarClock },
  { href: "/coupons", label: "Coupons", icon: TicketPercent },
  { href: "/payments", label: "Payments", icon: CreditCard },
  { href: "/kiosk", label: "Kiosk Mode", icon: MonitorSmartphone },
  { href: "/settings", label: "Settings", icon: Settings },
];

const ALL_NAV = [...CORE_NAV, ...ENGAGEMENT_NAV, ...EXTENSION_NAV];

const ROLE_BADGE_COLORS: Record<string, string> = {
  IGHNA_ADMIN: "bg-purple-50 text-purple-700 border-purple-200",
  OWNER_GM: "bg-indigo-50 text-indigo-700 border-indigo-200",
  BRANCH_MANAGER: "bg-emerald-50 text-emerald-700 border-emerald-200",
  STAFF: "bg-amber-50 text-amber-700 border-amber-200",
};

function getInitials(name?: string) {
  if (!name) return "RL";
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function RevuLoopLogoMark() {
  return (
    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-sky-500 to-emerald-400 p-[1.5px] shadow-lg shadow-indigo-950/60 shrink-0">
      <div className="w-full h-full rounded-[10px] bg-[#0B1020] flex items-center justify-center">
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
          <path
            d="M12 4a8 8 0 0 1 7.4 5M19.4 9h-3.4M19.4 9V5.6"
            stroke="#38BDF8"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M12 20a8 8 0 0 1-7.4-5M4.6 15H8M4.6 15v3.4"
            stroke="#34D399"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12" r="2.3" fill="#818CF8" />
        </svg>
      </div>
    </div>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [integrationMode, setIntegrationMode] = useState<string>("SIMULATOR");
  const [notifications, setNotifications] = useState<
    Array<{
      id: string;
      title: string;
      message: string;
      linkUrl: string | null;
      isRead: boolean;
    }>
  >([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  // Command Palette (Ctrl/Cmd + K)
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [cmdCustomers, setCmdCustomers] = useState<
    Array<{ id: string; name: string; customerCode: string; mobile: string }>
  >([]);

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("demo123");
  const [loginError, setLoginError] = useState("");

  async function loadSession() {
    const res = await fetch("/api/auth/session", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setSession(data);
    }
    const setRes = await fetch("/api/settings", { cache: "no-store" });
    if (setRes.ok) {
      const sData = await setRes.json();
      setNotifications(sData.notifications || []);
      if (sData.integrationStatus?.mode) {
        setIntegrationMode(sData.integrationStatus.mode);
      }
    }
  }

  useEffect(() => {
    loadSession();
  }, [pathname]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
      if (e.key === "Escape") {
        setCmdOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!cmdOpen) return;
    const timer = setTimeout(async () => {
      const q = cmdQuery.trim();
      const res = await fetch(
        `/api/customers${q ? `?q=${encodeURIComponent(q)}` : ""}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const d = await res.json();
        setCmdCustomers((d.customers || []).slice(0, 5));
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [cmdOpen, cmdQuery]);

  async function switchDemoUser(userId: string) {
    await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ switchUserId: userId }),
    });
    setShowRoleMenu(false);
    window.location.reload();
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    const res = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: loginEmail, password: loginPassword }),
    });
    if (!res.ok) {
      const err = await res.json();
      setLoginError(err.error || "Login failed");
      return;
    }
    setShowLoginModal(false);
    window.location.reload();
  }

  async function markAllRead() {
    await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "MARK_NOTIFICATIONS_READ" }),
    });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const currentNav = ALL_NAV.find(
    (item) =>
      pathname === item.href ||
      (item.href !== "/dashboard" && pathname.startsWith(item.href + "/"))
  );

  const filteredNav = cmdQuery.trim()
    ? ALL_NAV.filter((n) =>
        n.label.toLowerCase().includes(cmdQuery.trim().toLowerCase())
      )
    : ALL_NAV.slice(0, 8);

  const NavGroup = ({
    title,
    items,
  }: {
    title: string;
    items: typeof CORE_NAV;
  }) => (
    <div className="mb-5">
      {!collapsed && (
        <div className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-500">
          {title}
        </div>
      )}
      <div className="space-y-0.5">
        {items.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href + "/"));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : undefined}
              onClick={() => setMobileOpen(false)}
              className={`group relative flex items-center ${
                collapsed ? "justify-center px-2" : "gap-2.5 px-3"
              } py-2 rounded-xl text-[13px] font-medium transition-all ${
                active
                  ? "bg-white/[0.10] text-white shadow-sm ring-1 ring-white/[0.14]"
                  : "text-slate-400 hover:bg-white/[0.05] hover:text-slate-100"
              }`}
            >
              {active && (
                <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-gradient-to-b from-sky-400 to-emerald-400 shadow-[0_0_10px_rgba(56,189,248,0.8)]" />
              )}
              <Icon
                className={`w-4 h-4 shrink-0 transition-colors ${
                  active
                    ? "text-sky-300"
                    : "text-slate-400 group-hover:text-sky-300"
                }`}
              />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex">
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/60 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 ${
          collapsed ? "w-[74px]" : "w-64"
        } bg-[#090D16] text-slate-200 border-r border-white/[0.08] flex flex-col transition-all duration-200 lg:translate-x-0 lg:sticky lg:top-0 lg:h-screen ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{
          backgroundImage:
            "radial-gradient(circle at 18% 0%, rgba(79,70,229,0.20), transparent 42%), radial-gradient(circle at 85% 96%, rgba(16,185,129,0.12), transparent 38%)",
        }}
      >
        <div className="h-16 px-3.5 border-b border-white/[0.08] flex items-center justify-between shrink-0">
          <Link href="/dashboard" className="flex items-center gap-2.5 min-w-0">
            <RevuLoopLogoMark />
            {!collapsed && (
              <div className="min-w-0">
                <div className="font-extrabold text-white leading-none tracking-tight text-[15px]">
                  RevuLoop<span className="text-sky-400">.</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-1 truncate max-w-[140px]">
                  {session?.business?.name || "IGHNA Platform"}
                </div>
              </div>
            )}
          </Link>
          <button
            className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            onClick={() => setCollapsed((c) => !c)}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
          <button
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
            onClick={() => setMobileOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-4">
          <NavGroup title="Core CRM (Phase 1)" items={CORE_NAV} />
          <NavGroup title="Engagement (Phase 2)" items={ENGAGEMENT_NAV} />
          <NavGroup title="Extensions & Admin" items={EXTENSION_NAV} />
        </nav>

        {!collapsed && (
          <div className="p-3 border-t border-white/[0.08] bg-black/25 text-xs space-y-2 shrink-0">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Integration</span>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {integrationMode === "LIVE" ? "Live API" : "Live + Simulator"}
              </span>
            </div>
            {session?.business && (
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Workspace Plan</span>
                <span className="px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 font-semibold text-[10px]">
                  {session.business.planName}
                </span>
              </div>
            )}
          </div>
        )}
      </aside>

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="h-16 bg-white/80 backdrop-blur-xl border-b border-slate-200/80 px-4 lg:px-8 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5">
              <span className="text-sm font-bold text-slate-900">
                {currentNav?.label || "RevuLoop Workspace"}
              </span>
              <span className="hidden xl:inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 bg-slate-100/80 px-2.5 py-1 rounded-full border border-slate-200/70">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                Branch & Workspace RBAC
              </span>
            </div>

            {/* Quick Command Search Trigger */}
            <button
              onClick={() => setCmdOpen(true)}
              className="hidden md:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100/80 hover:bg-slate-200/70 border border-slate-200/80 text-xs text-slate-500 transition-colors ml-2"
            >
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <span>Quick jump or find customer...</span>
              <kbd className="px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-white border border-slate-200 rounded text-slate-500">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/visits"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-indigo-600 transition-colors shadow-sm"
            >
              <PlusCircle className="w-3.5 h-3.5 text-sky-300" />
              Record Visit
            </Link>

            <Link
              href="/kiosk"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200/70 text-xs font-semibold hover:bg-indigo-100 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Kiosk
            </Link>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowNotifs(!showNotifs);
                  setShowRoleMenu(false);
                }}
                className="relative p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition-colors"
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] flex items-center justify-center font-bold shadow-sm">
                    {unreadCount}
                  </span>
                )}
              </button>
              {showNotifs && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-2xl shadow-2xl p-3.5 z-50 animate-fade-in">
                  <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-slate-100">
                    <span className="text-xs font-bold text-slate-800">
                      Notifications ({unreadCount} unread)
                    </span>
                    <button
                      onClick={markAllRead}
                      className="text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-slate-400 py-6 text-center">
                        You are all caught up.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <Link
                          key={n.id}
                          href={n.linkUrl || "/dashboard"}
                          onClick={() => setShowNotifs(false)}
                          className={`block p-2.5 rounded-xl border text-xs transition-colors ${
                            n.isRead
                              ? "bg-white border-slate-100 text-slate-600 hover:bg-slate-50"
                              : "bg-indigo-50/70 border-indigo-100 text-slate-900 hover:bg-indigo-50"
                          }`}
                        >
                          <div className="font-semibold">{n.title}</div>
                          <div className="text-slate-500 mt-0.5 leading-relaxed">
                            {n.message}
                          </div>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Role Switcher */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowRoleMenu(!showRoleMenu);
                  setShowNotifs(false);
                }}
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm transition-colors"
              >
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-slate-900 via-indigo-700 to-sky-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                  {getInitials(session?.user?.name)}
                </div>
                <div className="text-left">
                  <div className="font-semibold text-slate-800 leading-tight text-xs">
                    {session?.user?.name || "Loading..."}
                  </div>
                  <div className="text-[10px] text-slate-500 leading-tight">
                    {session?.user?.title}
                  </div>
                </div>
                {session?.user?.role && (
                  <span
                    className={`hidden md:inline-block px-2 py-0.5 text-[10px] font-semibold rounded-full border ${
                      ROLE_BADGE_COLORS[session.user.role] || ""
                    }`}
                  >
                    {session.user.role}
                  </span>
                )}
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {showRoleMenu && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-2xl shadow-2xl p-2.5 z-50 animate-fade-in">
                  <div className="px-2 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Switch Role (Test RBAC & Scope)
                  </div>
                  <div className="space-y-1 max-h-72 overflow-y-auto">
                    {session?.demoUsers?.map((u) => (
                      <button
                        key={u.id}
                        onClick={() => switchDemoUser(u.id)}
                        className={`w-full text-left px-2.5 py-2 rounded-xl text-xs flex items-center justify-between transition-colors ${
                          u.id === session.user?.id
                            ? "bg-indigo-50 border border-indigo-200"
                            : "hover:bg-slate-50"
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <div className="font-semibold text-slate-800 truncate">
                            {u.name}
                          </div>
                          <div className="text-slate-500 truncate">
                            {u.title}
                            {u.branch?.name ? ` • ${u.branch.name}` : ""}
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border shrink-0 ${
                            ROLE_BADGE_COLORS[u.role] || ""
                          }`}
                        >
                          {u.role}
                        </span>
                      </button>
                    ))}
                  </div>
                  <div className="border-t border-slate-100 mt-2 pt-2">
                    <button
                      onClick={() => {
                        setShowRoleMenu(false);
                        setShowLoginModal(true);
                      }}
                      className="w-full flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors"
                    >
                      <LogIn className="w-3.5 h-3.5" /> Sign in with Email / Password
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-[1480px] w-full mx-auto animate-fade-in">
          {children}
        </main>
      </div>

      {/* Command Palette Modal */}
      {cmdOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-start justify-center pt-20 p-4 animate-fade-in"
          onClick={() => setCmdOpen(false)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-100">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Jump to module or search customers by name, mobile, ID..."
                className="flex-1 text-sm bg-transparent border-0 focus:ring-0"
              />
              <button
                onClick={() => setCmdOpen(false)}
                className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-500"
              >
                ESC
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto p-3 space-y-4">
              {cmdCustomers.length > 0 && (
                <div>
                  <div className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Customer 360° Matches
                  </div>
                  <div className="space-y-1">
                    {cmdCustomers.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => {
                          setCmdOpen(false);
                          router.push(`/customers/${c.id}`);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-indigo-50 text-left text-xs transition-colors"
                      >
                        <div>
                          <span className="font-bold text-slate-900">
                            {c.name}
                          </span>
                          <span className="font-mono text-slate-400 ml-2">
                            {c.customerCode}
                          </span>
                          <div className="text-slate-500">{c.mobile}</div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-indigo-500" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  CRM Modules
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {filteredNav.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.href}
                        onClick={() => {
                          setCmdOpen(false);
                          router.push(item.href);
                        }}
                        className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-slate-100 text-left text-xs font-medium text-slate-700"
                      >
                        <Icon className="w-3.5 h-3.5 text-indigo-600" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Email/Password Login Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">
                Sign In to RevuLoop CRM
              </h2>
              <button
                onClick={() => setShowLoginModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="owner@luxeglow.ae"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Password (demo123)
                </label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm"
                />
              </div>
              {loginError && (
                <div className="text-xs text-rose-600 bg-rose-50 border border-rose-200 p-2.5 rounded-xl">
                  {loginError}
                </div>
              )}
              <button
                type="submit"
                className="w-full py-2.5 bg-slate-900 text-white rounded-xl text-sm font-semibold hover:bg-indigo-600 shadow-sm transition-colors"
              >
                Sign In
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
