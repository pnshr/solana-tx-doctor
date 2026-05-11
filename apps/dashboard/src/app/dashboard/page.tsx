import { Activity, Gauge, RadioTower, TriangleAlert } from "lucide-react";
import { DataSourceNotice } from "@/components/data-source-notice";
import { DashboardDemoEvent } from "@/components/dashboard-demo-event";
import { EmptyState } from "@/components/empty-state";
import { ErrorBreakdown } from "@/components/error-breakdown";
import { PageHeader } from "@/components/page-header";
import { RpcHealthList } from "@/components/rpc-health-list";
import { SummaryCard } from "@/components/summary-card";
import { TransactionDetailPanel } from "@/components/transaction-detail-panel";
import { TransactionsTable } from "@/components/transactions-table";
import {
  buildDashboardErrorBreakdown,
  buildDashboardSummaryMetrics,
  getDashboardModeIndicator,
  getDashboardTransactionHistory
} from "@/data/diagnosis-history";
import { rpcHealth } from "@/data/mock-data";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const transactionHistory = await getDashboardTransactionHistory();
  const transactionAttempts = transactionHistory.transactions;
  const summaryMetrics = buildDashboardSummaryMetrics(transactionAttempts);
  const errorBreakdown = buildDashboardErrorBreakdown(transactionAttempts);
  const modeIndicator = getDashboardModeIndicator(transactionHistory);
  const openAlerts = transactionAttempts.filter(
    (attempt) => attempt.severity === "critical" || attempt.severity === "warning"
  );
  const tableTitle = transactionHistory.source === "persisted" ? "Recent saved diagnoses" : "Recent transaction attempts";
  const tableDescription =
    transactionHistory.source === "persisted"
      ? "File-backed diagnosis history with classification, RPC, latency, retries, and next action."
      : "Mock attempts with classification and recovery hints.";

  return (
    <div className="space-y-6 lg:space-y-8">
      <PageHeader
        eyebrow={transactionHistory.source === "persisted" ? "Saved history" : "Dashboard"}
        title="Transaction reliability dashboard"
        description="A focused view of Solana transaction health, landing risk, and failure patterns from saved history or mock fallback data."
        modeIndicator={modeIndicator}
      />

      <DataSourceNotice history={transactionHistory} />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          icon={Activity}
          label="Transactions observed"
          value={summaryMetrics.transactionsObserved.toLocaleString()}
          detail={`${summaryMetrics.successRate}% success rate`}
          tone="blue"
        />
        <SummaryCard
          icon={Gauge}
          label="Median landing time"
          value={`${summaryMetrics.medianLandingMs} ms`}
          detail={`${summaryMetrics.p95LandingMs} ms p95`}
          tone="green"
        />
        <SummaryCard
          icon={TriangleAlert}
          label="Failed attempts"
          value={summaryMetrics.failedAttempts.toString()}
          detail={`${summaryMetrics.retryRecovered} recovered by retry`}
          tone="amber"
        />
        <SummaryCard
          icon={RadioTower}
          label="Review queue"
          value={summaryMetrics.reviewQueue.toString()}
          detail={`${summaryMetrics.criticalAlerts} critical classification(s)`}
          tone="red"
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.12fr_0.88fr]">
        <TransactionsTable
          title={tableTitle}
          transactions={transactionAttempts.slice(0, 5)}
          description={tableDescription}
        />
        <RpcHealthList endpoints={rpcHealth} />
      </section>

      <DashboardDemoEvent />

      <section className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
        <ErrorBreakdown
          items={errorBreakdown}
          description={
            transactionHistory.source === "persisted"
              ? "Frequency and impact from saved diagnosis history."
              : "Frequency and impact from the current mock fallback set."
          }
        />
        <TransactionDetailPanel
          transaction={transactionAttempts[0]}
          sourceLabel={transactionHistory.source === "persisted" ? "Latest saved record" : "Latest mock attempt"}
        />
      </section>

      {openAlerts.length > 0 ? null : (
        <EmptyState
          title="No active reliability alerts"
          description="All tracked transaction flows are inside expected landing and confirmation ranges."
        />
      )}
    </div>
  );
}
