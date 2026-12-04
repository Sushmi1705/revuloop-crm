"use client";

import React from "react";
import { Star, X, CheckCircle2, AlertCircle } from "lucide-react";

export function PageHeader({
  title,
  subtitle,
  badge,
  actions,
}: {
  title: string;
  subtitle?: string;
  badge?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-4 border-b border-slate-200/75">
      <div className="space-y-1">
        {badge && (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-[0.12em] bg-indigo-50/90 text-indigo-700 border border-indigo-200/70">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
            {badge}
          </div>
        )}
        <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-slate-900 leading-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="text-[13px] text-slate-500 max-w-3xl leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
}

const TONE_MAP = {
  indigo: {
    iconBg: "bg-indigo-50 text-indigo-600 ring-indigo-200/70",
    glow: "from-indigo-500/15 via-violet-500/5 to-transparent",
    accent: "from-indigo-500 to-violet-500",
    border: "hover:border-indigo-300/80",
  },
  emerald: {
    iconBg: "bg-emerald-50 text-emerald-600 ring-emerald-200/70",
    glow: "from-emerald-500/15 via-teal-500/5 to-transparent",
    accent: "from-emerald-500 to-teal-500",
    border: "hover:border-emerald-300/80",
  },
  amber: {
    iconBg: "bg-amber-50 text-amber-600 ring-amber-200/70",
    glow: "from-amber-400/15 via-orange-400/5 to-transparent",
    accent: "from-amber-400 to-orange-500",
    border: "hover:border-amber-300/80",
  },
  rose: {
    iconBg: "bg-rose-50 text-rose-600 ring-rose-200/70",
    glow: "from-rose-500/15 via-pink-500/5 to-transparent",
    accent: "from-rose-500 to-pink-500",
    border: "hover:border-rose-300/80",
  },
  purple: {
    iconBg: "bg-purple-50 text-purple-600 ring-purple-200/70",
    glow: "from-purple-500/15 via-fuchsia-500/5 to-transparent",
    accent: "from-purple-500 to-fuchsia-500",
    border: "hover:border-purple-300/80",
  },
  sky: {
    iconBg: "bg-sky-50 text-sky-600 ring-sky-200/70",
    glow: "from-sky-500/15 via-cyan-500/5 to-transparent",
    accent: "from-sky-500 to-cyan-500",
    border: "hover:border-sky-300/80",
  },
  slate: {
    iconBg: "bg-slate-100 text-slate-700 ring-slate-200",
    glow: "from-slate-400/10 to-transparent",
    accent: "from-slate-500 to-slate-700",
    border: "hover:border-slate-300",
  },
};

export function StatCard({
  label,
  value,
  subtext,
  icon: Icon,
  tone = "indigo",
}: {
  label: string;
  value: React.ReactNode;
  subtext?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  tone?: keyof typeof TONE_MAP;
}) {
  const styles = TONE_MAP[tone];
  return (
    <div
      className={`group relative overflow-hidden bg-white rounded-2xl border border-slate-200/85 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_8px_24px_-4px_rgba(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${styles.border}`}
    >
      <div
        className={`pointer-events-none absolute -right-6 -top-6 w-28 h-28 rounded-full bg-gradient-to-br ${styles.glow} blur-md opacity-70 group-hover:opacity-100 transition-opacity`}
      />
      <div
        className={`absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${styles.accent} opacity-75 group-hover:opacity-100 transition-opacity`}
      />
      <div className="relative flex items-start justify-between gap-3">
        <div className="text-[11px] font-bold uppercase tracking-[0.09em] text-slate-400">
          {label}
        </div>
        {Icon && (
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center ring-1 shrink-0 transition-transform duration-200 group-hover:scale-105 ${styles.iconBg}`}
          >
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <div className="relative mt-2.5 text-2xl font-extrabold text-slate-900 tabular-nums tracking-tight">
        {value}
      </div>
      {subtext && <div className="relative mt-2 text-xs text-slate-500">{subtext}</div>}
    </div>
  );
}

const BADGE_VARIANTS = {
  success: "bg-emerald-50/90 text-emerald-700 border-emerald-200/90",
  warning: "bg-amber-50/90 text-amber-700 border-amber-200/90",
  danger: "bg-rose-50/90 text-rose-700 border-rose-200/90",
  info: "bg-indigo-50/90 text-indigo-700 border-indigo-200/90",
  sky: "bg-sky-50/90 text-sky-700 border-sky-200/90",
  purple: "bg-purple-50/90 text-purple-700 border-purple-200/90",
  neutral: "bg-slate-100/90 text-slate-700 border-slate-200/90",
};

const DOT_VARIANTS = {
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  danger: "bg-rose-500",
  info: "bg-indigo-500",
  sky: "bg-sky-500",
  purple: "bg-purple-500",
  neutral: "bg-slate-400",
};

export function StatusBadge({
  label,
  variant = "neutral",
  dot = true,
}: {
  label: string;
  variant?: keyof typeof BADGE_VARIANTS;
  dot?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${BADGE_VARIANTS[variant]}`}
    >
      {dot && (
        <span className={`w-1.5 h-1.5 rounded-full ${DOT_VARIANTS[variant]}`} />
      )}
      {label}
    </span>
  );
}

export function StarDisplay({
  rating,
  showNoData = true,
}: {
  rating: number | null;
  showNoData?: boolean;
}) {
  if (rating === null || rating === undefined) {
    return (
      <span className="text-xs font-medium text-slate-400 italic">
        {showNoData ? "No data" : "—"}
      </span>
    );
  }
  const rounded = Math.round(rating);
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="inline-flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <Star
            key={n}
            className={`w-3.5 h-3.5 ${
              n <= rounded
                ? "text-amber-400 fill-amber-400"
                : "text-slate-200 fill-slate-200"
            }`}
          />
        ))}
      </span>
      <span className="text-xs font-bold text-slate-800 tabular-nums">
        {rating.toFixed(1)}
      </span>
    </span>
  );
}

