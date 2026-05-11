import {
  classifySolanaError,
  type ClassifiedSolanaError
} from "@solana-tx-doctor/classifier";

export const DEMO_EVENT_STORAGE_KEY = "solanaTxDoctor.latestDemoEvent";

export type DemoScenarioId =
  | "normal"
  | "forced-failure"
  | "slow-rpc"
  | "fallback-rpc"
  | "blockhash-expired"
  | "priority-fee-low";

export type DemoOutcome = "success" | "warning" | "failed";

export type DemoTimelineTone = DemoOutcome | "info";

export type DemoTimelineEvent = {
  title: string;
  detail: string;
  rpcUsed: string;
  latencyMs: number;
  tone: DemoTimelineTone;
};

export type DemoScenario = {
  id: DemoScenarioId;
  name: string;
  summary: string;
  primaryRpc: string;
  fallbackRpc: string;
  actionLabel: string;
  statusLabel: string;
  outcome: DemoOutcome;
  rpcUsed: string;
  latencyMs: number;
  retries: number;
  signature: string;
  sampleError: string | null;
  timeline: DemoTimelineEvent[];
};

export type DemoRunResult = DemoScenario & {
  classification: ClassifiedSolanaError | null;
  developerExplanation: string;
  userExplanation: string;
  recommendedFix: string;
  recordedAt: string;
};

export type DemoDashboardEvent = {
  scenarioName: string;
  statusLabel: string;
  outcome: DemoOutcome;
  rpcUsed: string;
  latencyMs: number;
  retries: number;
  classificationCode: string;
  classificationLabel: string;
  recommendedFix: string;
  recordedAt: string;
};

