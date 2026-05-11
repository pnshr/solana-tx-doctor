export const SOLANA_ERROR_CODES = [
  "RPC_RATE_LIMIT",
  "RPC_TIMEOUT",
  "RPC_UNAVAILABLE",
  "BLOCKHASH_EXPIRED",
  "SIMULATION_FAILED",
  "INSUFFICIENT_FUNDS",
  "COMPUTE_LIMIT_EXCEEDED",
  "PRIORITY_FEE_TOO_LOW",
  "PROGRAM_ERROR",
  "USER_REJECTED",
  "SIGNATURE_NOT_FOUND",
  "WRONG_CLUSTER",
  "UNKNOWN_ERROR"
] as const;

export type SolanaErrorCode = (typeof SOLANA_ERROR_CODES)[number];

export type ErrorSeverity = "info" | "warning" | "critical";

export type SolanaErrorInput = unknown;

export type ErrorClassificationMetadata = {
  code: SolanaErrorCode;
  label: string;
  severity: ErrorSeverity;
  userExplanation: string;
  developerExplanation: string;
  recommendedFix: string;
};

export type ClassifiedSolanaError = ErrorClassificationMetadata & {
  confidence: number;
  matchedSignals: string[];
  rawMessage: string;
};

type MatchCheck = {
  signal: string;
  pattern: RegExp;
};

type MatchRule = {
  code: SolanaErrorCode;
  confidence: number;
  checks: MatchCheck[];
};

export const ERROR_METADATA: Record<SolanaErrorCode, ErrorClassificationMetadata> = {
  RPC_RATE_LIMIT: {
    code: "RPC_RATE_LIMIT",
    label: "RPC rate limit",
    severity: "warning",
    developerExplanation:
      "The RPC endpoint returned too many requests. Add throttling, caching, batching, or use a dedicated RPC provider.",
    userExplanation: "The app's network provider is overloaded. Please wait a moment and try again.",
    recommendedFix: "Use a backend RPC proxy, rate limiter, cache, and fallback provider."
  },
  RPC_TIMEOUT: {
    code: "RPC_TIMEOUT",
    label: "RPC timeout",
    severity: "warning",
    developerExplanation:
      "The RPC endpoint did not answer before the request deadline. Retry with bounded backoff and compare results through a fallback endpoint.",
    userExplanation: "The network request took too long. Please try again in a moment.",
    recommendedFix: "Add request timeouts, bounded retries, and fallback RPC status checks."
  },
  RPC_UNAVAILABLE: {
    code: "RPC_UNAVAILABLE",
    label: "RPC unavailable",
    severity: "critical",
    developerExplanation:
      "The RPC endpoint was unreachable or returned a gateway/server availability error.",
    userExplanation: "The app cannot reach its Solana network provider right now. Please try again shortly.",
    recommendedFix: "Fail over to a healthy RPC endpoint and alert on repeated provider failures."
  },
  BLOCKHASH_EXPIRED: {
    code: "BLOCKHASH_EXPIRED",
    label: "Blockhash expired",
    severity: "critical",
    developerExplanation:
      "The transaction used an expired recent blockhash. Refresh the blockhash immediately before signing and sending.",
    userExplanation: "Your transaction took too long to reach the network. Your funds were not lost. Please try again.",
    recommendedFix: "Fetch a fresh blockhash, re-sign the transaction, and resend."
  },
  SIMULATION_FAILED: {
    code: "SIMULATION_FAILED",
    label: "Simulation failed",
    severity: "critical",
    developerExplanation:
      "Preflight simulation failed before broadcast. Inspect simulation logs to find the failing instruction or account state.",
    userExplanation: "The app detected a problem before sending the transaction. Your funds were not moved.",
    recommendedFix: "Surface simulation logs, fix the instruction or account inputs, then simulate again."
  },
  INSUFFICIENT_FUNDS: {
    code: "INSUFFICIENT_FUNDS",
    label: "Insufficient funds",
    severity: "critical",
    developerExplanation:
      "The fee payer or source account does not have enough SOL or tokens for the requested transfer and fees.",
    userExplanation: "This wallet does not have enough balance to complete the transaction and pay network fees.",
    recommendedFix: "Check fee payer, rent, token balances, and estimated network fees before signing."
  },
  COMPUTE_LIMIT_EXCEEDED: {
    code: "COMPUTE_LIMIT_EXCEEDED",
    label: "Compute limit exceeded",
    severity: "critical",
    developerExplanation:
      "The transaction consumed more compute units than allocated or exceeded the runtime instruction budget.",
    userExplanation: "The transaction needs more network compute than the app requested.",
    recommendedFix: "Raise the compute unit limit or reduce the compute cost of the instruction path."
  },
  PRIORITY_FEE_TOO_LOW: {
    code: "PRIORITY_FEE_TOO_LOW",
    label: "Priority fee too low",
    severity: "info",
    developerExplanation:
      "The transaction appears valid but may not be competitive enough to land quickly during congestion.",
    userExplanation: "The transaction may need a higher network priority fee to complete quickly.",
    recommendedFix: "Estimate current priority fees and retry with a higher compute unit price."
  },
  PROGRAM_ERROR: {
    code: "PROGRAM_ERROR",
    label: "Program error",
    severity: "critical",
    developerExplanation:
      "The called Solana program returned a runtime, account, constraint, or custom instruction error.",
    userExplanation: "The app's on-chain program rejected the transaction. Your funds were not lost.",
    recommendedFix: "Inspect program logs, custom error codes, account constraints, and instruction data."
  },
  USER_REJECTED: {
    code: "USER_REJECTED",
    label: "User rejected",
    severity: "info",
    developerExplanation:
      "The connected wallet reported that the user declined or cancelled the signing request.",
    userExplanation: "The transaction was cancelled in your wallet.",
    recommendedFix: "Do not retry automatically. Let the user review the action and submit again."
  },
  SIGNATURE_NOT_FOUND: {
    code: "SIGNATURE_NOT_FOUND",
    label: "Signature not found",
    severity: "warning",
    developerExplanation:
      "The RPC endpoint could not find the transaction signature in its recent status or transaction history.",
    userExplanation: "The app cannot find this transaction on the network yet.",
    recommendedFix: "Poll multiple RPC endpoints, verify the cluster, and retry lookup before declaring failure."
  },
  WRONG_CLUSTER: {
    code: "WRONG_CLUSTER",
    label: "Wrong cluster",
    severity: "warning",
    developerExplanation:
      "The transaction or account lookup appears to target a different Solana cluster than the one that produced the signature or address.",
    userExplanation: "The app is looking on the wrong Solana network for this transaction.",
    recommendedFix: "Verify devnet/testnet/mainnet configuration across wallet, RPC, dashboard, CLI, and SDK."
  },
  UNKNOWN_ERROR: {
    code: "UNKNOWN_ERROR",
    label: "Unknown error",
    severity: "warning",
    developerExplanation:
      "The available message, logs, and RPC response do not match a known Solana TX Doctor classification yet.",
    userExplanation: "The app could not identify the exact issue. Please try again or share the error with support.",
    recommendedFix: "Capture raw logs, simulation output, RPC endpoint, cluster, and wallet adapter details."
  }
};