export function RingGauge({
  value,
  max = 100,
  label,
  sublabel,
  color = "#4f46e5",
  size = 86,
}: {
  value: number;
  max?: number;
  label: string;
  sublabel?: string;
  color?: string;
  size?: number;
}) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  const strokeWidth = 7;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90 drop-shadow-sm">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#e2e8f0"
            strokeWidth={strokeWidth}
            fill="none"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            fill="none"
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-sm font-extrabold text-slate-900 tabular-nums">
            {label}
          </span>
        </div>
      </div>
      {sublabel && (
        <span className="mt-1.5 text-[11px] font-semibold text-slate-500">
          {sublabel}
        </span>
      )}
    </div>
  );
}

export function ProgressBar({
  value,
  max,
  colorClass = "bg-indigo-600",
  heightClass = "h-2",
}: {
  value: number;
  max: number;
  colorClass?: string;
  heightClass?: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div className={`w-full bg-slate-100 rounded-full overflow-hidden ${heightClass}`}>
      <div
        className={`${heightClass} rounded-full transition-all duration-500 ${colorClass}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function AvatarInitials({
  name,
  tone = "indigo",
  size = "md",
}: {
  name: string;
  tone?: "indigo" | "emerald" | "amber" | "rose" | "sky";
  size?: "sm" | "md" | "lg";
}) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const toneCls = {
    indigo: "from-indigo-500 to-violet-600 text-white",
    emerald: "from-emerald-500 to-teal-600 text-white",
    amber: "from-amber-400 to-orange-500 text-white",
    rose: "from-rose-500 to-pink-600 text-white",
    sky: "from-sky-500 to-indigo-600 text-white",
  }[tone];
  const sizeCls = {
    sm: "w-7 h-7 text-[10px] rounded-lg",
    md: "w-9 h-9 text-xs rounded-xl",
    lg: "w-12 h-12 text-sm rounded-2xl",
  }[size];
  return (
    <div
      className={`bg-gradient-to-br ${toneCls} ${sizeCls} font-extrabold flex items-center justify-center shrink-0 shadow-sm`}
    >
      {initials || "RL"}
    </div>
  );
}

export function ToastBanner({
  message,
  tone = "success",
  onDismiss,
}: {
  message: string;
  tone?: "success" | "error" | "info";
  onDismiss: () => void;
}) {
  if (!message) return null;
  const cls =
    tone === "error"
      ? "bg-rose-50 border-rose-200 text-rose-800"
      : tone === "info"
        ? "bg-indigo-50 border-indigo-200 text-indigo-800"
        : "bg-emerald-50 border-emerald-200 text-emerald-800";
  return (
    <div
      className={`p-3.5 rounded-xl border text-xs font-medium flex items-center justify-between gap-3 shadow-sm animate-fade-in ${cls}`}
    >
      <span className="flex items-center gap-2">
        {tone === "error" ? (
          <AlertCircle className="w-4 h-4 shrink-0" />
        ) : (
          <CheckCircle2 className="w-4 h-4 shrink-0" />
        )}
        {message}
      </span>
      <button
        onClick={onDismiss}
        className="p-1 rounded-lg hover:bg-black/5 transition-colors shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = "max-w-lg",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div
        className={`bg-white rounded-2xl border border-slate-200 ${maxWidth} w-full p-6 shadow-2xl max-h-[92vh] overflow-y-auto`}
      >
        <div className="flex items-start justify-between gap-4 pb-4 mb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{title}</h2>
            {subtitle && (
              <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center">
      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-slate-100 to-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-3 border border-slate-200/70">
        <Icon className="w-5 h-5" />
      </div>
      <div className="text-sm font-bold text-slate-800">{title}</div>
      <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
