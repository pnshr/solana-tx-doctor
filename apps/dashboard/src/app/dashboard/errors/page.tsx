import { ErrorBreakdown } from "@/components/error-breakdown";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Table } from "@/components/table";
import {
  buildDashboardErrorBreakdown,
  getDashboardModeIndicator,
  getDashboardTransactionHistory
} from "@/data/diagnosis-history";
import { failedClassifications } from "@/data/mock-data";

export const dynamic = "force-dynamic";

export default async function ErrorsPage() {
  const transactionHistory = await getDashboardTransactionHistory();
  const errorBreakdown = buildDashboardErrorBreakdown(transactionHistory.transactions);
  const modeIndicator = getDashboardModeIndicator(transactionHistory);

  return (
    <div className="space-y-6 lg:space-y-8">
      <PageHeader
        eyebrow="Classifications"
        title="Failure patterns"
        description="Classifier patterns for the common Solana transaction reliability problems this project diagnoses."
        modeIndicator={modeIndicator}
      />

      <ErrorBreakdown
        items={errorBreakdown}
        description={
          transactionHistory.source === "persisted"
            ? "Frequency and impact from saved diagnosis history."
            : "Frequency and impact from the current mock fallback set."
        }
      />

      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-panel">
        <div className="mb-5">
          <h2 className="text-base font-semibold text-slate-950">Classification catalog</h2>
          <p className="mt-1 text-sm text-slate-600">
            Shared classifier categories used by the dashboard, CLI, SDK, and demo dApp.
          </p>
        </div>
        <Table
          columns={["Code", "Severity", "Label", "User explanation", "Developer action"]}
          rows={failedClassifications.map((item) => [
            <code key="code" className="rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-800">
              {item.code}
            </code>,
            <StatusBadge key="severity" status={item.severity} />,
            <span key="label" className="font-medium text-slate-800">
              {item.label}
            </span>,
            <span key="user" className="leading-6 text-slate-600">
              {item.userExplanation}
            </span>,
            <span key="action" className="leading-6 text-slate-600">
              {item.recommendedAction}
            </span>
          ])}
        />
      </section>
    </div>
  );
}
