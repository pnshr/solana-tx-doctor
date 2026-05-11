import {
  SOLANA_ERROR_CODES,
  classifySolanaError,
  explainErrorForDeveloper,
  explainErrorForUser,
  getErrorMetadata,
  getRecommendedFix,
  type ErrorSeverity,
  type SolanaErrorCode
} from "@solana-tx-doctor/classifier";

export type BadgeStatus =
  | "healthy"
  | "degraded"
  | "critical"
  | "success"
  | "warning"
  | "failed"
  | "info";

export type TransactionAttempt = {
  signature: string;
  status: "success" | "warning" | "failed";
  severity: ErrorSeverity;
  classification: SolanaErrorCode;
  classificationLabel: string;
  confidence: number;
  rpcEndpoint: string;
  latencyMs: number;
  retries: number;
  timestamp: string;
  landingStatus: string;
  userExplanation: string;
  developerExplanation: string;
  recommendedAction: string;
};

export type RpcEndpointHealth = {
  name: string;
  status: "healthy" | "degraded" | "critical";
  latencyMs: number;
  slotLag: number;
  recentBlockhashOk: boolean;
  notes: string;
};

export type ErrorBreakdownItem = {
  code: SolanaErrorCode;
  label: string;
  count: number;
  percentage: number;
  severity: ErrorSeverity;
  summary: string;
};

export type FailedClassification = {
  code: SolanaErrorCode;
  label: string;
  severity: ErrorSeverity;
  userExplanation: string;
  developerExplanation: string;
  recommendedAction: string;
};

type TransactionAttemptSeed = Omit<
  TransactionAttempt,
  | "classification"
  | "classificationLabel"
  | "confidence"
  | "severity"
  | "userExplanation"
  | "developerExplanation"
  | "recommendedAction"
> & {
  sampleError: string;
};

export const summaryMetrics = {
  transactionsObserved: 1284,
  successRate: 91.8,
  medianLandingMs: 820,
  p95LandingMs: 2780,
  failedAttempts: 83,
  retryRecovered: 47,
  rpcAvailability: 97.2,
  unhealthyRpcEndpoints: 1
};

export const rpcHealth: RpcEndpointHealth[] = [
  {
    name: "Primary devnet RPC",
    status: "healthy",
    latencyMs: 146,
    slotLag: 1,
    recentBlockhashOk: true,
    notes: "Fresh slots and recent blockhash requests are responding normally."
  },
  {
    name: "Fallback devnet RPC",
    status: "degraded",
    latencyMs: 412,
    slotLag: 9,
    recentBlockhashOk: true,
    notes: "Usable for retries, but slot freshness is behind the primary endpoint."
  },
  {
    name: "Public shared RPC",
    status: "critical",
    latencyMs: 1240,
    slotLag: 31,
    recentBlockhashOk: false,
    notes: "Rate limits and stale blockhash responses may prevent reliable landing."
  }
];

