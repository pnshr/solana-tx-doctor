import { Database, FlaskConical, Info } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { DashboardTransactionHistory } from "@/data/diagnosis-history";

type DataSourceNoticeProps = {
  history: DashboardTransactionHistory;
};

export function DataSourceNotice({ history }: DataSourceNoticeProps) {
  const content = getNoticeContent(history);
  const Icon = content.icon;

  return (
    <section className="glass-panel rounded-lg border border-white/80 p-5 shadow-panel">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex gap-3">
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md border ${content.iconStyles}`}>
            <Icon size={20} aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-950">{content.title}</h2>
            <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">{content.description}</p>
          </div>
        </div>
        <span className="w-fit rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
          {history.transactions.length} rows
        </span>
      </div>
    </section>
  );
}

function getNoticeContent(history: DashboardTransactionHistory): {
  icon: LucideIcon;
  iconStyles: string;
  title: string;
  description: string;
} {
  if (history.source === "persisted") {
    return {
      icon: Database,
      iconStyles: "border-emerald-200 bg-emerald-50 text-emerald-700",
      title: "Showing saved diagnosis history",
      description: `Loaded ${history.persistedRecordCount} persisted transaction diagnosis record(s). Metrics and classifications are derived from the saved history.`
    };
  }

  if (history.fallbackReason === "empty-history") {
    return {
      icon: Info,
      iconStyles: "border-cyan-200 bg-cyan-50 text-cyan-700",
      title: "No saved diagnosis history yet",
      description:
        "Live mode is enabled, but the local diagnosis history is empty. The dashboard is using deterministic mock fallback data until records are saved."
    };
  }

  return {
    icon: FlaskConical,
    iconStyles: "border-amber-200 bg-amber-50 text-amber-700",
    title: "Mock mode active",
    description:
      history.persistedRecordCount > 0
        ? `Deterministic mock data is shown by default. ${history.persistedRecordCount} saved record(s) are available when mock mode is disabled.`
        : "Deterministic mock data is shown by default so the dashboard remains useful without a wallet, private RPC endpoint, or live Solana dependency."
  };
}
