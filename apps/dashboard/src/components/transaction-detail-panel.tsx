import { Clock3, FileSearch, RotateCcw } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { StatusBadge } from "@/components/status-badge";
import type { TransactionAttempt } from "@/data/mock-data";

type TransactionDetailPanelProps = {
  transaction: TransactionAttempt | undefined;
  sourceLabel: string;
};

export function TransactionDetailPanel({ transaction, sourceLabel }: TransactionDetailPanelProps) {
  if (!transaction) {
    return (
      <section className="glass-panel rounded-lg border border-dashed border-slate-300 p-5 shadow-panel">
        <div className="flex gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-slate-600">
            <FileSearch size={20} aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-950">No transaction selected</h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Saved or mock diagnoses will appear here once transaction history has rows.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="glass-panel rounded-lg border border-white/80 p-5 shadow-panel">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-cyan-200 bg-cyan-50 text-cyan-700">
            <FileSearch size={20} aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">{sourceLabel}</p>
            <h2 className="mt-1 text-base font-semibold text-slate-950">Focused transaction diagnosis</h2>
          </div>
        </div>
        <StatusBadge status={transaction.status} />
      </div>

      <div className="mt-5 rounded-md border border-slate-200 bg-slate-50 p-4">
        <p className="text-xs font-semibold uppercase text-slate-500">Signature</p>
        <code className="mt-2 block break-all rounded bg-white px-2 py-1 text-xs font-semibold text-slate-800">
          {transaction.signature}
        </code>
      </div>

      <dl className="mt-5 grid gap-x-5 gap-y-4 text-sm sm:grid-cols-3">
        <DetailMetric icon={Clock3} label="Latency" value={`${transaction.latencyMs} ms`} />
        <DetailMetric icon={RotateCcw} label="Retries" value={transaction.retries.toString()} />
        <div>
          <dt className="text-xs font-semibold uppercase text-slate-500">Observed</dt>
          <dd className="mt-1 font-semibold text-slate-900">{formatTimestamp(transaction.timestamp)}</dd>
        </div>
      </dl>

      <div className="mt-5 space-y-4">
        <DetailBlock label="Classification" value={`${transaction.classification} / ${transaction.classificationLabel}`} />
        <DetailBlock label="Landing status" value={transaction.landingStatus} />
        <DetailBlock label="Developer explanation" value={transaction.developerExplanation} />
        <DetailBlock label="Recommended action" value={transaction.recommendedAction} />
      </div>
    </section>
  );
}

function DetailMetric({
  icon: Icon,
  label,
  value
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase text-slate-500">
        <Icon size={14} aria-hidden="true" />
        {label}
      </dt>
      <dd className="mt-1 font-semibold text-slate-900">{value}</dd>
    </div>
  );
}

function DetailBlock({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase text-slate-500">{label}</p>
      <p className="mt-1 text-sm leading-6 text-slate-700">{value}</p>
    </div>
  );
}

function formatTimestamp(timestamp: string): string {
  const date = new Date(timestamp);

  if (Number.isNaN(date.getTime())) {
    return timestamp;
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
}