const MATCH_RULES: MatchRule[] = [
  {
    code: "USER_REJECTED",
    confidence: 0.96,
    checks: [
      { signal: "wallet user rejected request", pattern: /user rejected|user denied|declined|rejected the request/i },
      { signal: "wallet approval cancelled", pattern: /wallet.*(reject|cancel|declin|denied)|approval.*(reject|cancel|denied)/i }
    ]
  },
  {
    code: "RPC_RATE_LIMIT",
    confidence: 0.95,
    checks: [
      { signal: "HTTP 429", pattern: /\b429\b/i },
      { signal: "rate limit", pattern: /rate[- ]?limit|too many requests|request limit|quota exceeded|throttl/i }
    ]
  },
  {
    code: "RPC_TIMEOUT",
    confidence: 0.91,
    checks: [
      { signal: "request timeout", pattern: /timed? ?out|timeout|etimedout|deadline exceeded/i },
      { signal: "confirmation timeout", pattern: /not confirmed in|confirmation.*expired|confirmation.*timeout/i }
    ]
  },
  {
    code: "RPC_UNAVAILABLE",
    confidence: 0.9,
    checks: [
      { signal: "HTTP gateway/server unavailable", pattern: /\b(502|503|504)\b|bad gateway|gateway timeout|service unavailable/i },
      { signal: "network unreachable", pattern: /econnrefused|econnreset|enotfound|eai_again|network error|failed to fetch|fetch failed/i }
    ]
  },
  {
    code: "BLOCKHASH_EXPIRED",
    confidence: 0.96,
    checks: [
      { signal: "blockhash not found", pattern: /blockhash not found|blockhash.*expired|expired.*blockhash|BlockhashNotFound/i },
      { signal: "block height exceeded", pattern: /block height exceeded|last valid block height|TransactionExpiredBlockheightExceededError/i }
    ]
  },
  {
    code: "INSUFFICIENT_FUNDS",
    confidence: 0.95,
    checks: [
      { signal: "insufficient funds", pattern: /insufficient (funds|lamports|balance)|not enough (sol|lamports|balance|tokens)/i },
      { signal: "debit without credit", pattern: /attempt to debit.*no record of a prior credit/i }
    ]
  },
  {
    code: "COMPUTE_LIMIT_EXCEEDED",
    confidence: 0.94,
    checks: [
      { signal: "compute budget exceeded", pattern: /computational budget exceeded|compute budget exceeded|compute units? exceeded|ComputeBudgetExceeded/i },
      { signal: "runtime instruction limit", pattern: /exceeded maximum number of instructions|program failed to complete|consumed \d+ of \d+ compute units/i }
    ]
  },
  {
    code: "PRIORITY_FEE_TOO_LOW",
    confidence: 0.82,
    checks: [
      { signal: "priority fee too low", pattern: /priority fee.*too low|fee.*too low|compute unit price.*too low|not enough priority/i },
      { signal: "not competitive during congestion", pattern: /not competitive|dropped due to congestion|congestion.*fee|would exceed max block cost/i }
    ]
  },
  {
    code: "WRONG_CLUSTER",
    confidence: 0.88,
    checks: [
      { signal: "cluster mismatch", pattern: /wrong cluster|cluster mismatch|genesis hash.*mismatch|invalid genesis hash/i },
      { signal: "lookup on another cluster", pattern: /not found on (devnet|testnet|mainnet)|expected (devnet|testnet|mainnet)/i }
    ]
  },
  {
    code: "SIGNATURE_NOT_FOUND",
    confidence: 0.84,
    checks: [
      { signal: "signature missing", pattern: /signature.*not found|transaction.*not found|getSignatureStatuses.*null/i },
      { signal: "missing transaction history", pattern: /could not find transaction|no transaction found/i }
    ]
  },
  {
    code: "PROGRAM_ERROR",
    confidence: 0.86,
    checks: [
      { signal: "custom program error", pattern: /custom program error|program error|AnchorError|InstructionError/i },
      { signal: "program rejected instruction", pattern: /program \w+ failed|program log: error|invalid account data|account not initialized|constraint\w*|ownermismatch/i }
    ]
  },
  {
    code: "SIMULATION_FAILED",
    confidence: 0.82,
    checks: [
      { signal: "transaction simulation failed", pattern: /transaction simulation failed|simulation failed|simulateTransaction/i },
      { signal: "preflight failed", pattern: /preflight failure|preflight failed|failed to simulate/i }
    ]
  }
];

