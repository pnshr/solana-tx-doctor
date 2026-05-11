import { RadioTower } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Table } from "@/components/table";
import { rpcHealth } from "@/data/mock-data";

export default function RpcPage() {
  return (
    <div className="space-y-6 lg:space-y-8">
      <PageHeader
        eyebrow="RPC health"
        title="Endpoint reliability"
        description="Mock latency, slot freshness, rate-limit, and blockhash checks for devnet-oriented transaction landing."
      />

      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-panel">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md border border-cyan-200 bg-cyan-50 text-cyan-700">
            <RadioTower size={20} aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-950">RPC endpoint checks</h2>
            <p className="text-sm text-slate-600">
              Mock responses keep the dashboard demo stable without network access.
            </p>
          </div>
        </div>

        <Table
          columns={["Endpoint", "Status", "Latency", "Slot lag", "Blockhash", "Notes"]}
          rows={rpcHealth.map((endpoint) => [
            <span key="name" className="font-medium text-slate-950">
              {endpoint.name}
            </span>,
            <StatusBadge key="status" status={endpoint.status} />,
            `${endpoint.latencyMs} ms`,
            `${endpoint.slotLag} slots`,
            <span key="blockhash" className={endpoint.recentBlockhashOk ? "font-medium text-emerald-700" : "font-medium text-red-700"}>
              {endpoint.recentBlockhashOk ? "Available" : "Failing"}
            </span>,
            <span key="notes" className="leading-6 text-slate-600">
              {endpoint.notes}
            </span>
          ])}
        />
      </section>
    </div>
  );
}
