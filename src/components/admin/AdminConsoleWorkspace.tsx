"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Activity,
  BookOpen,
  CreditCard,
  FileText,
  Plus,
  Shield,
  Users,
} from "lucide-react";
import { CLINICAL_PATHWAY_PROFILES } from "@/lib/learner/clinicalPathway";
import { getFrontendDataService } from "@/lib/frontend-data/service";
import type {
  FrontendAdminUser,
  FrontendAuditEvent,
  FrontendQuestion,
  FrontendSubscriptionPlan,
  NclexPathwayId,
  QuestionDifficulty,
} from "@/lib/frontend-data/types";
import { DevSimulationBanner, LoadingCardSkeleton } from "@/components/ui/state-views";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { KpiCard } from "@/components/analytics/AnalyticsCharts";

export function AdminConsoleWorkspace() {
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("overview");
  const [users, setUsers] = useState<FrontendAdminUser[]>([]);
  const [rnQuestions, setRnQuestions] = useState<FrontendQuestion[]>([]);
  const [pnQuestions, setPnQuestions] = useState<FrontendQuestion[]>([]);
  const [plans, setPlans] = useState<FrontendSubscriptionPlan[]>([]);
  const [auditEvents, setAuditEvents] = useState<FrontendAuditEvent[]>([]);

  // Question creation form state
  const [qPathway, setQPathway] = useState<NclexPathwayId>("NCLEX_RN");
  const [qClientNeed, setQClientNeed] = useState("MOC");
  const [qDifficulty, setQDifficulty] = useState<QuestionDifficulty>("moderate");
  const [qStem, setQStem] = useState("");
  const [qRationale, setQRationale] = useState("");
  const [qSavedMsg, setQSavedMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    const svc = getFrontendDataService();
    const [u, rq, pq, p, a] = await Promise.all([
      svc.listAdminUsers(),
      svc.listQuestions("NCLEX_RN"),
      svc.listQuestions("NCLEX_PN"),
      svc.listSubscriptionPlans(),
      svc.listAuditEvents(),
    ]);
    setUsers(u);
    setRnQuestions(rq);
    setPnQuestions(pq);
    setPlans(p);
    setAuditEvents(a);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qStem.trim() || !qRationale.trim()) return;
    await getFrontendDataService().createQuestion({
      pathway: qPathway,
      format: "single-choice",
      clientNeedCode: qClientNeed,
      subjectId: qPathway === "NCLEX_RN" ? "subj-rn-moc" : "subj-pn-coc",
      difficulty: qDifficulty,
      stem: qStem.trim(),
      options: [
        { id: "a", label: "A", text: "Prioritize immediate airway & safety intervention" },
        { id: "b", label: "B", text: "Delay assessment until routine shift rounds" },
        { id: "c", label: "C", text: "Delegate unstable evaluation to unlicensed staff" },
        { id: "d", label: "D", text: "Document without escalating abnormal findings" },
      ],
      correctOptionIds: ["a"],
      rationale: qRationale.trim(),
      clinicalTakeaway: "Always apply clinical safety and scope-of-practice prioritization.",
    });
    setQStem("");
    setQRationale("");
    setQSavedMsg("Question added to local dev bank and immediately available in learner drills.");
    await loadData();
    window.setTimeout(() => setQSavedMsg(null), 3500);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <LoadingCardSkeleton rows={4} />
      </div>
    );
  }

  const allQuestions = [...rnQuestions, ...pnQuestions];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#142B4A] text-white dark:bg-teal-600">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                PrepFord Administrative Console
              </h1>
              <p className="text-xs text-slate-500">
                NCLEX-RN & NCLEX-PN Governance, Exams, Question Bank & Monetization
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/dashboards/nclex-rn"
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              RN Learner View
            </Link>
            <Link
              href="/dashboards/nclex-pn"
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              PN Learner View
            </Link>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        <DevSimulationBanner
          title="Admin Console — Frontend Governance Preview (Dev Mode)"
          description="Manage RN/PN questions, inspect exam blueprints, review users/roles, and monitor audit events locally."
        />

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList ariaLabel="Admin console modules">
            <TabsTrigger value="overview">
              <Activity className="h-4 w-4" /> Overview
            </TabsTrigger>
            <TabsTrigger value="questions">
              <BookOpen className="h-4 w-4" /> Question Bank ({allQuestions.length})
            </TabsTrigger>
            <TabsTrigger value="blueprints">
              <FileText className="h-4 w-4" /> Exam Blueprints
            </TabsTrigger>
            <TabsTrigger value="users">
              <Users className="h-4 w-4" /> Users & Roles
            </TabsTrigger>
            <TabsTrigger value="monetization">
              <CreditCard className="h-4 w-4" /> Monetization
            </TabsTrigger>
            <TabsTrigger value="audit">
              <Shield className="h-4 w-4" /> Audit Log
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-5 space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <KpiCard label="Active Dev Users" value={users.length} subtext="RN, PN & Staff roles" tone="navy" />
              <KpiCard label="RN Question Bank" value={rnQuestions.length} subtext="8 RN Client Needs" tone="teal" />
              <KpiCard label="PN Question Bank" value={pnQuestions.length} subtext="8 PN Client Needs" tone="emerald" />
              <KpiCard label="Published Plans" value={plans.length} subtext="RN & PN Monthly/Quarterly" tone="amber" />
            </div>
          </TabsContent>

          <TabsContent value="questions" className="mt-5 space-y-6">
            <form
              onSubmit={handleCreateQuestion}
              className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Add New NCLEX Question (Live in Dev Bank)
              </h2>
              {qSavedMsg && (
                <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
                  {qSavedMsg}
                </p>
              )}
              <div className="grid gap-3 sm:grid-cols-3">
                <select
                  value={qPathway}
                  onChange={(e) => {
                    const next = e.target.value as NclexPathwayId;
                    setQPathway(next);
                    setQClientNeed(CLINICAL_PATHWAY_PROFILES[next].clientNeeds[0].code);
                  }}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="NCLEX_RN">NCLEX-RN</option>
                  <option value="NCLEX_PN">NCLEX-PN</option>
                </select>
                <select
                  value={qClientNeed}
                  onChange={(e) => setQClientNeed(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                >
                  {CLINICAL_PATHWAY_PROFILES[qPathway].clientNeeds.map((cn) => (
                    <option key={cn.code} value={cn.code}>
                      {cn.code} — {cn.name}
                    </option>
                  ))}
                </select>
                <select
                  value={qDifficulty}
                  onChange={(e) => setQDifficulty(e.target.value as QuestionDifficulty)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="easy">Easy</option>
                  <option value="moderate">Moderate</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
              <input
                type="text"
                required
                value={qStem}
                onChange={(e) => setQStem(e.target.value)}
                placeholder="Enter clinical question stem..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
              <textarea
                rows={2}
                required
                value={qRationale}
                onChange={(e) => setQRationale(e.target.value)}
                placeholder="Enter evidence-based clinical rationale..."
                className="w-full rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-600"
              >
                <Plus className="h-4 w-4" /> Publish Question
              </button>
            </form>

            <div className="space-y-2.5">
              {allQuestions.map((q) => (
                <div
                  key={q.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                    <span className="rounded bg-[#142B4A] px-2 py-0.5 text-white">
                      {q.pathway === "NCLEX_RN" ? "RN" : "PN"}
                    </span>
                    <span className="rounded bg-teal-100 px-2 py-0.5 text-teal-900 dark:bg-teal-900/50 dark:text-teal-200">
                      {q.clientNeedCode}
                    </span>
                    <span className="uppercase text-slate-500">{q.format}</span>
                    <span className="uppercase text-slate-500">· {q.difficulty}</span>
                  </div>
                  <p className="mt-2 text-xs font-semibold text-slate-900 dark:text-white">
                    {q.stem}
                  </p>
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="blueprints" className="mt-5 grid gap-4 md:grid-cols-3">
            {[
              {
                name: "CAT Blueprint",
                desc: "Forward-only adaptive difficulty progression (Easy -> Moderate -> Hard), Tutor & Assessment delivery.",
              },
              {
                name: "RAT Blueprint",
                desc: "4-tier non-overlapping readiness thresholds: Very High >=75%, High 65-74%, Borderline 55-64%, Low <55%.",
              },
              {
                name: "StandAlone Blueprint",
                desc: "Course/Subject/Client Need scoped banks with free item navigation and exact SATA selection count rules.",
              },
            ].map((bp) => (
              <div
                key={bp.name}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{bp.name}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {bp.desc}
                </p>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="users" className="mt-5">
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                    <th className="py-2 pr-3 font-bold">Name</th>
                    <th className="py-2 pr-3 font-bold">Email</th>
                    <th className="py-2 pr-3 font-bold">Role</th>
                    <th className="py-2 pr-3 font-bold">Pathway</th>
                    <th className="py-2 font-bold">Plan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 pr-3 font-bold">{u.fullName}</td>
                      <td className="py-3 pr-3 text-slate-500">{u.email}</td>
                      <td className="py-3 pr-3 uppercase">{u.role}</td>
                      <td className="py-3 pr-3">{u.pathway}</td>
                      <td className="py-3">{u.planName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </TabsContent>

          <TabsContent value="monetization" className="mt-5 grid gap-4 sm:grid-cols-2">
            {plans.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <p className="text-xs font-bold text-teal-700 dark:text-teal-400">{p.pathway}</p>
                <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">{p.name}</h3>
                <p className="mt-1 text-lg font-extrabold">${p.priceUsd} / {p.interval}</p>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="audit" className="mt-5 space-y-2.5">
            {auditEvents.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">{ev.action}</p>
                  <p className="text-slate-500">
                    {ev.actor} · Target: {ev.target}
                  </p>
                </div>
                <span className="font-mono text-slate-500">{ev.timestamp}</span>
              </div>
            ))}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
