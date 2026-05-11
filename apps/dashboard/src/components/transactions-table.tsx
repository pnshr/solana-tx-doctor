import { StatusBadge } from "@/components/status-badge";
import { Table } from "@/components/table";
import type { TransactionAttempt } from "@/data/mock-data";

type TransactionsTableProps = {
  title: string;
  transactions: TransactionAttempt[];
  description?: string;
};

export function TransactionsTable({ title, transactions, description }: TransactionsTableProps) {
  return (
    <section className="glass-panel rounded-lg border border-white/80 p-5 shadow-panel">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-950">{title}</h2>
          <p className="mt-1 text-sm text-slate-600">
            {description ?? "Mock attempts with classification and recovery hints."}
          </p>
        </div>
        <span className="w-fit rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
          {transactions.length} rows
        </span>
      </div>

      <Table
        columns={["Signature", "Status", "Classification", "RPC", "Latency", "Retries", "Observed", "Recommendation"]}
        rows={transactions.map((attempt) => [
          <code key="signature" className="block min-w-24 text-xs font-semibold text-slate-800">
            {attempt.signature}
          </code>,
          <StatusBadge key="status" status={attempt.status} />,
          <div key="classification" className="flex min-w-40 flex-col gap-1">
            <code className="w-fit rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-800">
              {attempt.classification}
            </code>
            <span className="text-xs text-slate-500">
              {attempt.classificationLabel} / {Math.round(attempt.confidence * 100)}%
            </span>
          </div>,
          <span key="rpc" className="font-medium text-slate-800">
            {attempt.rpcEndpoint}
          </span>,
          <span key="latency" className="whitespace-nowrap text-slate-700">
            {attempt.latencyMs} ms
          </span>,
          <span key="retries" className="font-medium text-slate-800">
            {attempt.retries}
          </span>,
          <span key="timestamp" className="whitespace-nowrap text-slate-600">
            {formatTimestamp(attempt.timestamp)}
          </span>,
          <span key="recommendation" className="leading-6 text-slate-600">
            {attempt.recommendedAction}
          </span>
        ])}
      />
    </section>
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
