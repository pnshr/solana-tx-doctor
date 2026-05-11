"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  CheckCircle2,
  Clock3,
  Clipboard,
  Database,
  FileText,
  FlaskConical,
  RadioTower,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldAlert
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { StatusBadge } from "@/components/status-badge";

type DiagnoseMode = "signature" | "raw-error";
type RuntimeMode = "mock" | "live";
type AppStatus = "success" | "warning" | "failed";
type BadgeStatus = "healthy" | "degraded" | "critical" | "success" | "warning" | "failed" | "info";

type UiDiagnosis = {
  mode: DiagnoseMode;
  status: AppStatus;
  statusLabel: string;
  signature: string | null;
  classification: string | null;
  classificationLabel: string;
  classificationConfidence: number | null;
  severity: "info" | "warning" | "critical";
  rpcUsed: string | null;
  latencyMs: number | null;
  retryCount: number;
  confirmationStatus: string | null;
  transactionFound: boolean | null;
  slot: number | null;
  contextSlot: number | null;
  transactionSlot: number | null;
  blockTime: number | null;
  feeLamports: number | null;
  computeUnitsConsumed: number | null;
  recentBlockhash: string | null;
  blockhashValid: boolean | null;
  matchedSignals: string[];
  userExplanation: string;
  developerExplanation: string;
  recommendedFix: string;
  evidence: string[];
  rawError: string | null;
};

type DiagnoseResponse = {
  runtimeMode: RuntimeMode;
  cluster: string;
  checkedAt: string;
  savedToHistory: boolean;
  saveMessage: string | null;
  diagnosis: UiDiagnosis;
};

type RpcHealthCheck = {
  name: string;
  status: "success" | "failure";
  latencyMs: number | null;
  value: string | number | boolean | null;
  message: string;
};

type RpcEndpointHealth = {
  rpcUsed: "primary" | "fallback";
  status: "healthy" | "degraded" | "critical";
  success: boolean;
  latencyMs: number | null;
  slot: number | null;
  slotDrift: number | null;
  blockHeight: number | null;
  recentBlockhashOk: boolean;
  note: string;
  checks: RpcHealthCheck[];
};

type RpcHealthResponse = {
  cluster: string;
  mode: RuntimeMode;
  checkedAt: string;
  status: "healthy" | "degraded" | "critical";
  endpoints: RpcEndpointHealth[];
  recommendation: string;
};

type TxDoctorAppProps = {
  initialRuntimeMode: RuntimeMode;
  cluster: string;
  sampleSignature: string;
};

const sampleErrors = [
  {
    label: "Expired blockhash",
    value: "TransactionExpiredBlockheightExceededError: Signature expired because block height exceeded"
  },
  {
    label: "RPC timeout",
    value: "Transaction was not confirmed in 30.00 seconds. It is unknown if it succeeded."
  },
  {
    label: "Priority fee",
    value: "Dropped due to congestion: priority fee too low to be competitive"
  },
  {
    label: "Program error",
    value: "Transaction simulation failed: custom program error: 0x1771 program log: invalid account data"
  }
];