export const transactionAttempts: TransactionAttempt[] = [
  createTransactionAttempt({
    signature: "5KJp...x91A",
    status: "success",
    rpcEndpoint: "Primary devnet RPC",
    latencyMs: 930,
    retries: 1,
    timestamp: "2026-05-04T03:58:00.000Z",
    landingStatus: "Landed after retry",
    sampleError: "Dropped due to congestion: priority fee too low to be competitive"
  }),
  createTransactionAttempt({
    signature: "3ZMb...Pq8r",
    status: "failed",
    rpcEndpoint: "Fallback devnet RPC",
    latencyMs: 2800,
    retries: 2,
    timestamp: "2026-05-04T03:49:00.000Z",
    landingStatus: "Expired before confirmation",
    sampleError: "TransactionExpiredBlockheightExceededError: Signature expired: block height exceeded"
  }),
  createTransactionAttempt({
    signature: "9dQx...1aVc",
    status: "warning",
    rpcEndpoint: "Public shared RPC",
    latencyMs: 30000,
    retries: 2,
    timestamp: "2026-05-04T03:42:00.000Z",
    landingStatus: "Unknown confirmation",
    sampleError: "Transaction was not confirmed in 30.00 seconds. It is unknown if it succeeded."
  }),
  createTransactionAttempt({
    signature: "7Mwc...4Rt2",
    status: "failed",
    rpcEndpoint: "Primary devnet RPC",
    latencyMs: 410,
    retries: 0,
    timestamp: "2026-05-04T03:36:00.000Z",
    landingStatus: "Simulation failed",
    sampleError: "Program failed to complete: exceeded maximum number of instructions allowed"
  }),
  createTransactionAttempt({
    signature: "2AqL...8vDe",
    status: "failed",
    rpcEndpoint: "Primary devnet RPC",
    latencyMs: 520,
    retries: 0,
    timestamp: "2026-05-04T03:28:00.000Z",
    landingStatus: "Rejected by program",
    sampleError: "Program log: Error: invalid account data; custom program error: 0x1771"
  }),
  createTransactionAttempt({
    signature: "G7n2...s4Yp",
    status: "warning",
    rpcEndpoint: "Public shared RPC",
    latencyMs: 1240,
    retries: 1,
    timestamp: "2026-05-04T03:19:00.000Z",
    landingStatus: "Send delayed",
    sampleError: "429 Too Many Requests: rate limit exceeded by public RPC"
  }),
  createTransactionAttempt({
    signature: "4pQ9...Lm0c",
    status: "failed",
    rpcEndpoint: "Fallback devnet RPC",
    latencyMs: 740,
    retries: 0,
    timestamp: "2026-05-04T03:11:00.000Z",
    landingStatus: "Preflight failed",
    sampleError: "Transaction simulation failed: preflight failure before broadcast"
  }),
  createTransactionAttempt({
    signature: "8YtR...N2kz",
    status: "warning",
    rpcEndpoint: "Primary devnet RPC",
    latencyMs: 980,
    retries: 0,
    timestamp: "2026-05-04T03:03:00.000Z",
    landingStatus: "Needs manual review",
    sampleError: "Unexpected wallet adapter state while polling confirmation"
  })
];

export const errorBreakdown: ErrorBreakdownItem[] = [
  createErrorBreakdownItem("RPC_TIMEOUT", 24, 29),
  createErrorBreakdownItem("RPC_RATE_LIMIT", 17, 20),
  createErrorBreakdownItem("BLOCKHASH_EXPIRED", 14, 17),
  createErrorBreakdownItem("COMPUTE_LIMIT_EXCEEDED", 11, 13),
  createErrorBreakdownItem("PRIORITY_FEE_TOO_LOW", 9, 11),
  createErrorBreakdownItem("PROGRAM_ERROR", 8, 10)
];

export const failedClassifications: FailedClassification[] = SOLANA_ERROR_CODES.map((code) => {
  const metadata = getErrorMetadata(code);

  return {
    code,
    label: metadata.label,
    severity: metadata.severity,
    userExplanation: explainErrorForUser(code),
    developerExplanation: explainErrorForDeveloper(code),
    recommendedAction: getRecommendedFix(code)
  };
});

function createTransactionAttempt(seed: TransactionAttemptSeed): TransactionAttempt {
  const { sampleError, ...attempt } = seed;
  const classification = classifySolanaError(sampleError);

  return {
    ...attempt,
    severity: classification.severity,
    classification: classification.code,
    classificationLabel: classification.label,
    confidence: classification.confidence,
    userExplanation: classification.userExplanation,
    developerExplanation: classification.developerExplanation,
    recommendedAction: classification.recommendedFix
  };
}

function createErrorBreakdownItem(code: SolanaErrorCode, count: number, percentage: number): ErrorBreakdownItem {
  const metadata = getErrorMetadata(code);

  return {
    code,
    label: metadata.label,
    count,
    percentage,
    severity: metadata.severity,
    summary: explainErrorForDeveloper(code)
  };
}