export function classifySolanaError(input: SolanaErrorInput): ClassifiedSolanaError {
  const rawMessage = normalizeInput(input);
  const directCode = findKnownCode(rawMessage);

  if (directCode) {
    return buildClassification(directCode, 1, ["known error code"], rawMessage);
  }

  for (const rule of MATCH_RULES) {
    const matchedSignals = rule.checks
      .filter((check) => check.pattern.test(rawMessage))
      .map((check) => check.signal);

    if (matchedSignals.length > 0) {
      const confidence = clampConfidence(rule.confidence + (matchedSignals.length - 1) * 0.03);
      return buildClassification(rule.code, confidence, matchedSignals, rawMessage);
    }
  }

  return buildClassification("UNKNOWN_ERROR", rawMessage.trim().length > 0 ? 0.25 : 0.1, [], rawMessage);
}

export function explainErrorForUser(errorCode: SolanaErrorCode): string {
  return getErrorMetadata(errorCode).userExplanation;
}

export function explainErrorForDeveloper(errorCode: SolanaErrorCode): string {
  return getErrorMetadata(errorCode).developerExplanation;
}

export function getRecommendedFix(errorCode: SolanaErrorCode): string {
  return getErrorMetadata(errorCode).recommendedFix;
}

export function getErrorMetadata(errorCode: SolanaErrorCode): ErrorClassificationMetadata {
  return ERROR_METADATA[errorCode] ?? ERROR_METADATA.UNKNOWN_ERROR;
}

export function isSolanaErrorCode(value: string): value is SolanaErrorCode {
  return (SOLANA_ERROR_CODES as readonly string[]).includes(value);
}

function buildClassification(
  code: SolanaErrorCode,
  confidence: number,
  matchedSignals: string[],
  rawMessage: string
): ClassifiedSolanaError {
  return {
    ...getErrorMetadata(code),
    confidence: clampConfidence(confidence),
    matchedSignals,
    rawMessage
  };
}

function findKnownCode(rawMessage: string): SolanaErrorCode | null {
  return SOLANA_ERROR_CODES.find((code) => new RegExp(`\\b${code}\\b`, "i").test(rawMessage)) ?? null;
}

function clampConfidence(confidence: number): number {
  return Math.max(0, Math.min(1, Number(confidence.toFixed(2))));
}

function normalizeInput(input: unknown): string {
  if (input === null || input === undefined) {
    return "";
  }

  if (typeof input === "string") {
    return input;
  }

  if (input instanceof Error) {
    const cause = "cause" in input ? normalizeInput(input.cause) : "";
    return [input.name, input.message, input.stack, cause].filter(Boolean).join(" ");
  }

  if (typeof input === "number" || typeof input === "boolean" || typeof input === "bigint") {
    return String(input);
  }

  if (Array.isArray(input)) {
    return input.map((item) => normalizeInput(item)).join(" ");
  }

  if (typeof input === "object") {
    return normalizeObject(input, new WeakSet());
  }

  return String(input);
}

function normalizeObject(input: object, seen: WeakSet<object>): string {
  if (seen.has(input)) {
    return "";
  }

  seen.add(input);

  return Object.entries(input)
    .flatMap(([key, value]) => [key, normalizeInputValue(value, seen)])
    .filter(Boolean)
    .join(" ");
}

function normalizeInputValue(value: unknown, seen: WeakSet<object>): string {
  if (value === null || value === undefined) {
    return "";
  }

  if (typeof value === "object") {
    if (Array.isArray(value)) {
      return value.map((item) => normalizeInputValue(item, seen)).join(" ");
    }

    return normalizeObject(value, seen);
  }

  return String(value);
}