export function TxDoctorApp({ initialRuntimeMode, cluster, sampleSignature }: TxDoctorAppProps) {
  const [mode, setMode] = useState<DiagnoseMode>("signature");
  const [signature, setSignature] = useState(sampleSignature);
  const [rawError, setRawError] = useState(sampleErrors[0]?.value ?? "");
  const [saveToHistory, setSaveToHistory] = useState(true);
  const [diagnosisResponse, setDiagnosisResponse] = useState<DiagnoseResponse | null>(null);
  const [diagnosisError, setDiagnosisError] = useState<string | null>(null);
  const [isDiagnosing, setIsDiagnosing] = useState(false);
  const [health, setHealth] = useState<RpcHealthResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [isHealthLoading, setIsHealthLoading] = useState(false);

  const activeRuntimeMode = diagnosisResponse?.runtimeMode ?? health?.mode ?? initialRuntimeMode;
  const activeCluster = diagnosisResponse?.cluster ?? health?.cluster ?? cluster;
  const canSave = mode === "signature" || signature.trim().length > 0;

  useEffect(() => {
    void refreshRpcHealth();
  }, []);

  async function handleDiagnose() {
    setIsDiagnosing(true);
    setDiagnosisError(null);

    try {
      const response = await fetch("/api/diagnose", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          mode,
          signature,
          rawError,
          saveToHistory: saveToHistory && canSave
        })
      });

      const payload = (await response.json()) as DiagnoseResponse | { error?: string };

      if (!response.ok) {
        throw new Error("error" in payload && payload.error ? payload.error : "Diagnosis request failed.");
      }

      setDiagnosisResponse(payload as DiagnoseResponse);
    } catch (error) {
      setDiagnosisError(error instanceof Error ? error.message : "Diagnosis request failed.");
    } finally {
      setIsDiagnosing(false);
    }
  }

  async function refreshRpcHealth() {
    setIsHealthLoading(true);
    setHealthError(null);

    try {
      const response = await fetch("/api/rpc-health");
      const payload = (await response.json()) as RpcHealthResponse | { error?: string };

      if (!response.ok) {
        throw new Error("error" in payload && payload.error ? payload.error : "RPC health request failed.");
      }

      setHealth(payload as RpcHealthResponse);
    } catch (error) {
      setHealthError(error instanceof Error ? error.message : "RPC health request failed.");
    } finally {
      setIsHealthLoading(false);
    }
  }

  return (
    <div className="w-full max-w-full min-w-0 space-y-5 lg:space-y-6">
      <section className="grid w-full max-w-full min-w-0 items-start gap-5 xl:grid-cols-[0.92fr_1.08fr]">
        <div className="glass-panel rounded-lg border border-white/80 p-5 shadow-panel">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-solana-cyan/30 bg-solana-cyan/10 text-cyan-800">
                <Search size={19} aria-hidden="true" />
              </div>
              <div>
              <h2 className="text-base font-semibold text-slate-950">Diagnosis input</h2>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                Signature lookup or raw error classification.
              </p>
              </div>
            </div>
            <RuntimePill mode={activeRuntimeMode} cluster={activeCluster} />
          </div>

          <div className="mt-5 grid grid-cols-2 rounded-md border border-slate-200 bg-slate-100/70 p-1">
            <ModeButton
              active={mode === "signature"}
              icon={Search}
              label="Signature"
              onClick={() => setMode("signature")}
            />
            <ModeButton
              active={mode === "raw-error"}
              icon={FileText}
              label="Raw error"
              onClick={() => setMode("raw-error")}
            />
          </div>

          <div className="mt-5 space-y-5">
            <div>
              <label className="text-sm font-semibold text-slate-800" htmlFor="tx-signature">
                {mode === "signature" ? "Transaction signature" : "Optional signature for history"}
              </label>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <input
                  id="tx-signature"
                  value={signature}
                  onChange={(event) => setSignature(event.target.value)}
                  className="min-h-11 flex-1 rounded-md border border-slate-300 bg-white px-3 font-mono text-xs font-semibold text-slate-900 shadow-sm outline-none transition placeholder:font-sans placeholder:font-medium placeholder:text-slate-400 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100 sm:text-sm"
                  placeholder="Paste a Solana transaction signature"
                />
                <button
                  type="button"
                  onClick={() => setSignature(sampleSignature)}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-800 transition hover:border-cyan-200 hover:bg-cyan-50 hover:text-cyan-900"
                >
                  <Clipboard size={16} aria-hidden="true" />
                  Sample
                </button>
              </div>
            </div>

            {mode === "raw-error" ? (
              <div>
                <label className="text-sm font-semibold text-slate-800" htmlFor="raw-error">
                  Raw Solana, wallet, or RPC error
                </label>
                <textarea
                  id="raw-error"
                  value={rawError}
                  onChange={(event) => setRawError(event.target.value)}
                  className="mt-2 min-h-32 w-full resize-y rounded-md border border-slate-300 bg-white px-3 py-3 font-mono text-xs font-semibold leading-6 text-slate-900 shadow-sm outline-none transition placeholder:font-sans placeholder:font-medium placeholder:text-slate-400 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100 sm:text-sm"
                  placeholder="Paste transaction simulation logs, wallet adapter errors, or RPC failure text"
                />
                <div className="mt-3 flex flex-wrap gap-2">
                  {sampleErrors.map((sample) => (
                    <button
                      type="button"
                      key={sample.label}
                      onClick={() => setRawError(sample.value)}
                      className="inline-flex min-h-9 items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition hover:border-cyan-200 hover:bg-cyan-50 hover:text-cyan-900"
                    >
                      <FlaskConical size={14} aria-hidden="true" />
                      {sample.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="flex flex-col gap-3 rounded-md border border-slate-200 bg-slate-50/90 p-4 sm:flex-row sm:items-center sm:justify-between">
              <label className="flex items-start gap-3 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={saveToHistory}
                  disabled={!canSave}
                  onChange={(event) => setSaveToHistory(event.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-cyan-700 focus:ring-cyan-500"
                />
                <span>
                  Save diagnosis to local history
                  <span className="block text-xs font-normal leading-5 text-slate-500">
                    Dashboard history uses local JSON persistence on the server.
                  </span>
                </span>
              </label>
              <button
                type="button"
                onClick={handleDiagnose}
                disabled={isDiagnosing}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-solana-green px-4 text-sm font-semibold text-navy shadow-sm transition hover:bg-solana-green/90 disabled:cursor-not-allowed disabled:bg-slate-400 disabled:text-white"
              >
                {isDiagnosing ? <RotateCcw size={17} aria-hidden="true" /> : <ShieldAlert size={17} aria-hidden="true" />}
                {isDiagnosing ? "Diagnosing" : "Run diagnosis"}
              </button>
            </div>

            {diagnosisError ? (
              <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm leading-6 text-red-700">
                {diagnosisError}
              </div>
            ) : null}
          </div>
        </div>

        <DiagnosisPanel response={diagnosisResponse} isLoading={isDiagnosing} />
      </section>

      <section className="grid w-full max-w-full min-w-0 items-start gap-5 xl:grid-cols-[1.08fr_0.92fr]">
        <RpcHealthPanel
          health={health}
          error={healthError}
          isLoading={isHealthLoading}
          onRefresh={refreshRpcHealth}
        />
        <WorkflowPanel response={diagnosisResponse} />
      </section>
    </div>
  );
}

function ModeButton({
  active,
  icon: Icon,
  label,
  onClick
}: {
  active: boolean;
  icon: LucideIcon;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-3 text-sm font-semibold transition ${
        active
          ? "bg-white text-slate-950 shadow-sm ring-1 ring-slate-200/80"
          : "text-slate-600 hover:bg-white/70 hover:text-slate-900"
      }`}
    >
      <Icon size={16} aria-hidden="true" />
      {label}
    </button>
  );
}

function RuntimePill({ mode, cluster }: { mode: RuntimeMode; cluster: string }) {
  const isMock = mode === "mock";

  return (
    <div
      className={`flex w-fit items-center gap-2 rounded-md border px-3 py-2 text-sm font-semibold ${
        isMock
          ? "border-amber-200 bg-amber-50 text-amber-800"
          : "border-emerald-200 bg-emerald-50 text-emerald-800"
      }`}
    >
      <span className={`h-2 w-2 rounded-full ${isMock ? "bg-amber-500" : "bg-emerald-500"}`} aria-hidden="true" />
      {cluster} / {mode}
    </div>
  );
}

function DiagnosisPanel({ response, isLoading }: { response: DiagnoseResponse | null; isLoading: boolean }) {
  const diagnosis = response?.diagnosis ?? null;
  const badgeStatus: BadgeStatus = diagnosis?.status ?? "info";
  const checkedAtLabel = response ? formatTimestamp(response.checkedAt) : null;
  const historyMessage = response?.saveMessage ?? (response?.savedToHistory ? "Saved to local diagnosis history." : "Not saved.");

  return (
    <section className="glass-panel rounded-lg border border-white/80 p-5 shadow-panel" aria-live="polite">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-solana-green/30 bg-solana-green/10 text-emerald-800">
            <ShieldAlert size={19} aria-hidden="true" />
          </div>
          <div>
          <h2 className="text-base font-semibold text-slate-950">Diagnosis result</h2>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            {diagnosis
              ? `Checked ${checkedAtLabel}.`
              : isLoading
                ? "Solana TX Doctor is checking the input."
                : "Classification, evidence, and next action."}
          </p>
          </div>
        </div>
        <StatusBadge status={badgeStatus} />
      </div>

      {diagnosis ? (
        <div className="mt-5 space-y-5">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-3">
            <MetricCard icon={CheckCircle2} label="Status" value={diagnosis.statusLabel} />
            <MetricCard icon={ShieldAlert} label="Classification" value={diagnosis.classification ?? "NO_ERROR"} />
            <MetricCard icon={Clock3} label="Latency" value={diagnosis.latencyMs === null ? "n/a" : `${diagnosis.latencyMs} ms`} />
            <MetricCard icon={RotateCcw} label="Retries" value={diagnosis.retryCount.toString()} />
          </div>

          <div className="rounded-md border border-slate-200 bg-slate-50/90 p-4">
            <div className="grid gap-4 sm:grid-cols-[0.84fr_1.16fr]">
              <div>
                <p className="text-xs font-semibold uppercase text-slate-500">Signature</p>
                <code className="mt-2 block break-all rounded bg-white px-2 py-1 text-xs font-semibold text-slate-800">
                  {diagnosis.signature ?? "manual raw error"}
                </code>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase text-slate-500">History</p>
                <p className="mt-2 text-sm leading-6 text-slate-700">
                  {historyMessage}
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <ExplanationBlock label="User explanation" value={diagnosis.userExplanation} />
            <ExplanationBlock label="Developer explanation" value={diagnosis.developerExplanation} />
            <ExplanationBlock label="Recommended fix" value={diagnosis.recommendedFix} />
          </div>

          <EvidenceList title="Evidence" items={diagnosis.evidence} />
          <TechnicalFacts diagnosis={diagnosis} />
        </div>
      ) : (
        <div className="mt-5 rounded-md border border-dashed border-cyan-200 bg-cyan-50/40 p-5">
          <div className="flex gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-cyan-200 bg-white text-cyan-700">
              <Activity size={20} aria-hidden="true" />
            </div>
            <div>
              <p className="font-semibold text-slate-950">Ready for diagnosis</p>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                The app can diagnose pasted signatures, classify raw errors, and keep the dashboard history in sync.
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function RpcHealthPanel({
  health,
  error,
  isLoading,
  onRefresh
}: {
  health: RpcHealthResponse | null;
  error: string | null;
  isLoading: boolean;
  onRefresh: () => void;
}) {
  return (
    <section className="glass-panel rounded-lg border border-white/80 p-5 shadow-panel">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-solana-cyan/30 bg-solana-cyan/10 text-cyan-800">
            <RadioTower size={19} aria-hidden="true" />
          </div>
          <div>
          <h2 className="text-base font-semibold text-slate-950">RPC health</h2>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            Primary and fallback endpoint status.
          </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoading}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-solana-cyan/30 bg-solana-cyan/10 px-3 text-sm font-semibold text-cyan-950 transition hover:border-solana-cyan/60 hover:bg-solana-cyan/20 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
        >
          <RefreshCw size={16} aria-hidden="true" />
          {isLoading ? "Checking" : "Refresh"}
        </button>
      </div>

      {health ? (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-md border border-slate-200 bg-slate-50/90 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500">Overall</p>
              <p className="mt-1 text-sm font-semibold text-slate-950">
                {health.cluster} / {health.mode} / {formatTimestamp(health.checkedAt)}
              </p>
            </div>
            <StatusBadge status={health.status} />
          </div>

          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,19rem),1fr))] gap-3">
            {health.endpoints.map((endpoint) => (
              <div key={endpoint.rpcUsed} className="min-w-0 rounded-md border border-slate-200 bg-slate-50/90 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-semibold capitalize text-slate-950">{endpoint.rpcUsed} RPC</h3>
                    <p className="mt-1 text-sm leading-6 text-slate-600">{endpoint.note}</p>
                  </div>
                  <StatusBadge status={endpoint.status} />
                </div>
                <dl className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.25rem),1fr))] gap-3 text-sm">
                  <SmallFact label="Latency" value={endpoint.latencyMs === null ? "n/a" : `${endpoint.latencyMs} ms`} />
                  <SmallFact label="Slot drift" value={endpoint.slotDrift === null ? "n/a" : endpoint.slotDrift.toString()} />
                  <SmallFact label="Blockhash" value={endpoint.recentBlockhashOk ? "OK" : "Failing"} />
                </dl>
              </div>
            ))}
          </div>

          <p className="rounded-md border border-solana-cyan/30 bg-solana-cyan/10 p-4 text-sm leading-6 text-cyan-950">
            {health.recommendation}
          </p>
        </div>
      ) : (
        <div className="rounded-md border border-dashed border-slate-300 bg-slate-50/90 p-5 text-sm leading-6 text-slate-600">
          {error ?? "RPC health will appear after the first check."}
        </div>
      )}

      {error && health ? (
        <p className="mt-3 rounded-md border border-red-200 bg-red-50 p-3 text-sm leading-6 text-red-700">{error}</p>
      ) : null}
    </section>
  );
}

function WorkflowPanel({ response }: { response: DiagnoseResponse | null }) {
  const diagnosis = response?.diagnosis ?? null;
  const steps = useMemo(
    () => [
      {
        icon: Search,
        label: "Input",
        value: diagnosis ? (diagnosis.mode === "signature" ? "Signature lookup" : "Raw error classification") : "Ready"
      },
      {
        icon: RadioTower,
        label: "RPC",
        value: diagnosis?.rpcUsed ?? (diagnosis?.mode === "raw-error" ? "Not required" : "Configured endpoint")
      },
      {
        icon: ShieldAlert,
        label: "Cause",
        value: diagnosis?.classification ?? "Pending"
      },
      {
        icon: Save,
        label: "History",
        value: response?.savedToHistory ? "Saved" : response ? "Not saved" : "Waiting"
      }
    ],
    [diagnosis, response]
  );

  return (
    <section className="glass-panel rounded-lg border border-white/80 p-5 shadow-panel">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-950">User flow</h2>
          <p className="mt-1 text-sm leading-6 text-slate-600">Classifier output across app, history, SDK, and CLI.</p>
        </div>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-solana-green/30 bg-solana-green/10 text-emerald-800">
          <Database size={20} aria-hidden="true" />
        </div>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-3">
        {steps.map((step) => (
          <MetricCard key={step.label} icon={step.icon} label={step.label} value={step.value} />
        ))}
      </div>

      {diagnosis?.matchedSignals.length ? (
        <EvidenceList title="Matched signals" items={diagnosis.matchedSignals} compact />
      ) : (
        <div className="mt-5 rounded-md border border-slate-200 bg-slate-50/90 p-4 text-sm leading-6 text-slate-600">
          Matched classifier signals will appear here after diagnosis.
        </div>
      )}
    </section>
  );
}

function TechnicalFacts({ diagnosis }: { diagnosis: UiDiagnosis }) {
  const facts = [
    ["Confirmation", diagnosis.confirmationStatus ?? "n/a"],
    ["Transaction found", diagnosis.transactionFound === null ? "n/a" : diagnosis.transactionFound ? "yes" : "no"],
    ["RPC used", diagnosis.rpcUsed ?? "n/a"],
    ["Status slot", formatNumber(diagnosis.slot)],
    ["Context slot", formatNumber(diagnosis.contextSlot)],
    ["Transaction slot", formatNumber(diagnosis.transactionSlot)],
    ["Block time", diagnosis.blockTime === null ? "n/a" : formatTimestampSeconds(diagnosis.blockTime)],
    ["Fee", diagnosis.feeLamports === null ? "n/a" : `${diagnosis.feeLamports} lamports`],
    ["Compute", diagnosis.computeUnitsConsumed === null ? "n/a" : `${diagnosis.computeUnitsConsumed} CU`],
    ["Blockhash valid", diagnosis.blockhashValid === null ? "n/a" : diagnosis.blockhashValid ? "yes" : "no"]
  ];

  return (
    <div>
      <p className="text-xs font-semibold uppercase text-slate-500">Technical facts</p>
      <dl className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-3">
        {facts.map(([label, value]) => (
          <SmallFact key={label} label={label} value={value} />
        ))}
      </dl>
      {diagnosis.recentBlockhash ? (
        <code className="mt-3 block break-all rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800">
          recent blockhash: {diagnosis.recentBlockhash}
        </code>
      ) : null}
    </div>
  );
}

function MetricCard({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <div className="rounded-md border border-slate-200 bg-slate-50/90 p-3">
      <div className="flex items-center gap-2 text-slate-500">
        <Icon size={15} aria-hidden="true" />
        <p className="text-xs font-semibold uppercase">{label}</p>
      </div>
      <p className="mt-2 break-words text-sm font-semibold text-slate-950">{value}</p>
    </div>
  );
}

function SmallFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-slate-200 bg-white p-3 shadow-[0_1px_0_rgba(15,23,42,0.03)]">
      <dt className="text-xs font-semibold uppercase text-slate-500">{label}</dt>
      <dd className="mt-1 break-words text-sm font-semibold text-slate-900">{value}</dd>
    </div>
  );
}

function ExplanationBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-slate-200 bg-slate-50/90 p-4">
      <p className="text-xs font-semibold uppercase text-slate-500">{label}</p>
      <p className="mt-2 text-sm leading-6 text-slate-700">{value}</p>
    </div>
  );
}

function EvidenceList({ title, items, compact = false }: { title: string; items: string[]; compact?: boolean }) {
  return (
    <div className={compact ? "mt-5" : ""}>
      <p className="text-xs font-semibold uppercase text-slate-500">{title}</p>
      <ul className="mt-3 space-y-2">
        {items.map((item) => (
          <li key={item} className="rounded-md border border-slate-200 bg-slate-50/90 px-3 py-2 text-sm leading-6 text-slate-700">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function formatNumber(value: number | null): string {
  return value === null ? "n/a" : value.toLocaleString();
}

function formatTimestamp(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  }).format(date);
}

function formatTimestampSeconds(value: number): string {
  return formatTimestamp(new Date(value * 1000).toISOString());
}
