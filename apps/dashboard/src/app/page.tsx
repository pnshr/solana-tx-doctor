import { ArrowRight, Blocks, Gauge, MonitorCheck, TerminalSquare } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { SidebarNav } from "@/components/sidebar-nav";
import { TxDoctorApp } from "@/components/tx-doctor-app";

export default function Home() {
  const useMockData = parseBoolean(process.env.USE_MOCK_DATA ?? process.env.NEXT_PUBLIC_USE_MOCK_DATA, true);
  const cluster = parseCluster(process.env.SOLANA_CLUSTER);

  return (
    <div className="min-h-screen bg-transparent">
        <SidebarNav />
        <main className="mx-auto w-full max-w-[1480px] min-w-0 px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
          <div className="space-y-6 lg:space-y-8">
            <PageHeader
              eyebrow="Solana TX Doctor"
              title="Transaction reliability console"
              description="Diagnose failed, dropped, expired, delayed, or poorly landing Solana transactions with shared classifier output, RPC health, and next actions."
              modeIndicator={{
                label: useMockData ? "Mock mode / deterministic data" : `${cluster} / live checks`,
                tone: useMockData ? "mock" : "live"
              }}
            />
            <CommandCenter cluster={cluster} useMockData={useMockData} />
            <TxDoctorApp
              initialRuntimeMode={useMockData ? "mock" : "live"}
              cluster={cluster}
              sampleSignature="5MockSignature111111111111111111111111111111111111111"
            />
          </div>
        </main>
    </div>
  );
}

function parseBoolean(value: string | undefined, defaultValue: boolean): boolean {
  if (value === undefined) {
    return defaultValue;
  }

  return ["1", "true", "yes", "on"].includes(value.trim().toLowerCase());
}

function parseCluster(value: string | undefined): "devnet" | "testnet" | "mainnet-beta" {
  if (value === "devnet" || value === "testnet" || value === "mainnet-beta") {
    return value;
  }

  return "devnet";
}

function CommandCenter({
  cluster,
  useMockData
}: {
  cluster: "devnet" | "testnet" | "mainnet-beta";
  useMockData: boolean;
}) {
  return (
    <section className="grid w-full max-w-full min-w-0 gap-4 xl:grid-cols-[1.04fr_0.96fr]">
      <div className="glass-panel w-full max-w-full min-w-0 overflow-hidden rounded-lg border border-white/80 shadow-panel">
        <div className="grid min-w-0 gap-0 lg:grid-cols-[1fr_17rem]">
          <div className="min-w-0 p-5 sm:p-6">
            <div className="flex flex-wrap gap-2">
              <StatusChip label={useMockData ? "Mock-safe" : "Live RPC"} tone={useMockData ? "amber" : "emerald"} />
              <StatusChip label={cluster} tone="cyan" />
              <StatusChip label="No private keys" tone="slate" />
            </div>
            <h2 className="mt-5 max-w-3xl break-words text-xl font-semibold text-slate-950 sm:text-2xl">
              One workspace for signature lookup, raw error classification, RPC health, and demo-ready transaction flows.
            </h2>
            <p className="mt-3 max-w-3xl break-words text-sm leading-6 text-slate-600">
              The site is wired to the same TypeScript classifier used by the SDK and CLI, so the browser demo,
              dashboard history, and local developer commands explain transaction failures consistently.
            </p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/demo"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-solana-green px-4 text-sm font-semibold text-navy shadow-sm transition hover:bg-solana-green/90 sm:whitespace-nowrap"
              >
                Open demo dApp
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-solana-cyan/30 bg-solana-cyan/10 px-4 text-sm font-semibold text-cyan-950 transition hover:border-solana-cyan/60 hover:bg-solana-cyan/20 sm:whitespace-nowrap"
              >
                View dashboard
                <MonitorCheck size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className="border-t border-slate-200 bg-slate-50/90 p-5 lg:border-l lg:border-t-0">
            <p className="text-xs font-semibold uppercase text-slate-500">Submission surface</p>
            <div className="mt-4 grid gap-3">
              <SurfaceItem icon={Blocks} label="Shared classifier" value="13 Solana reliability classes" />
              <SurfaceItem icon={Gauge} label="RPC checker" value="Latency, slots, blockhash freshness" />
              <SurfaceItem icon={TerminalSquare} label="CLI backup" value="txdoctor demo-report" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-1">
        <ScoreCard label="Demo modes" value="6" detail="Normal, failed, slow RPC, fallback, blockhash, priority fee" />
        <ScoreCard label="Packages" value="3" detail="Classifier, SDK, CLI" />
        <ScoreCard label="Runtime" value={useMockData ? "Mock" : "Live"} detail="Devnet-first configuration" />
      </div>
    </section>
  );
}

function SurfaceItem({
  icon: Icon,
  label,
  value
}: {
  icon: typeof Blocks;
  label: string;
  value: string;
}) {
  return (
    <div className="flex gap-3 rounded-md border border-slate-200 bg-white/85 p-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-solana-cyan/30 bg-solana-cyan/10 text-cyan-800">
        <Icon size={17} aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-slate-950">{label}</p>
        <p className="mt-1 text-xs leading-5 text-slate-600">{value}</p>
      </div>
    </div>
  );
}

function ScoreCard({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="glass-panel rounded-lg border border-white/80 p-4 shadow-panel">
      <p className="text-xs font-semibold uppercase text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-slate-950">{value}</p>
      <p className="mt-1 text-sm leading-6 text-slate-600">{detail}</p>
    </div>
  );
}

function StatusChip({ label, tone }: { label: string; tone: "amber" | "cyan" | "emerald" | "slate" }) {
  const styles = {
    amber: "border-amber-200 bg-amber-50 text-amber-800",
    cyan: "border-solana-cyan/30 bg-solana-cyan/10 text-cyan-900",
    emerald: "border-emerald-200 bg-emerald-50 text-emerald-800",
    slate: "border-slate-200 bg-slate-50 text-slate-700"
  }[tone];

  return <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${styles}`}>{label}</span>;
}
