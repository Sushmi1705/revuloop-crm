"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Star, CheckCircle2, Sparkles, ShieldCheck } from "lucide-react";

interface PublicFeedbackInfo {
  id: string;
  token: string;
  status: string;
  staffRating: number | null;
  serviceRating: number | null;
  comment: string | null;
  business: { name: string };
  branch: { name: string; address: string };
  customer: { name: string };
  staff: { name: string; title: string };
  service: { name: string };
  visit: { visitCode: string; visitDate: string };
}

export default function PublicFeedbackFormPage() {
  const params = useParams<{ token: string }>();
  const [info, setInfo] = useState<PublicFeedbackInfo | null>(null);
  const [staffRating, setStaffRating] = useState(5);
  const [serviceRating, setServiceRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState<{
    ai?: { sentiment: string; topic: string; draftReply: string };
    createdComplaint?: { ticketNumber: string } | null;
  } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/feedback/public/${params.token}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject("Not found")))
      .then((d) => setInfo(d.feedback))
      .catch(() => setError("Invalid or expired private feedback link."));
  }, [params.token]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/feedback/public/${params.token}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ staffRating, serviceRating, comment }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not submit feedback");
      return;
    }
    setSubmitted(data);
  }

  const StarPicker = ({
    label,
    value,
    onChange,
  }: {
    label: string;
    value: number;
    onChange: (n: number) => void;
  }) => (
    <div className="space-y-2">
      <div className="text-sm font-bold text-slate-800">{label}</div>
      <div className="flex gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            type="button"
            key={n}
            onClick={() => onChange(n)}
            className={`flex-1 py-2.5 rounded-xl border flex items-center justify-center transition-all ${
              n <= value
                ? "bg-amber-50 border-amber-300 text-amber-500 shadow-sm"
                : "bg-slate-50 border-slate-200 text-slate-300 hover:border-slate-300"
            }`}
          >
            <Star className="w-6 h-6 fill-current" />
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-[#0f172a] to-indigo-950 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200/80 shadow-2xl p-7 space-y-5 animate-fade-in">
        {error ? (
          <div className="text-center text-rose-600 text-sm py-8">{error}</div>
        ) : !info ? (
          <div className="text-center text-slate-400 text-sm py-8">Loading...</div>
        ) : submitted ? (
          <div className="space-y-4 text-center py-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h1 className="text-xl font-extrabold text-slate-900">
              Thank you, {info.customer.name}!
            </h1>
            <p className="text-sm text-slate-600">
              Your private feedback for <strong>{info.service.name}</strong> has
              been recorded.
            </p>
            {submitted.ai && (
              <div className="text-left p-4 rounded-2xl bg-indigo-50 border border-indigo-100 text-xs space-y-1.5">
                <div className="font-bold text-indigo-900 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> CRM AI Analysis Triggered
                </div>
                <div>
                  Sentiment: <strong>{submitted.ai.sentiment}</strong>
                </div>
                <div>
                  Topic: <strong>{submitted.ai.topic}</strong>
                </div>
                {submitted.createdComplaint && (
                  <div className="text-rose-700 font-bold pt-1">
                    Service Recovery Ticket Auto-Created:{" "}
                    {submitted.createdComplaint.ticketNumber}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="border-b border-slate-100 pb-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                  {info.business.name} • {info.branch.name}
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                  <ShieldCheck className="w-3 h-3 text-emerald-600" /> Private
                </span>
              </div>
              <h1 className="text-xl font-extrabold text-slate-900 mt-2">
                How was your visit, {info.customer.name}?
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                {info.service.name} with {info.staff.name} (
                <span className="font-mono">{info.visit.visitCode}</span>)
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <StarPicker
                label={`1. Staff Rating (${info.staff.name})`}
                value={staffRating}
                onChange={setStaffRating}
              />
              <StarPicker
                label={`2. Service Rating (${info.service.name})`}
                value={serviceRating}
                onChange={setServiceRating}
              />
              <div>
                <label className="block text-sm font-bold text-slate-800 mb-1.5">
                  3. Additional Comments (Optional)
                </label>
                <textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Tell us what went well or what we can improve..."
                  className="w-full p-3 border border-slate-300 rounded-xl text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 bg-gradient-to-r from-indigo-600 to-sky-600 text-white rounded-xl font-bold text-sm hover:opacity-95 shadow-md"
              >
                Submit Private Feedback
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
