"use client";

import { useMemo, useState } from "react";
import { ArrowRight, CheckCircle2, Clock3, RadioTower, RotateCcw, Send } from "lucide-react";
import Link from "next/link";
import { DevnetWalletFlow } from "@/components/devnet-wallet-flow";
import { SolanaWalletProvider } from "@/components/solana-wallet-provider";
import { StatusBadge } from "@/components/status-badge";
import {
  DEMO_EVENT_STORAGE_KEY,
  buildDemoRunResult,
  demoScenarios,
  toDemoDashboardEvent,
  type DemoOutcome,
  type DemoRunResult,
  type DemoScenarioId,
  type DemoTimelineEvent,
  type DemoTimelineTone
} from "@/data/demo-scenarios";

const outcomeToStatus: Record<DemoOutcome, "success" | "warning" | "failed"> = {
  success: "success",
  warning: "warning",
  failed: "failed"
};

const timelineToneStyles: Record<DemoTimelineTone, string> = {
  info: "border-cyan-200 bg-cyan-50 text-cyan-700",
  success: "border-emerald-200 bg-emerald-50 text-emerald-700",
  warning: "border-amber-200 bg-amber-50 text-amber-700",
  failed: "border-red-200 bg-red-50 text-red-700"
};

const timelineDotStyles: Record<DemoTimelineTone, string> = {
  info: "bg-cyan-500",
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  failed: "bg-red-500"
};

export function DemoTransactionLab({ isMockMode = true }: { isMockMode?: boolean }) {
  const [selectedScenarioId, setSelectedScenarioId] = useState<DemoScenarioId>("slow-rpc");
  const [timelineEvents, setTimelineEvents] = useState<DemoTimelineEvent[]>([]);
  const [result, setResult] = useState<DemoRunResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const selectedScenario = useMemo(
    () => demoScenarios.find((scenario) => scenario.id === selectedScenarioId) ?? demoScenarios[0],
    [selectedScenarioId]
  );

  async function handleRunDemo() {
    const nextResult = buildDemoRunResult(selectedScenarioId);

    setIsRunning(true);
    setResult(null);
    setTimelineEvents([]);

    for (const event of nextResult.timeline) {
      await wait(240);
      setTimelineEvents((currentEvents) => [...currentEvents, event]);
    }

    setResult(nextResult);
    window.localStorage.setItem(DEMO_EVENT_STORAGE_KEY, JSON.stringify(toDemoDashboardEvent(nextResult)));
    setIsRunning(false);
  }

  return (
    <div className="w-full max-w-full min-w-0 space-y-6 lg:space-y-8">
      <header className="solana-grid-dark rounded-lg border border-white/10 px-5 py-6 shadow-panel sm:px-6">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-solana-cyan">Demo dApp</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              <span className="text-gradient-solana">Transaction reliability demo</span>
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300 sm:text-base">
              Mock devnet scenarios show how Solana TX Doctor classifies failures, switches RPCs, and
              turns raw errors into developer and user guidance.
            </p>
          </div>
          <Link
            href="/dashboard"
            className="inline-flex min-h-10 w-fit items-center gap-2 rounded-md border border-white/10 bg-white/[0.06] px-3 text-sm font-semibold text-white transition hover:border-solana-cyan/40 hover:bg-solana-cyan/10"
          >
            Dashboard
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </header>

      <section className="grid w-full max-w-full min-w-0 gap-6 xl:grid-cols-[0.82fr_1.18fr]">
        <div className="glass-panel rounded-lg border border-white/80 p-5 shadow-panel">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-950">Scenario</h2>
              <p className="mt-1 text-sm leading-6 text-slate-600">{selectedScenario.summary}</p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-solana-cyan/30 bg-solana-cyan/10 text-cyan-800">
              <RadioTower size={20} aria-hidden="true" />
            </div>
          </div>

          <label className="mt-5 block text-sm font-semibold text-slate-700" htmlFor="demo-scenario">
            Scenario selector
          </label>
          <select
            id="demo-scenario"
            value={selectedScenarioId}
            onChange={(event) => {
              setSelectedScenarioId(event.target.value as DemoScenarioId);
              setTimelineEvents([]);
              setResult(null);
            }}
            className="mt-2 min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 shadow-sm outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
            disabled={isRunning}
          >
            {demoScenarios.map((scenario) => (
              <option key={scenario.id} value={scenario.id}>
                {scenario.name}
              </option>
            ))}
          </select>

          <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
            <EndpointCard label="Primary RPC" value={selectedScenario.primaryRpc} />
            <EndpointCard label="Fallback RPC" value={selectedScenario.fallbackRpc} />
          </div>

          <button
            type="button"
            onClick={handleRunDemo}
            disabled={isRunning}
            className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-solana-green px-4 text-sm font-semibold text-navy shadow-sm transition hover:bg-solana-green/90 disabled:cursor-not-allowed disabled:bg-slate-400 disabled:text-white"
          >
            {isRunning ? <RotateCcw size={17} aria-hidden="true" /> : <Send size={17} aria-hidden="true" />}
            {isRunning ? "Running scenario" : selectedScenario.actionLabel}
          </button>
        </div>

        <ResultPanel result={result} isRunning={isRunning} />
      </section>

      <section className="grid w-full max-w-full min-w-0 gap-6 xl:grid-cols-[1fr_0.9fr]">
        <TimelinePanel events={timelineEvents} isRunning={isRunning} result={result} />
        <ClassificationPanel result={result} />
      </section>

      <SolanaWalletProvider>
        <DevnetWalletFlow isMockMode={isMockMode} />
      </SolanaWalletProvider>
    </div>
  );
}

function EndpointCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
      <p className="text-xs font-semibold uppercase text-slate-500">{label}</p>
      <p className="mt-2 text-sm font-semibold text-slate-900">{value}</p>
    </div>
  );
}

function ResultPanel({ result, isRunning }: { result: DemoRunResult | null; isRunning: boolean }) {
  const status = result ? outcomeToStatus[result.outcome] : "info";

  return (
    <div className="glass-panel rounded-lg border border-white/80 p-5 shadow-panel" aria-live="polite">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-950">Result panel</h2>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            {result
              ? "Latest demo run recorded for the dashboard."
              : isRunning
                ? "Transaction lifecycle is running."
                : "Ready for the next demo transaction."}
          </p>
        </div>
        <StatusBadge status={status} />
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard icon={CheckCircle2} label="Status" value={result?.statusLabel ?? "Ready"} />
        <MetricCard icon={RadioTower} label="RPC used" value={result?.rpcUsed ?? "Not sent"} />
        <MetricCard icon={Clock3} label="Latency" value={result ? `${result.latencyMs} ms` : "0 ms"} />
        <MetricCard icon={RotateCcw} label="Retries" value={result ? result.retries.toString() : "0"} />
      </div>

      <div className="mt-5 rounded-md border border-slate-200 bg-slate-50 p-4">
        <div className="grid gap-3 sm:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">Signature</p>
            <code className="mt-2 block rounded bg-white px-2 py-1 text-xs font-semibold text-slate-800">
              {result?.signature ?? "pending"}
            </code>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">Dashboard event</p>
            <p className="mt-2 text-sm text-slate-700">
              {result
                ? `${result.name} stored locally at ${formatTime(result.recordedAt)}.`
                : "No demo event recorded yet."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value
}: {
  icon: typeof CheckCircle2;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
      <div className="flex items-center gap-2 text-slate-500">
        <Icon size={15} aria-hidden="true" />
        <p className="text-xs font-semibold uppercase">{label}</p>
      </div>
      <p className="mt-2 text-sm font-semibold text-slate-950">{value}</p>
    </div>
  );
}

function TimelinePanel({
  events,
  isRunning,
  result
}: {
  events: DemoTimelineEvent[];
  isRunning: boolean;
  result: DemoRunResult | null;
}) {
  return (
    <div className="glass-panel rounded-lg border border-white/80 p-5 shadow-panel">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold text-slate-950">Transaction lifecycle</h2>
        <p className="text-sm text-slate-600">
          {events.length > 0
            ? `${events.length} lifecycle events observed.`
            : "Lifecycle events appear after sending the demo transaction."}
        </p>
      </div>

      <ol className="mt-5 space-y-3">
        {events.map((event, index) => (
          <li key={`${event.title}-${index}`} className="relative rounded-md border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex gap-3">
                <span
                  className={`mt-1 h-3 w-3 shrink-0 rounded-full ${timelineDotStyles[event.tone]}`}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-semibold text-slate-950">{event.title}</p>
                  <p className="mt-1 text-sm leading-6 text-slate-600">{event.detail}</p>
                </div>
              </div>
              <span
                className={`inline-flex w-fit items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${timelineToneStyles[event.tone]}`}
              >
                {event.rpcUsed} / {event.latencyMs} ms
              </span>
            </div>
          </li>
        ))}
      </ol>

      {events.length === 0 ? (
        <div className="mt-5 rounded-md border border-dashed border-slate-300 bg-slate-50 p-5 text-sm font-medium text-slate-600">
          Waiting for a demo send.
        </div>
      ) : null}

      {isRunning ? (
        <p className="mt-4 text-sm font-medium text-cyan-700">Processing mock lifecycle...</p>
      ) : null}

      {result ? (
        <Link
          href="/dashboard"
          className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-md border border-solana-cyan/30 bg-solana-cyan/10 px-3 text-sm font-semibold text-cyan-950 transition hover:border-solana-cyan/60 hover:bg-solana-cyan/20"
        >
          View event on dashboard
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  );
}

function ClassificationPanel({ result }: { result: DemoRunResult | null }) {
  const classificationCode = result?.classification?.code ?? "NO_ERROR";
  const classificationLabel = result?.classification?.label ?? "No error detected";
  const confidence = result?.classification ? `${Math.round(result.classification.confidence * 100)}%` : "100%";

  return (
    <div className="glass-panel rounded-lg border border-white/80 p-5 shadow-panel">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-950">Diagnosis</h2>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            Shared classifier output for the selected transaction path.
          </p>
        </div>
        <code className="w-fit rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-800">
          {classificationCode}
        </code>
      </div>

      <div className="mt-5 space-y-4">
        <ExplanationBlock label="Classification" value={`${classificationLabel} / ${confidence}`} />
        <ExplanationBlock
          label="Developer explanation"
          value={result?.developerExplanation ?? "Run a scenario to generate developer guidance."}
        />
        <ExplanationBlock
          label="User explanation"
          value={result?.userExplanation ?? "Run a scenario to generate user-facing guidance."}
        />
        <ExplanationBlock
          label="Recommended fix"
          value={result?.recommendedFix ?? "Run a scenario to generate a recommended fix."}
        />
      </div>
    </div>
  );
}

function ExplanationBlock({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase text-slate-500">{label}</p>
      <p className="mt-1 text-sm leading-6 text-slate-700">{value}</p>
    </div>
  );
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function formatTime(value: string): string {
  return new Intl.DateTimeFormat("en", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  }).format(new Date(value));
}