export const demoScenarios: DemoScenario[] = [
  {
    id: "normal",
    name: "Normal transaction flow",
    summary: "A clean devnet-style send that simulates, broadcasts, and confirms on the primary RPC.",
    primaryRpc: "Primary devnet RPC",
    fallbackRpc: "Fallback devnet RPC idle",
    actionLabel: "Send demo transaction",
    statusLabel: "Confirmed",
    outcome: "success",
    rpcUsed: "Primary devnet RPC",
    latencyMs: 640,
    retries: 0,
    signature: "5Demo...ok91",
    sampleError: null,
    timeline: [
      {
        title: "Transaction prepared",
        detail: "Mock wallet-free payload created for devnet.",
        rpcUsed: "local",
        latencyMs: 0,
        tone: "info"
      },
      {
        title: "Preflight simulation passed",
        detail: "No simulation error, compute issue, or blockhash warning detected.",
        rpcUsed: "Primary devnet RPC",
        latencyMs: 118,
        tone: "success"
      },
      {
        title: "Broadcast accepted",
        detail: "Primary RPC returned a signature without retry.",
        rpcUsed: "Primary devnet RPC",
        latencyMs: 284,
        tone: "success"
      },
      {
        title: "Confirmed",
        detail: "Transaction reached confirmed commitment.",
        rpcUsed: "Primary devnet RPC",
        latencyMs: 640,
        tone: "success"
      }
    ]
  },
  {
    id: "forced-failure",
    name: "Forced failed transaction",
    summary: "A deterministic program failure that shows developer and user-safe explanations.",
    primaryRpc: "Primary devnet RPC",
    fallbackRpc: "Fallback devnet RPC not used",
    actionLabel: "Send demo transaction",
    statusLabel: "Failed in simulation",
    outcome: "failed",
    rpcUsed: "Primary devnet RPC",
    latencyMs: 310,
    retries: 0,
    signature: "3Demo...fail",
    sampleError:
      "Transaction simulation failed: custom program error: 0x1771 program log: invalid account data",
    timeline: [
      {
        title: "Transaction prepared",
        detail: "Mock payload intentionally points at invalid account state.",
        rpcUsed: "local",
        latencyMs: 0,
        tone: "info"
      },
      {
        title: "Preflight simulation failed",
        detail: "The called program rejected the instruction before broadcast.",
        rpcUsed: "Primary devnet RPC",
        latencyMs: 310,
        tone: "failed"
      },
      {
        title: "Broadcast blocked",
        detail: "Solana TX Doctor avoided retrying a deterministic program error.",
        rpcUsed: "Primary devnet RPC",
        latencyMs: 310,
        tone: "failed"
      }
    ]
  },
  {
    id: "slow-rpc",
    name: "Slow RPC simulation",
    summary: "Primary RPC degrades, Solana TX Doctor classifies the timeout, then retries on fallback.",
    primaryRpc: "Primary devnet RPC degraded",
    fallbackRpc: "Fallback devnet RPC ready",
    actionLabel: "Send demo transaction",
    statusLabel: "Recovered on fallback",
    outcome: "warning",
    rpcUsed: "Fallback devnet RPC",
    latencyMs: 1480,
    retries: 1,
    signature: "7Demo...slow",
    sampleError: "sendRawTransaction timed out while confirming transaction; confirmation timeout",
    timeline: [
      {
        title: "Transaction prepared",
        detail: "Mock payload is valid and ready for devnet.",
        rpcUsed: "local",
        latencyMs: 0,
        tone: "info"
      },
      {
        title: "Primary RPC degraded",
        detail: "Confirmation exceeded the request deadline.",
        rpcUsed: "Primary devnet RPC",
        latencyMs: 960,
        tone: "warning"
      },
      {
        title: "Retry scheduled",
        detail: "Bounded retry selected fallback RPC instead of continuing to wait.",
        rpcUsed: "Primary devnet RPC",
        latencyMs: 1040,
        tone: "warning"
      },
      {
        title: "Fallback confirmed",
        detail: "Fallback RPC returned confirmation and preserved the user flow.",
        rpcUsed: "Fallback devnet RPC",
        latencyMs: 1480,
        tone: "success"
      }
    ]
  },
  {
    id: "fallback-rpc",
    name: "Fallback RPC simulation",
    summary: "Primary RPC is unavailable, the fallback endpoint handles send and confirmation.",
    primaryRpc: "Primary devnet RPC unavailable",
    fallbackRpc: "Fallback devnet RPC healthy",
    actionLabel: "Send demo transaction",
    statusLabel: "Confirmed by fallback",
    outcome: "warning",
    rpcUsed: "Fallback devnet RPC",
    latencyMs: 1220,
    retries: 1,
    signature: "9Demo...back",
    sampleError: "503 service unavailable from primary RPC provider",
    timeline: [
      {
        title: "Transaction prepared",
        detail: "Mock payload is valid and ready for devnet.",
        rpcUsed: "local",
        latencyMs: 0,
        tone: "info"
      },
      {
        title: "Primary send failed",
        detail: "Primary RPC returned service unavailable.",
        rpcUsed: "Primary devnet RPC",
        latencyMs: 420,
        tone: "failed"
      },
      {
        title: "Fallback selected",
        detail: "Retry moved to a healthy endpoint with the same signed payload.",
        rpcUsed: "Fallback devnet RPC",
        latencyMs: 680,
        tone: "warning"
      },
      {
        title: "Confirmed",
        detail: "Fallback endpoint reported confirmed commitment.",
        rpcUsed: "Fallback devnet RPC",
        latencyMs: 1220,
        tone: "success"
      }
    ]
  },
  {
    id: "blockhash-expired",
    name: "Blockhash expired simulation",
    summary: "A stale recent blockhash expires before confirmation, requiring rebuild and re-sign.",
    primaryRpc: "Primary devnet RPC",
    fallbackRpc: "Fallback devnet RPC available",
    actionLabel: "Send demo transaction",
    statusLabel: "Blockhash expired",
    outcome: "failed",
    rpcUsed: "Primary devnet RPC",
    latencyMs: 1720,
    retries: 0,
    signature: "2Demo...hash",
    sampleError:
      "TransactionExpiredBlockheightExceededError: Signature expired because block height exceeded",
    timeline: [
      {
        title: "Transaction prepared",
        detail: "Mock transaction was signed with an old blockhash.",
        rpcUsed: "local",
        latencyMs: 0,
        tone: "info"
      },
      {
        title: "Broadcast attempted",
        detail: "RPC accepted the signature but could not confirm before expiry.",
        rpcUsed: "Primary devnet RPC",
        latencyMs: 650,
        tone: "warning"
      },
      {
        title: "Blockhash expired",
        detail: "Retrying the same signed transaction would not repair this failure.",
        rpcUsed: "Primary devnet RPC",
        latencyMs: 1720,
        tone: "failed"
      }
    ]
  },
  {
    id: "priority-fee-low",
    name: "Priority fee too low simulation",
    summary: "A valid transaction is not competitive enough during congestion and needs a higher fee.",
    primaryRpc: "Primary devnet RPC",
    fallbackRpc: "Fallback devnet RPC available",
    actionLabel: "Send demo transaction",
    statusLabel: "Delayed by congestion",
    outcome: "warning",
    rpcUsed: "Primary devnet RPC",
    latencyMs: 2350,
    retries: 1,
    signature: "4Demo...prio",
    sampleError: "Dropped due to congestion: priority fee too low to be competitive",
    timeline: [
      {
        title: "Transaction prepared",
        detail: "Mock payload is valid but uses a low compute unit price.",
        rpcUsed: "local",
        latencyMs: 0,
        tone: "info"
      },
      {
        title: "Broadcast accepted",
        detail: "RPC returned a signature, but landing was delayed.",
        rpcUsed: "Primary devnet RPC",
        latencyMs: 510,
        tone: "success"
      },
      {
        title: "Landing delayed",
        detail: "The transaction was not competitive during congestion.",
        rpcUsed: "Primary devnet RPC",
        latencyMs: 2350,
        tone: "warning"
      },
      {
        title: "Fix identified",
        detail: "The app should estimate priority fees and rebuild before retrying.",
        rpcUsed: "local",
        latencyMs: 2350,
        tone: "warning"
      }
    ]
  }
];

export function getDemoScenario(id: DemoScenarioId): DemoScenario {
  return demoScenarios.find((scenario) => scenario.id === id) ?? demoScenarios[0];
}

export function buildDemoRunResult(id: DemoScenarioId): DemoRunResult {
  const scenario = getDemoScenario(id);
  const classification = scenario.sampleError ? classifySolanaError(scenario.sampleError) : null;

  return {
    ...scenario,
    classification,
    developerExplanation:
      classification?.developerExplanation ??
      "No transaction reliability issue was detected. Keep telemetry enabled so slow or dropped sends are still visible.",
    userExplanation:
      classification?.userExplanation ??
      "The transaction completed normally. No action is needed.",
    recommendedFix:
      classification?.recommendedFix ??
      "Continue using devnet defaults, health checks, and bounded confirmation polling.",
    recordedAt: new Date().toISOString()
  };
}

export function toDemoDashboardEvent(result: DemoRunResult): DemoDashboardEvent {
  return {
    scenarioName: result.name,
    statusLabel: result.statusLabel,
    outcome: result.outcome,
    rpcUsed: result.rpcUsed,
    latencyMs: result.latencyMs,
    retries: result.retries,
    classificationCode: result.classification?.code ?? "NO_ERROR",
    classificationLabel: result.classification?.label ?? "No error detected",
    recommendedFix: result.recommendedFix,
    recordedAt: result.recordedAt
  };
}
