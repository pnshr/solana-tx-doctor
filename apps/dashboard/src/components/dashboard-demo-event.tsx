"use client";

import { useEffect, useState } from "react";
import { ArrowRight, FlaskConical } from "lucide-react";
import Link from "next/link";
import { StatusBadge } from "@/components/status-badge";
import {
  DEMO_EVENT_STORAGE_KEY,
  type DemoDashboardEvent,
  type DemoOutcome
} from "@/data/demo-scenarios";

const outcomeToStatus: Record<DemoOutcome, "success" | "warning" | "failed"> = {
  success: "success",
  warning: "warning",
  failed: "failed"
};

export function DashboardDemoEvent() {
  const [event, setEvent] = useState<DemoDashboardEvent | null>(null);

  useEffect(() => {
    const storedEvent = window.localStorage.getItem(DEMO_EVENT_STORAGE_KEY);

    if (!storedEvent) {
      return;
    }

    try {
      setEvent(JSON.parse(storedEvent) as DemoDashboardEvent);
    } catch {
      setEvent(null);
    }
  }, []);

  return (
    <section className="glass-panel rounded-lg border border-white/80 p-5 shadow-panel">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-cyan-200 bg-cyan-50 text-cyan-700">
            <FlaskConical size={20} aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-950">Latest demo event</h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              {event
                ? `${event.scenarioName} recorded at ${formatTime(event.recordedAt)}.`
                : "No demo event has been recorded in this browser yet."}
            </p>
          </div>
        </div>
        {event ? <StatusBadge status={outcomeToStatus[event.outcome]} /> : <StatusBadge status="info" />}
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <DemoEventMetric label="Status" value={event?.statusLabel ?? "Ready"} />
        <DemoEventMetric label="RPC used" value={event?.rpcUsed ?? "Not sent"} />
        <DemoEventMetric label="Latency" value={event ? `${event.latencyMs} ms` : "0 ms"} />
        <DemoEventMetric label="Retries" value={event ? event.retries.toString() : "0"} />
      </div>

      <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-4">
        <p className="text-xs font-semibold uppercase text-slate-500">Classification</p>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <code className="w-fit rounded bg-white px-2 py-1 text-xs font-semibold text-slate-800">
            {event?.classificationCode ?? "NO_EVENT"}
          </code>
          <p className="text-sm text-slate-700">{event?.classificationLabel ?? "Run the demo to populate this panel."}</p>
        </div>
        {event ? <p className="mt-3 text-sm leading-6 text-slate-600">{event.recommendedFix}</p> : null}
      </div>

      <Link
        href="/demo"
        className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-md border border-cyan-200 bg-cyan-50 px-3 text-sm font-semibold text-cyan-900 transition hover:border-cyan-300 hover:bg-cyan-100"
      >
        Open demo dApp
        <ArrowRight size={15} aria-hidden="true" />
      </Link>
    </section>
  );
}

function DemoEventMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
      <p className="text-xs font-semibold uppercase text-slate-500">{label}</p>
      <p className="mt-2 text-sm font-semibold text-slate-950">{value}</p>
    </div>
  );
}

function formatTime(value: string): string {
  return new Intl.DateTimeFormat("en", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  }).format(new Date(value));
}
