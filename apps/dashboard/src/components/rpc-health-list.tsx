import { RadioTower } from "lucide-react";
import { StatusBadge } from "@/components/status-badge";
import type { RpcEndpointHealth } from "@/data/mock-data";

type RpcHealthListProps = {
  endpoints: RpcEndpointHealth[];
};

export function RpcHealthList({ endpoints }: RpcHealthListProps) {
  return (
    <section className="glass-panel rounded-lg border border-white/80 p-5 shadow-panel">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-950">RPC health</h2>
          <p className="mt-1 text-sm text-slate-600">Mock endpoint stability checks.</p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-md border border-cyan-200 bg-cyan-50 text-cyan-700">
          <RadioTower size={20} aria-hidden="true" />
        </div>
      </div>

      <div className="space-y-3">
        {endpoints.map((endpoint) => (
          <div key={endpoint.name} className="min-w-0 rounded-md border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-wrap font-medium text-slate-950">{endpoint.name}</h3>
                <p className="mt-1 text-wrap text-sm leading-6 text-slate-600">{endpoint.notes}</p>
              </div>
              <StatusBadge status={endpoint.status} />
            </div>
            <dl className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.25rem),1fr))] gap-3 text-sm">
              <div className="rounded-md border border-slate-200 bg-white p-3">
                <dt className="text-slate-500">Latency</dt>
                <dd className="mt-1 whitespace-nowrap font-semibold text-slate-900">{endpoint.latencyMs} ms</dd>
              </div>
              <div className="rounded-md border border-slate-200 bg-white p-3">
                <dt className="text-slate-500">Slot lag</dt>
                <dd className="mt-1 whitespace-nowrap font-semibold text-slate-900">{endpoint.slotLag}</dd>
              </div>
              <div className="rounded-md border border-slate-200 bg-white p-3">
                <dt className="text-slate-500">Blockhash</dt>
                <dd className="mt-1 whitespace-nowrap font-semibold text-slate-900">
                  {endpoint.recentBlockhashOk ? "OK" : "Failing"}
                </dd>
              </div>
            </dl>
          </div>
        ))}
      </div>
    </section>
  );
}
