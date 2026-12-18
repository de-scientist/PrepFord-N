"use client";

import React, { useState } from "react";
import { CheckCircle2, HelpCircle, Send } from "lucide-react";
import { getFrontendDataService, pathwayFromSlug } from "@/lib/frontend-data/service";
import type { FrontendSupportTicket, PathwaySlug } from "@/lib/frontend-data/types";
import { DevSimulationBanner } from "@/components/ui/state-views";
import { SupportMessagingView } from "@/components/support/SupportMessagingView";

const FAQS = [
  {
    q: "What is the difference between CAT, RAT, and StandAlone assessments?",
    a: "CAT simulates forward-only adaptive difficulty progression; RAT is a fixed-length timed readiness evaluation scored on a 4-tier scale; StandAlone lets you freely navigate Subject or Client Need drills in Tutor or Assessment mode.",
  },
  {
    q: "How are NCLEX-RN and NCLEX-PN pathways kept distinct?",
    a: "NCLEX-RN uses the 6-step NCSBN CJMM and RN Client Needs (MOC, PHA, PPT, etc.), while NCLEX-PN uses the 4-step PN Procedural Care framework and PN Client Needs (COC, PHT, PPA, etc.).",
  },
  {
    q: "How can I contact PrepFord support?",
    a: "Use the messaging inbox below to submit questions about your account, study materials, or technical issues.",
  },
];

export function SupportFeedbackWorkspace({ pathwaySlug }: { pathwaySlug: PathwaySlug }) {
  const isSimulated = getFrontendDataService().isSimulated;
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState<FrontendSupportTicket["category"]>("feedback");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState<FrontendSupportTicket | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (subject.trim().length < 4 || message.trim().length < 10) {
      setError("Please enter a subject (4+ chars) and a detailed message (10+ chars).");
      return;
    }
    setError(null);
    try {
      const ticket = await getFrontendDataService().submitSupportTicket({
        subject,
        category,
        message,
      });
      setSubmitted(ticket);
      setSubject("");
      setMessage("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to submit support ticket.");
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6">
      <DevSimulationBanner
        title="Learner Support & Feedback (Local Preview)"
        description="Submissions validate locally in development preview without contacting an external server."
      />

      <header>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
          <HelpCircle className="h-3.5 w-3.5" />
          {pathwaySlug === "nclex-rn" ? "NCLEX-RN" : "NCLEX-PN"} Support Center
        </span>
        <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
          Learner Support & Full Messaging Inbox
        </h1>
      </header>

      <SupportMessagingView pathway={pathwayFromSlug(pathwaySlug)} variant="inbox" />

      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Submit a Ticket or Question Feedback
          </h2>

          {submitted && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-bold">
                  {isSimulated ? "Simulated Ticket Recorded" : "Support Ticket Recorded"} ({submitted.id})
                </p>
                <p>Subject: {submitted.subject}</p>
              </div>
            </div>
          )}

          {error && (
            <p role="alert" className="text-xs font-semibold text-rose-600">
              {error}
            </p>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as FrontendSupportTicket["category"])}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="feedback">Product / UX Feedback</option>
              <option value="content">Clinical Question / Rationale Review</option>
              <option value="technical">Technical Issue</option>
              <option value="billing">Subscription & Billing Inquiry</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Subject
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Brief summary of your question or feedback"
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Message
            </label>
            <textarea
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Provide details so our clinical educators or engineering team can assist..."
              className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-[#142B4A] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1e3d68] dark:bg-teal-600"
          >
            <Send className="h-3.5 w-3.5" />
            Submit Feedback (Dev Mode)
          </button>
        </form>

        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Frequently Asked Questions
          </h2>
          {FAQS.map((item) => (
            <details
              key={item.q}
              className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800"
            >
              <summary className="cursor-pointer text-xs font-bold text-slate-900 dark:text-white">
                {item.q}
              </summary>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </div>
    </div>
  );
}
