import { DataSourceNotice } from "@/components/data-source-notice";
import { PageHeader } from "@/components/page-header";
import { TransactionDetailPanel } from "@/components/transaction-detail-panel";
import { TransactionsTable } from "@/components/transactions-table";
import { getDashboardModeIndicator, getDashboardTransactionHistory } from "@/data/diagnosis-history";

export const dynamic = "force-dynamic";

export default async function TransactionsPage() {
  const transactionHistory = await getDashboardTransactionHistory();
  const isPersisted = transactionHistory.source === "persisted";
  const modeIndicator = getDashboardModeIndicator(transactionHistory);

  return (
    <div className="space-y-6 lg:space-y-8">
      <PageHeader
        eyebrow={isPersisted ? "Persisted history" : "Transactions"}
        title="Attempt timeline"
        description={
          isPersisted
            ? "Saved transaction diagnoses from the local JSON persistence layer."
            : "Mock transaction attempts showing retries, dropped sends, simulation failures, and final landing status."
        }
        modeIndicator={modeIndicator}
      />

      <DataSourceNotice history={transactionHistory} />

      <TransactionsTable
        title={isPersisted ? "Saved diagnosis history" : "All tracked attempts"}
        transactions={transactionHistory.transactions}
        description={
          isPersisted
            ? "Local diagnosis history with signature, status, classification, RPC, latency, retries, timestamp, and next action."
            : "Mock attempts with classification and recovery hints."
        }
      />

      <TransactionDetailPanel
        transaction={transactionHistory.transactions[0]}
        sourceLabel={isPersisted ? "Latest saved record" : "Latest mock attempt"}
      />
    </div>
  );
}
