import {
  classifySolanaError,
  explainErrorForDeveloper,
  explainErrorForUser,
  getErrorMetadata,
  getRecommendedFix,
  type ClassifiedSolanaError,
  type SolanaErrorCode
} from "@solana-tx-doctor/classifier";
import {
  clusterApiUrl,
  Connection,
  type Cluster,
  type Commitment,
  type SendOptions,
  type SignatureStatus,
  type Transaction,
  type TransactionConfirmationStatus,
  type TransactionError,
  type TransactionSignature,
  type VersionedTransactionResponse,
  type VersionedTransaction
} from "@solana/web3.js";
import { calculateRetryDelayMs, wait } from "./retry.js";

export {
  SOLANA_ERROR_CODES,
  classifySolanaError,
  explainErrorForDeveloper,
  explainErrorForUser,
  getErrorMetadata,
  getRecommendedFix,
  isSolanaErrorCode,
  type ClassifiedSolanaError,
  type ErrorClassificationMetadata,
  type ErrorSeverity,
  type SolanaErrorCode,
  type SolanaErrorInput
} from "@solana-tx-doctor/classifier";

export type TxDoctorCluster = Extract<Cluster, "devnet" | "mainnet-beta" | "testnet">;

export type TxDoctorClientConfig = {
  primaryRpcUrl?: string;
  fallbackRpcUrl?: string;
  cluster?: TxDoctorCluster;
  useMockData?: boolean;
  timeoutMs?: number;
  maxRetries?: number;
};

export type TxDoctorResolvedConfig = Required<
  Pick<TxDoctorClientConfig, "cluster" | "useMockData" | "timeoutMs" | "maxRetries" | "primaryRpcUrl">
> & {
  fallbackRpcUrl?: string;
};

export type TxDoctorRpcUsed = "primary" | "fallback";

export type TxDoctorStatus = "confirmed" | "failed" | "unknown";

export type TxDoctorLifecycleStage = "created" | "simulated" | "sent" | "retried" | "confirmed" | "failed";

export type TxDoctorLifecycleEvent = {
  stage: TxDoctorLifecycleStage;
  timestamp: string;
  rpcUsed?: TxDoctorRpcUsed;
  attempt?: number;
  signature?: string;
  latencyMs?: number;
  classification?: SolanaErrorCode;
  message?: string;
};

export type TxDoctorResult = {
  status: TxDoctorStatus;
  signature?: TransactionSignature;
  rpcUsed: TxDoctorRpcUsed | null;
  latencyMs: number;
  retryCount: number;
  classification: SolanaErrorCode | null;
  developerExplanation: string | null;
  userExplanation: string | null;
  recommendedFix: string | null;
  lifecycle: TxDoctorLifecycleEvent[];
  rawError?: string;
};

export type TxDoctorRecommendedActionCode =
  | "NONE"
  | "POLL_STATUS"
  | "RETRY_SAME_SIGNED_TRANSACTION"
  | "FAILOVER_AND_RETRY"
  | "REBUILD_AND_RESIGN"
  | "FIX_AND_RESIMULATE"
  | "DO_NOT_RETRY"
  | "VERIFY_CLUSTER"
  | "CHECK_RPC_HEALTH"
  | "INVESTIGATE";

export type TxDoctorRecommendedAction = {
  code: TxDoctorRecommendedActionCode;
  message: string;
  retryable: boolean;
  requiresNewSignature: boolean;
  safeToRetrySameSignedTransaction: boolean;
};

export type TxDoctorAttemptSummary = {
  stage: TxDoctorLifecycleStage;
  attempt?: number;
  rpcUsed?: TxDoctorRpcUsed;
  signature?: TransactionSignature;
  classification?: SolanaErrorCode;
  message?: string;
};

export type TxDoctorRetryFallbackResult = {
  attempted: boolean;
  retryCount: number;
  fallbackConfigured: boolean;
  fallbackUsed: boolean;
  recovered: boolean;
  retryable: boolean;
  reason: SolanaErrorCode | null;
  attempts: TxDoctorAttemptSummary[];
};

export type TxDoctorReliabilityDiagnosis = {
  status: TxDoctorStatus;
  signature?: TransactionSignature;
  rpcUsed: TxDoctorRpcUsed | null;
  classification: SolanaErrorCode | null;
  classificationConfidence: number | null;
  matchedSignals: string[];
  summary: string;
  evidence: string[];
  recommendedAction: TxDoctorRecommendedAction;
};

export type TxDoctorSendAndDiagnoseResult = TxDoctorResult & {
  diagnosis: TxDoctorReliabilityDiagnosis;
  retry: TxDoctorRetryFallbackResult;
  recommendedAction: TxDoctorRecommendedAction;
};

export type TxDoctorSignatureDiagnosis = TxDoctorResult & {
  confirmationStatus?: TransactionConfirmationStatus | "expired" | null;
  slot?: number | null;
  contextSlot?: number | null;
  confirmations?: number | null;
  transactionFound?: boolean;
  transactionSlot?: number | null;
  transactionVersion?: string | number | null;
  blockTime?: number | null;
  feeLamports?: number | null;
  computeUnitsConsumed?: number | null;
  recentBlockhash?: string | null;
  blockhashValid?: boolean | null;
  logErrorSignals?: string[];
  logs?: string[];
  matchedSignals?: string[];
  classificationConfidence?: number | null;
  evidence: string[];
};

export type RpcHealthStatus = "healthy" | "degraded" | "critical";

export type RpcHealthCheckName =
  | "latency"
  | "getSlot"
  | "getBlockHeight"
  | "getLatestBlockhash"
  | "slotFreshness";

export type RpcHealthCheckStatus = "success" | "failure";

export type RpcHealthCheck = {
  name: RpcHealthCheckName;
  status: RpcHealthCheckStatus;
  latencyMs: number | null;
  value: string | number | boolean | null;
  message: string;
  classification: SolanaErrorCode | null;
};

export type RpcEndpointHealth = {
  rpcUsed: TxDoctorRpcUsed;
  status: RpcHealthStatus;
  success: boolean;
  latencyMs: number | null;
  slot: number | null;
  slotDrift: number | null;
  blockHeight: number | null;
  latestBlockhash: string | null;
  lastValidBlockHeight: number | null;
  recentBlockhashOk: boolean;
  checks: RpcHealthCheck[];
  classification: SolanaErrorCode | null;
  developerExplanation: string | null;
  userExplanation: string | null;
  recommendedFix: string | null;
  note: string;
};

export type RpcHealthCheckResult = {
  cluster: TxDoctorCluster;
  mode: "mock" | "live";
  checkedAt: string;
  status: RpcHealthStatus;
  endpoints: RpcEndpointHealth[];
  recommendation: string;
};

export type SendAndConfirmWithDoctorOptions = TxDoctorClientConfig & {
  commitment?: Commitment;
  preflightCommitment?: Commitment;
  sendOptions?: SendOptions;
  simulate?: boolean;
  baseDelayMs?: number;
  maxDelayMs?: number;
  jitterRatio?: number;
  onLifecycleEvent?: (event: TxDoctorLifecycleEvent) => void;
};

export type SendAndDiagnoseOptions = SendAndConfirmWithDoctorOptions;

export type DiagnoseSignatureOptions = TxDoctorClientConfig & {
  commitment?: Commitment;
};

export type TxDoctorClient = {
  checkRpcHealth: (config?: TxDoctorClientConfig) => Promise<RpcHealthCheckResult>;
  classifySolanaError: typeof classifySolanaError;
  explainErrorForUser: typeof explainErrorForUser;
  explainErrorForDeveloper: typeof explainErrorForDeveloper;
  diagnoseSignature: (signature: string, options?: DiagnoseSignatureOptions) => Promise<TxDoctorSignatureDiagnosis>;
  sendAndConfirmWithDoctor: (
    transaction: Transaction | VersionedTransaction,
    options?: SendAndConfirmWithDoctorOptions
  ) => Promise<TxDoctorResult>;
  sendAndDiagnose?: (
    transaction: Transaction | VersionedTransaction,
    options?: SendAndDiagnoseOptions
  ) => Promise<TxDoctorSendAndDiagnoseResult>;
};

export type TxDoctorReliabilityClient = Omit<TxDoctorClient, "sendAndDiagnose"> & {
  sendAndDiagnose: (
    transaction: Transaction | VersionedTransaction,
    options?: SendAndDiagnoseOptions
  ) => Promise<TxDoctorSendAndDiagnoseResult>;
};

type RpcEndpoint = {
  rpcUsed: TxDoctorRpcUsed;
  connection: Connection;
};

const DEFAULT_CLUSTER: TxDoctorCluster = "devnet";
const DEFAULT_COMMITMENT: Commitment = "confirmed";
const DEFAULT_TIMEOUT_MS = 15_000;
const DEFAULT_MAX_RETRIES = 2;
const DEGRADED_LATENCY_MS = 500;
const CRITICAL_LATENCY_MS = 1_000;
const DEGRADED_SLOT_DRIFT = 5;
const CRITICAL_SLOT_DRIFT = 20;

const MOCK_SIGNATURE = "5MockSdkTxDoctor11111111111111111111111111111111111111";
const MOCK_ERROR =
  "TransactionExpiredBlockheightExceededError: Signature expired because block height exceeded";

export function createTxDoctorClient(config: TxDoctorClientConfig = {}): TxDoctorReliabilityClient {
  const baseConfig = resolveConfig(config);

  return {
    checkRpcHealth: (overrideConfig = {}) => checkRpcHealth(mergeConfig(baseConfig, overrideConfig)),
    classifySolanaError,
    explainErrorForUser,
    explainErrorForDeveloper,
    diagnoseSignature: (signature, options = {}) => diagnoseSignature(signature, mergeConfig(baseConfig, options)),
    sendAndConfirmWithDoctor: (transaction, options = {}) =>
      sendAndConfirmWithDoctor(transaction, mergeConfig(baseConfig, options)),
    sendAndDiagnose: (transaction, options = {}) => sendAndDiagnose(transaction, mergeConfig(baseConfig, options))
  };
}

export async function checkRpcHealth(config: TxDoctorClientConfig = {}): Promise<RpcHealthCheckResult> {
  const resolvedConfig = resolveConfig(config);

  if (resolvedConfig.useMockData) {
    return buildMockRpcHealth(resolvedConfig);
  }

  const endpoints = await Promise.all(getRpcEndpoints(resolvedConfig).map((endpoint) => probeRpcEndpoint(endpoint, resolvedConfig)));
  const maxSlot = Math.max(...endpoints.map((endpoint) => endpoint.slot ?? 0), 0);
  const finalizedEndpoints = endpoints.map((endpoint) => finalizeRpcEndpoint(endpoint, maxSlot));

  return {
    cluster: resolvedConfig.cluster,
    mode: "live",
    checkedAt: new Date().toISOString(),
    status: buildOverallRpcStatus(finalizedEndpoints),
    endpoints: finalizedEndpoints,
    recommendation: buildRpcRecommendation(finalizedEndpoints)
  };
}

export async function diagnoseSignature(
  signature: string,
  options: DiagnoseSignatureOptions = {}
): Promise<TxDoctorSignatureDiagnosis> {
  const resolvedConfig = resolveConfig(options);
  const startedAt = Date.now();

  if (resolvedConfig.useMockData) {
    return buildMockSignatureDiagnosis(signature);
  }

  let lastLookupError: unknown = null;

  for (const endpoint of getRpcEndpoints(resolvedConfig)) {
    let signatureStatus: SignatureStatus | null = null;
    let contextSlot: number | null = null;

    try {
      const response = await withTimeout(
        endpoint.connection.getSignatureStatuses([signature], {
          searchTransactionHistory: true
        }),
        resolvedConfig.timeoutMs,
        "getSignatureStatuses timed out"
      );

      signatureStatus = response.value[0];
      contextSlot = response.context.slot;
    } catch (error: unknown) {
      lastLookupError = error;
      const classification = classifySolanaError(error);

      if (shouldRetry(classification.code) && endpoint.rpcUsed === "primary" && resolvedConfig.fallbackRpcUrl) {
        continue;
      }

      return buildDiagnosisResult({
        status: "unknown",
        signature,
        rpcUsed: endpoint.rpcUsed,
        latencyMs: Date.now() - startedAt,
        classification,
        confirmationStatus: null,
        contextSlot,
        transactionFound: false,
        evidence: [
          `getSignatureStatuses failed on ${endpoint.rpcUsed} RPC.`,
          "The SDK could not reliably determine whether the signature landed.",
          "Check RPC health or retry lookup against another endpoint."
        ],
        rawError: formatError(error)
      });
    }

    const transactionLookup = await fetchTransactionForSignature(
      endpoint,
      signature,
      resolvedConfig,
      options.commitment ?? DEFAULT_COMMITMENT
    );

    if (transactionLookup.error) {
      lastLookupError = transactionLookup.error;
    }

    if (!signatureStatus && !transactionLookup.transaction) {
      continue;
    }

    const recentBlockhash = extractRecentBlockhash(transactionLookup.transaction);
    const blockhashLookup = recentBlockhash
      ? await fetchBlockhashValidity(endpoint, recentBlockhash, resolvedConfig, options.commitment ?? DEFAULT_COMMITMENT)
      : { blockhashValid: null, error: null };

    return buildLiveSignatureDiagnosis({
      signature,
      rpcUsed: endpoint.rpcUsed,
      latencyMs: Date.now() - startedAt,
      contextSlot,
      signatureStatus,
      transaction: transactionLookup.transaction,
      transactionLookupError: transactionLookup.error ?? null,
      recentBlockhash,
      blockhashValid: blockhashLookup.blockhashValid,
      blockhashLookupError: blockhashLookup.error
    });
  }

  const classification = classifySolanaError("signature not found getSignatureStatuses null");

  return buildDiagnosisResult({
    status: "unknown",
    signature,
    rpcUsed: resolvedConfig.fallbackRpcUrl ? "fallback" : "primary",
    latencyMs: Date.now() - startedAt,
    classification,
    confirmationStatus: null,
    transactionFound: false,
    evidence: [
      "No configured RPC returned a status for this signature.",
      "getTransaction did not return ledger details for this signature.",
      "The transaction may have been dropped before landing.",
      "The SDK may be pointed at the wrong cluster or an endpoint without enough transaction history.",
      ...(lastLookupError ? [`Last lookup error: ${truncateText(formatError(lastLookupError))}`] : [])
    ],
    rawError: lastLookupError ? formatError(lastLookupError) : undefined
  });
}

export async function sendAndConfirmWithDoctor(
  transaction: Transaction | VersionedTransaction,
  options: SendAndConfirmWithDoctorOptions = {}
): Promise<TxDoctorResult> {
  const resolvedConfig = resolveConfig(options);
  const startedAt = Date.now();
  const lifecycle: TxDoctorLifecycleEvent[] = [];
  const emit = createLifecycleEmitter(lifecycle, options.onLifecycleEvent);

  emit({ stage: "created", message: "Transaction received by Solana TX Doctor SDK." });

  if (resolvedConfig.useMockData) {
    return buildMockSendResult(resolvedConfig, startedAt, emit, lifecycle);
  }

  const endpoints = getRpcEndpoints(resolvedConfig);
  const shouldSimulate = options.simulate ?? true;

  if (shouldSimulate) {
    const simulationResult = await simulateWithDoctor(transaction, endpoints, resolvedConfig, options, emit, startedAt);

    if (simulationResult) {
      return { ...simulationResult, lifecycle };
    }
  }

  let retryCount = 0;
  let lastClassification: ClassifiedSolanaError | null = null;
  let lastError: unknown = null;
  let lastRpcUsed: TxDoctorRpcUsed = "primary";
  let lastSignature: TransactionSignature | undefined;

  for (let attempt = 0; attempt <= resolvedConfig.maxRetries; attempt += 1) {
    const endpoint = endpoints[Math.min(attempt, endpoints.length - 1)];
    lastRpcUsed = endpoint.rpcUsed;

    try {
      const rawTransaction = transaction.serialize();
      const signature = await withTimeout(
        endpoint.connection.sendRawTransaction(rawTransaction, {
          skipPreflight: false,
          preflightCommitment: options.preflightCommitment ?? DEFAULT_COMMITMENT,
          ...options.sendOptions
        }),
        resolvedConfig.timeoutMs,
        "sendRawTransaction timed out"
      );
      lastSignature = signature;

      emit({
        stage: "sent",
        rpcUsed: endpoint.rpcUsed,
        attempt,
        signature,
        latencyMs: Date.now() - startedAt
      });

      const confirmation = await withTimeout(
        endpoint.connection.confirmTransaction(signature, options.commitment ?? DEFAULT_COMMITMENT),
        resolvedConfig.timeoutMs,
        "confirmTransaction timed out"
      );

      if (confirmation.value.err) {
        throw confirmation.value.err;
      }

      emit({
        stage: "confirmed",
        rpcUsed: endpoint.rpcUsed,
        attempt,
        signature,
        latencyMs: Date.now() - startedAt
      });

      return {
        status: "confirmed",
        signature,
        rpcUsed: endpoint.rpcUsed,
        latencyMs: Date.now() - startedAt,
        retryCount,
        classification: lastClassification?.code ?? null,
        developerExplanation: lastClassification?.developerExplanation ?? null,
        userExplanation: lastClassification?.userExplanation ?? null,
        recommendedFix: lastClassification?.recommendedFix ?? null,
        lifecycle
      };
    } catch (error: unknown) {
      lastError = error;
      lastClassification = classifySolanaError(error);

      if (!shouldRetry(lastClassification.code) || attempt >= resolvedConfig.maxRetries) {
        break;
      }

      const delayMs = calculateRetryDelayMs({
        attempt,
        baseDelayMs: options.baseDelayMs,
        maxDelayMs: options.maxDelayMs,
        jitterRatio: options.jitterRatio
      });

      retryCount += 1;
      emit({
        stage: "retried",
        rpcUsed: endpoint.rpcUsed,
        attempt,
        signature: lastSignature,
        classification: lastClassification.code,
        message: `Retrying after ${delayMs}ms because ${lastClassification.code} was detected.`
      });
      await wait(delayMs);
    }
  }

  const finalClassification = lastClassification ?? classifySolanaError(lastError);
  const finalStatus: TxDoctorStatus = lastSignature && finalClassification.code === "RPC_TIMEOUT" ? "unknown" : "failed";

  emit({
    stage: "failed",
    rpcUsed: lastRpcUsed,
    signature: lastSignature,
    classification: finalClassification.code,
    latencyMs: Date.now() - startedAt,
    message: finalStatus === "unknown" ? "Confirmation timed out after the transaction was sent." : "Transaction failed."
  });

  return {
    status: finalStatus,
    signature: lastSignature,
    rpcUsed: lastRpcUsed,
    latencyMs: Date.now() - startedAt,
    retryCount,
    classification: finalClassification.code,
    developerExplanation: finalClassification.developerExplanation,
    userExplanation: finalClassification.userExplanation,
    recommendedFix: finalClassification.recommendedFix,
    lifecycle,
    rawError: formatError(lastError)
  };
}

export async function sendAndDiagnose(
  transaction: Transaction | VersionedTransaction,
  options: SendAndDiagnoseOptions = {}
): Promise<TxDoctorSendAndDiagnoseResult> {
  const resolvedConfig = resolveConfig(options);
  const result = await sendAndConfirmWithDoctor(transaction, options);

  return buildSendAndDiagnoseResult(result, resolvedConfig);
}

function resolveConfig(config: TxDoctorClientConfig = {}): TxDoctorResolvedConfig {
  const cluster = config.cluster ?? DEFAULT_CLUSTER;
  const primaryRpcUrl = config.primaryRpcUrl ?? clusterApiUrl(cluster);

  return {
    cluster,
    primaryRpcUrl,
    fallbackRpcUrl: config.fallbackRpcUrl,
    useMockData: config.useMockData ?? true,
    timeoutMs: normalizePositiveInteger(config.timeoutMs, DEFAULT_TIMEOUT_MS),
    maxRetries: normalizeNonNegativeInteger(config.maxRetries, DEFAULT_MAX_RETRIES)
  };
}

function mergeConfig<T extends TxDoctorClientConfig>(baseConfig: TxDoctorResolvedConfig, overrideConfig: T): T {
  return {
    ...baseConfig,
    ...overrideConfig
  };
}

function getRpcEndpoints(config: TxDoctorResolvedConfig): RpcEndpoint[] {
  const endpoints: RpcEndpoint[] = [
    {
      rpcUsed: "primary",
      connection: new Connection(config.primaryRpcUrl, {
        commitment: DEFAULT_COMMITMENT,
        disableRetryOnRateLimit: true
      })
    }
  ];

  if (config.fallbackRpcUrl) {
    endpoints.push({
      rpcUsed: "fallback",
      connection: new Connection(config.fallbackRpcUrl, {
        commitment: DEFAULT_COMMITMENT,
        disableRetryOnRateLimit: true
      })
    });
  }

  return endpoints;
}

async function probeRpcEndpoint(endpoint: RpcEndpoint, config: TxDoctorResolvedConfig): Promise<RpcEndpointHealth> {
  const startedAt = Date.now();
  const checks: RpcHealthCheck[] = [];

  const slotProbe = await runRpcMethodCheck("getSlot", () => endpoint.connection.getSlot(DEFAULT_COMMITMENT), config.timeoutMs);
  checks.push(slotProbe.check);

  const blockHeightProbe = await runRpcMethodCheck(
    "getBlockHeight",
    () => endpoint.connection.getBlockHeight(DEFAULT_COMMITMENT),
    config.timeoutMs
  );
  checks.push(blockHeightProbe.check);

  const blockhashProbe = await runRpcMethodCheck(
    "getLatestBlockhash",
    () => endpoint.connection.getLatestBlockhash(DEFAULT_COMMITMENT),
    config.timeoutMs,
    (value) => shortenHash(value.blockhash)
  );
  checks.push(blockhashProbe.check);

  const latencyMs = Date.now() - startedAt;
  const latencyCheck = buildLatencyCheck(latencyMs);
  const failedCheck = [...checks, latencyCheck].find((check) => check.status === "failure");
  const classification = failedCheck?.classification ? getErrorMetadata(failedCheck.classification) : null;
  const latestBlockhash = blockhashProbe.value?.blockhash ?? null;

  return {
    rpcUsed: endpoint.rpcUsed,
    status: failedCheck ? "critical" : latencyMs > DEGRADED_LATENCY_MS ? "degraded" : "healthy",
    success: !failedCheck,
    latencyMs,
    slot: slotProbe.value ?? null,
    slotDrift: 0,
    blockHeight: blockHeightProbe.value ?? null,
    latestBlockhash,
    lastValidBlockHeight: blockhashProbe.value?.lastValidBlockHeight ?? null,
    recentBlockhashOk: blockhashProbe.check.status === "success",
    checks: [latencyCheck, ...checks],
    classification: failedCheck?.classification ?? null,
    developerExplanation: classification?.developerExplanation ?? null,
    userExplanation: classification?.userExplanation ?? null,
    recommendedFix: classification?.recommendedFix ?? null,
    note: buildEndpointProbeNote(failedCheck, latencyMs)
  };
}

function finalizeRpcEndpoint(endpoint: RpcEndpointHealth, maxSlot: number): RpcEndpointHealth {
  const slotDrift = endpoint.slot === null ? null : Math.max(0, maxSlot - endpoint.slot);
  const slotFreshnessCheck = buildSlotFreshnessCheck(slotDrift);
  const checks = [...endpoint.checks.filter((check) => check.name !== "slotFreshness"), slotFreshnessCheck];
  const hasMethodFailure = checks.some(
    (check) => check.status === "failure" && check.name !== "latency" && check.name !== "slotFreshness"
  );
  const latencyMs = endpoint.latencyMs ?? Number.POSITIVE_INFINITY;
  let status: RpcHealthStatus = "healthy";

  if (hasMethodFailure || !endpoint.recentBlockhashOk || slotFreshnessCheck.status === "failure" || latencyMs > CRITICAL_LATENCY_MS) {
    status = "critical";
  } else if ((slotDrift ?? 0) > DEGRADED_SLOT_DRIFT || latencyMs > DEGRADED_LATENCY_MS) {
    status = "degraded";
  }

  const classificationCode = endpoint.classification ?? slotFreshnessCheck.classification;
  const classification = classificationCode ? getErrorMetadata(classificationCode) : null;

  return {
    ...endpoint,
    success: !hasMethodFailure && endpoint.recentBlockhashOk && latencyMs <= CRITICAL_LATENCY_MS && slotFreshnessCheck.status === "success",
    status,
    slotDrift,
    checks,
    classification: classificationCode,
    developerExplanation: endpoint.developerExplanation ?? classification?.developerExplanation ?? null,
    userExplanation: endpoint.userExplanation ?? classification?.userExplanation ?? null,
    recommendedFix: endpoint.recommendedFix ?? classification?.recommendedFix ?? null,
    note: buildRpcNote(status, endpoint.note, slotDrift)
  };
}

function buildMockRpcHealth(config: TxDoctorResolvedConfig): RpcHealthCheckResult {
  const endpoints: RpcEndpointHealth[] = [
    {
      rpcUsed: "primary",
      status: "healthy",
      success: true,
      latencyMs: 184,
      slot: 304_421_000,
      slotDrift: 0,
      blockHeight: 292_120_440,
      latestBlockhash: "7GgMockPrimaryBlockhash111111111111111111111111111",
      lastValidBlockHeight: 292_120_590,
      recentBlockhashOk: true,
      checks: [
        createMockRpcCheck("latency", "success", 184, 184, "Endpoint completed all RPC checks in 184ms."),
        createMockRpcCheck("getSlot", "success", 52, 304_421_000, "getSlot returned a fresh confirmed slot."),
        createMockRpcCheck("getBlockHeight", "success", 47, 292_120_440, "getBlockHeight returned the current confirmed block height."),
        createMockRpcCheck("getLatestBlockhash", "success", 85, "7Gg...111", "getLatestBlockhash returned a usable recent blockhash."),
        createMockRpcCheck("slotFreshness", "success", null, 0, "Primary RPC is at the freshest observed slot.")
      ],
      classification: null,
      developerExplanation: null,
      userExplanation: null,
      recommendedFix: null,
      note: "Fresh slots and recent blockhash requests are responding normally."
    }
  ];

  if (config.fallbackRpcUrl) {
    endpoints.push({
      rpcUsed: "fallback",
      status: "degraded",
      success: true,
      latencyMs: 690,
      slot: 304_420_988,
      slotDrift: 12,
      blockHeight: 292_120_428,
      latestBlockhash: "9QmMockFallbackBlockhash22222222222222222222222222",
      lastValidBlockHeight: 292_120_578,
      recentBlockhashOk: true,
      checks: [
        createMockRpcCheck("latency", "success", 690, 690, "Endpoint completed all RPC checks in 690ms."),
        createMockRpcCheck("getSlot", "success", 210, 304_420_988, "getSlot returned a confirmed slot."),
        createMockRpcCheck("getBlockHeight", "success", 188, 292_120_428, "getBlockHeight returned a confirmed block height."),
        createMockRpcCheck("getLatestBlockhash", "success", 292, "9Qm...222", "getLatestBlockhash returned a usable recent blockhash."),
        createMockRpcCheck("slotFreshness", "success", null, 12, "Fallback RPC is 12 slots behind the freshest observed endpoint.")
      ],
      classification: null,
      developerExplanation: null,
      userExplanation: null,
      recommendedFix: null,
      note: "Usable for backup reads, but too slow to prefer for fresh sends."
    });
  }

  return {
    cluster: config.cluster,
    mode: "mock",
    checkedAt: new Date().toISOString(),
    status: buildOverallRpcStatus(endpoints),
    endpoints,
    recommendation: buildRpcRecommendation(endpoints)
  };
}

async function runRpcMethodCheck<T>(
  name: Exclude<RpcHealthCheckName, "latency" | "slotFreshness">,
  action: () => Promise<T>,
  timeoutMs: number,
  formatValue: (value: T) => string | number | boolean | null = (value) =>
    typeof value === "string" || typeof value === "number" || typeof value === "boolean" ? value : null
): Promise<{ check: RpcHealthCheck; value: T | null; error: unknown | null }> {
  const startedAt = Date.now();

  try {
    const value = await withTimeout(action(), timeoutMs, `${name} timed out`);
    const latencyMs = Date.now() - startedAt;

    return {
      value,
      error: null,
      check: {
        name,
        status: "success",
        latencyMs,
        value: formatValue(value),
        message: buildRpcCheckSuccessMessage(name),
        classification: null
      }
    };
  } catch (error: unknown) {
    const classification = classifySolanaError(error);

    return {
      value: null,
      error,
      check: {
        name,
        status: "failure",
        latencyMs: Date.now() - startedAt,
        value: null,
        message: `${name} failed: ${formatError(error)}`,
        classification: classification.code
      }
    };
  }
}

function buildLatencyCheck(latencyMs: number): RpcHealthCheck {
  return {
    name: "latency",
    status: latencyMs > CRITICAL_LATENCY_MS ? "failure" : "success",
    latencyMs,
    value: latencyMs,
    message:
      latencyMs > CRITICAL_LATENCY_MS
        ? `Endpoint probe took ${latencyMs}ms, above the ${CRITICAL_LATENCY_MS}ms critical threshold.`
        : `Endpoint probe completed in ${latencyMs}ms.`,
    classification: latencyMs > CRITICAL_LATENCY_MS ? "RPC_TIMEOUT" : null
  };
}

function buildSlotFreshnessCheck(slotDrift: number | null): RpcHealthCheck {
  if (slotDrift === null) {
    return {
      name: "slotFreshness",
      status: "failure",
      latencyMs: null,
      value: null,
      message: "Slot freshness could not be compared because getSlot did not return a slot.",
      classification: "RPC_UNAVAILABLE"
    };
  }

  return {
    name: "slotFreshness",
    status: slotDrift > CRITICAL_SLOT_DRIFT ? "failure" : "success",
    latencyMs: null,
    value: slotDrift,
    message:
      slotDrift === 0
        ? "Endpoint is at the freshest observed slot."
        : `Endpoint is ${slotDrift} slot(s) behind the freshest observed endpoint.`,
    classification: slotDrift > CRITICAL_SLOT_DRIFT ? "RPC_UNAVAILABLE" : null
  };
}

function createMockRpcCheck(
  name: RpcHealthCheckName,
  status: RpcHealthCheckStatus,
  latencyMs: number | null,
  value: string | number | boolean | null,
  message: string
): RpcHealthCheck {
  return {
    name,
    status,
    latencyMs,
    value,
    message,
    classification: null
  };
}

function buildRpcCheckSuccessMessage(name: RpcHealthCheckName): string {
  if (name === "getSlot") {
    return "getSlot returned a confirmed slot.";
  }

  if (name === "getBlockHeight") {
    return "getBlockHeight returned a confirmed block height.";
  }

  if (name === "getLatestBlockhash") {
    return "getLatestBlockhash returned a recent blockhash and last valid block height.";
  }

  return "RPC check completed.";
}

function buildEndpointProbeNote(failedCheck: RpcHealthCheck | undefined, latencyMs: number): string {
  if (failedCheck) {
    return `${failedCheck.name} failed during RPC health probing.`;
  }

  if (latencyMs > DEGRADED_LATENCY_MS) {
    return "RPC responded to slot, block height, and latest blockhash checks, but latency is elevated.";
  }

  return "RPC responded to slot, block height, and latest blockhash checks.";
}

function buildMockSignatureDiagnosis(signature: string): TxDoctorSignatureDiagnosis {
  const classification = classifySolanaError(MOCK_ERROR);

  return buildDiagnosisResult({
    status: "failed",
    signature,
    rpcUsed: "primary",
    latencyMs: 220,
    classification,
    confirmationStatus: "expired",
    slot: null,
    contextSlot: 304_421_000,
    confirmations: null,
    transactionFound: false,
    transactionSlot: null,
    transactionVersion: null,
    blockTime: null,
    feeLamports: null,
    computeUnitsConsumed: null,
    recentBlockhash: null,
    blockhashValid: false,
    logErrorSignals: [],
    logs: [],
    evidence: [
      "No confirmed status appeared before the last valid block height.",
      "The mock diagnosis points to an expired blockhash rather than lost funds.",
      "Refreshing the blockhash and re-signing is safer than continuing to poll this signature."
    ],
    rawError: MOCK_ERROR
  });
}

async function fetchTransactionForSignature(
  endpoint: RpcEndpoint,
  signature: string,
  config: TxDoctorResolvedConfig,
  commitment: Commitment
): Promise<{ transaction: VersionedTransactionResponse | null; error: unknown | null }> {
  try {
    const transaction = await withTimeout(
      endpoint.connection.getTransaction(signature, {
        commitment: normalizeTransactionFinality(commitment),
        maxSupportedTransactionVersion: 0
      }),
      config.timeoutMs,
      "getTransaction timed out"
    );

    return { transaction, error: null };
  } catch (error: unknown) {
    return { transaction: null, error };
  }
}

async function fetchBlockhashValidity(
  endpoint: RpcEndpoint,
  recentBlockhash: string,
  config: TxDoctorResolvedConfig,
  commitment: Commitment
): Promise<{ blockhashValid: boolean | null; error: unknown | null }> {
  try {
    const response = await withTimeout(
      endpoint.connection.isBlockhashValid(recentBlockhash, {
        commitment
      }),
      config.timeoutMs,
      "isBlockhashValid timed out"
    );

    return { blockhashValid: response.value, error: null };
  } catch (error: unknown) {
    return { blockhashValid: null, error };
  }
}

function buildLiveSignatureDiagnosis(input: {
  signature: string;
  rpcUsed: TxDoctorRpcUsed;
  latencyMs: number;
  contextSlot: number | null;
  signatureStatus: SignatureStatus | null;
  transaction: VersionedTransactionResponse | null;
  transactionLookupError: unknown | null;
  recentBlockhash: string | null;
  blockhashValid: boolean | null;
  blockhashLookupError: unknown | null;
}): TxDoctorSignatureDiagnosis {
  const transactionError = getTransactionError(input.signatureStatus, input.transaction);
  const logs = input.transaction?.meta?.logMessages ?? [];
  const logErrorSignals = extractLogErrorSignals(logs);
  const classification = transactionError
    ? classifySolanaError({
        message: "Transaction signature diagnosis found a failed transaction",
        signatureStatusError: input.signatureStatus?.err,
        transactionMetaError: input.transaction?.meta?.err,
        logs,
        logErrorSignals,
        computeUnitsConsumed: input.transaction?.meta?.computeUnitsConsumed
      })
    : null;

  const evidence = buildLiveSignatureEvidence({
    rpcUsed: input.rpcUsed,
    signatureStatus: input.signatureStatus,
    transaction: input.transaction,
    transactionLookupError: input.transactionLookupError,
    recentBlockhash: input.recentBlockhash,
    blockhashValid: input.blockhashValid,
    blockhashLookupError: input.blockhashLookupError,
    logErrorSignals
  });

  return buildDiagnosisResult({
    status: transactionError ? "failed" : "confirmed",
    signature: input.signature,
    rpcUsed: input.rpcUsed,
    latencyMs: input.latencyMs,
    classification,
    confirmationStatus: input.signatureStatus?.confirmationStatus ?? (input.transaction ? "confirmed" : null),
    slot: input.signatureStatus?.slot ?? input.transaction?.slot ?? null,
    contextSlot: input.contextSlot,
    confirmations: input.signatureStatus?.confirmations ?? null,
    transactionFound: input.transaction !== null,
    transactionSlot: input.transaction?.slot ?? null,
    transactionVersion: input.transaction?.version ?? null,
    blockTime: input.transaction?.blockTime ?? null,
    feeLamports: input.transaction?.meta?.fee ?? null,
    computeUnitsConsumed: input.transaction?.meta?.computeUnitsConsumed ?? null,
    recentBlockhash: input.recentBlockhash,
    blockhashValid: input.blockhashValid,
    logErrorSignals,
    logs,
    evidence,
    rawError: transactionError ? stringifyUnknown(transactionError) : undefined
  });
}

function buildLiveSignatureEvidence(input: {
  rpcUsed: TxDoctorRpcUsed;
  signatureStatus: SignatureStatus | null;
  transaction: VersionedTransactionResponse | null;
  transactionLookupError: unknown | null;
  recentBlockhash: string | null;
  blockhashValid: boolean | null;
  blockhashLookupError: unknown | null;
  logErrorSignals: string[];
}): string[] {
  const evidence: string[] = [];

  if (input.signatureStatus) {
    evidence.push(`getSignatureStatuses found the signature on ${input.rpcUsed} RPC at slot ${input.signatureStatus.slot}.`);
    evidence.push(
      `Confirmation status is ${input.signatureStatus.confirmationStatus ?? "processed"} with ${formatConfirmations(
        input.signatureStatus.confirmations
      )}.`
    );
  } else {
    evidence.push(`getSignatureStatuses did not return a recent status on ${input.rpcUsed} RPC.`);
  }

  if (input.transaction) {
    evidence.push(`getTransaction returned ledger details at slot ${input.transaction.slot}.`);

    if (input.transaction.meta?.err) {
      evidence.push(`Transaction meta contains an execution error: ${truncateText(stringifyUnknown(input.transaction.meta.err))}`);
    } else if (input.transaction.meta) {
      evidence.push("Transaction meta does not contain an execution error.");
    } else {
      evidence.push("Transaction details were returned without metadata, so logs and fee data are unavailable.");
    }

    if (typeof input.transaction.meta?.computeUnitsConsumed === "number") {
      evidence.push(`Runtime reported ${input.transaction.meta.computeUnitsConsumed} compute units consumed.`);
    }
  } else if (input.transactionLookupError) {
    evidence.push(`getTransaction was attempted but failed: ${truncateText(formatError(input.transactionLookupError))}`);
  } else {
    evidence.push("getTransaction did not return transaction details from this RPC.");
  }

  if (input.logErrorSignals.length > 0) {
    evidence.push(`Log signal: ${truncateText(input.logErrorSignals[0] ?? "")}`);
  }

  if (input.recentBlockhash) {
    const shortBlockhash = shortenHash(input.recentBlockhash);

    if (input.blockhashValid === true) {
      evidence.push(`Recent blockhash ${shortBlockhash} is still valid at lookup time.`);
    } else if (input.blockhashValid === false) {
      evidence.push(
        `Recent blockhash ${shortBlockhash} is no longer valid at lookup time; this is expected for older landed transactions and useful as an expiration hint for dropped sends.`
      );
    } else if (input.blockhashLookupError) {
      evidence.push(`Recent blockhash ${shortBlockhash} was extracted, but validity check failed: ${truncateText(formatError(input.blockhashLookupError))}`);
    } else {
      evidence.push(`Recent blockhash ${shortBlockhash} was extracted, but validity could not be determined.`);
    }
  } else {
    evidence.push("No recent blockhash could be extracted from getTransaction.");
  }

  return evidence;
}

async function simulateWithDoctor(
  transaction: Transaction | VersionedTransaction,
  endpoints: RpcEndpoint[],
  config: TxDoctorResolvedConfig,
  options: SendAndConfirmWithDoctorOptions,
  emit: (event: Omit<TxDoctorLifecycleEvent, "timestamp">) => void,
  startedAt: number
): Promise<TxDoctorResult | null> {
  let lastError: unknown = null;

  for (const endpoint of endpoints) {
    try {
      const simulation = await withTimeout(
        simulateTransaction(endpoint.connection, transaction, options.preflightCommitment ?? DEFAULT_COMMITMENT),
        config.timeoutMs,
        "simulateTransaction timed out"
      );

      emit({
        stage: "simulated",
        rpcUsed: endpoint.rpcUsed,
        latencyMs: Date.now() - startedAt,
        message: "Preflight simulation completed."
      });

      if (simulation.value.err) {
        const classification = classifySolanaError({
          message: "Transaction simulation failed",
          error: simulation.value.err,
          logs: simulation.value.logs
        });

        emit({
          stage: "failed",
          rpcUsed: endpoint.rpcUsed,
          classification: classification.code,
          latencyMs: Date.now() - startedAt,
          message: "Preflight simulation failed."
        });

        return buildResultFromClassification({
          status: "failed",
          rpcUsed: endpoint.rpcUsed,
          latencyMs: Date.now() - startedAt,
          retryCount: 0,
          classification,
          rawError: stringifyUnknown(simulation.value.err)
        });
      }

      return null;
    } catch (error: unknown) {
      lastError = error;
      const classification = classifySolanaError(error);

      if (!shouldRetry(classification.code) || endpoint.rpcUsed === "fallback") {
        emit({
          stage: "failed",
          rpcUsed: endpoint.rpcUsed,
          classification: classification.code,
          latencyMs: Date.now() - startedAt,
          message: "Preflight simulation could not complete."
        });

        return buildResultFromClassification({
          status: "failed",
          rpcUsed: endpoint.rpcUsed,
          latencyMs: Date.now() - startedAt,
          retryCount: 0,
          classification,
          rawError: formatError(error)
        });
      }
    }
  }

  const classification = classifySolanaError(lastError);

  return buildResultFromClassification({
    status: "failed",
    rpcUsed: endpoints[endpoints.length - 1]?.rpcUsed ?? "primary",
    latencyMs: Date.now() - startedAt,
    retryCount: 0,
    classification,
    rawError: formatError(lastError)
  });
}

function buildMockSendResult(
  config: TxDoctorResolvedConfig,
  startedAt: number,
  emit: (event: Omit<TxDoctorLifecycleEvent, "timestamp">) => void,
  lifecycle: TxDoctorLifecycleEvent[]
): TxDoctorResult {
  const classification = classifySolanaError("RPC timeout while confirming transaction, retry recovered on fallback");
  const rpcUsed: TxDoctorRpcUsed = config.fallbackRpcUrl ? "fallback" : "primary";

  emit({ stage: "simulated", rpcUsed: "primary", latencyMs: 120, message: "Mock simulation succeeded." });
  emit({ stage: "sent", rpcUsed: "primary", attempt: 0, signature: MOCK_SIGNATURE, latencyMs: 310 });

  if (config.maxRetries > 0) {
    emit({
      stage: "retried",
      rpcUsed: "primary",
      attempt: 0,
      signature: MOCK_SIGNATURE,
      classification: classification.code,
      message: "Mock primary confirmation timed out; retrying with bounded backoff."
    });
  }

  emit({ stage: "confirmed", rpcUsed, attempt: config.maxRetries > 0 ? 1 : 0, signature: MOCK_SIGNATURE, latencyMs: 930 });

  return {
    status: "confirmed",
    signature: MOCK_SIGNATURE,
    rpcUsed,
    latencyMs: Math.max(930, Date.now() - startedAt),
    retryCount: config.maxRetries > 0 ? 1 : 0,
    classification: classification.code,
    developerExplanation: classification.developerExplanation,
    userExplanation: classification.userExplanation,
    recommendedFix: classification.recommendedFix,
    lifecycle
  };
}

function buildSendAndDiagnoseResult(
  result: TxDoctorResult,
  config: TxDoctorResolvedConfig
): TxDoctorSendAndDiagnoseResult {
  const classification = result.classification
    ? classifySolanaError([result.classification, result.rawError ?? "", result.developerExplanation ?? "", result.recommendedFix ?? ""])
    : null;
  const recommendedAction = buildRecommendedAction(result, config);
  const retry = buildRetryFallbackResult(result, config, recommendedAction);
  const diagnosis = buildReliabilityDiagnosis(result, classification, retry, recommendedAction);

  return {
    ...result,
    diagnosis,
    retry,
    recommendedAction
  };
}

function buildRecommendedAction(result: TxDoctorResult, config: TxDoctorResolvedConfig): TxDoctorRecommendedAction {
  if (result.status === "confirmed") {
    return {
      code: "NONE",
      message: "Transaction confirmed. No resend is needed.",
      retryable: false,
      requiresNewSignature: false,
      safeToRetrySameSignedTransaction: false
    };
  }

  if (result.classification === "BLOCKHASH_EXPIRED") {
    return {
      code: "REBUILD_AND_RESIGN",
      message:
        "Expired blockhash detected. Do not retry the same signed transaction bytes; rebuild with a fresh blockhash, request a new wallet signature, then send again.",
      retryable: false,
      requiresNewSignature: true,
      safeToRetrySameSignedTransaction: false
    };
  }

  if (result.status === "unknown" && result.signature) {
    return {
      code: "POLL_STATUS",
      message:
        "The transaction was sent but confirmation is unknown. Poll signature status on primary and fallback RPC before deciding whether to rebuild.",
      retryable: false,
      requiresNewSignature: false,
      safeToRetrySameSignedTransaction: false
    };
  }

  if (result.classification && shouldRetry(result.classification)) {
    const fallbackAvailable = Boolean(config.fallbackRpcUrl) && result.rpcUsed !== "fallback";

    return {
      code: fallbackAvailable ? "FAILOVER_AND_RETRY" : "RETRY_SAME_SIGNED_TRANSACTION",
      message: fallbackAvailable
        ? "Transient RPC failure detected. Retry the same signed transaction through the fallback RPC while the blockhash is still valid."
        : "Transient RPC failure detected. Retry the same signed transaction with bounded backoff while the blockhash is still valid.",
      retryable: true,
      requiresNewSignature: false,
      safeToRetrySameSignedTransaction: true
    };
  }

  if (result.classification === "PRIORITY_FEE_TOO_LOW") {
    return {
      code: "REBUILD_AND_RESIGN",
      message:
        "Priority fee appears too low. Rebuild the transaction with a higher compute unit price, request a new signature, then resend.",
      retryable: false,
      requiresNewSignature: true,
      safeToRetrySameSignedTransaction: false
    };
  }

  if (
    result.classification === "SIMULATION_FAILED" ||
    result.classification === "INSUFFICIENT_FUNDS" ||
    result.classification === "COMPUTE_LIMIT_EXCEEDED" ||
    result.classification === "PROGRAM_ERROR"
  ) {
    return {
      code: "FIX_AND_RESIMULATE",
      message: "Fix the transaction inputs or instruction path, then simulate again before requesting another wallet signature.",
      retryable: false,
      requiresNewSignature: true,
      safeToRetrySameSignedTransaction: false
    };
  }

  if (result.classification === "USER_REJECTED") {
    return {
      code: "DO_NOT_RETRY",
      message: "The wallet rejected the request. Do not retry automatically; let the user review and submit again.",
      retryable: false,
      requiresNewSignature: false,
      safeToRetrySameSignedTransaction: false
    };
  }

  if (result.classification === "WRONG_CLUSTER") {
    return {
      code: "VERIFY_CLUSTER",
      message: "Verify wallet, RPC, dashboard, CLI, and SDK are all pointed at the same Solana cluster before retrying.",
      retryable: false,
      requiresNewSignature: false,
      safeToRetrySameSignedTransaction: false
    };
  }

  if (result.classification === "SIGNATURE_NOT_FOUND") {
    return {
      code: "CHECK_RPC_HEALTH",
      message: "Check RPC health and lookup the signature through another endpoint before declaring the transaction dropped.",
      retryable: true,
      requiresNewSignature: false,
      safeToRetrySameSignedTransaction: false
    };
  }

  return {
    code: "INVESTIGATE",
    message: "Capture raw RPC errors, simulation logs, cluster, endpoint, and wallet adapter state before retrying.",
    retryable: false,
    requiresNewSignature: false,
    safeToRetrySameSignedTransaction: false
  };
}

function buildRetryFallbackResult(
  result: TxDoctorResult,
  config: TxDoctorResolvedConfig,
  recommendedAction: TxDoctorRecommendedAction
): TxDoctorRetryFallbackResult {
  const attempts = result.lifecycle
    .filter((event) => event.stage !== "created")
    .map((event) => ({
      stage: event.stage,
      attempt: event.attempt,
      rpcUsed: event.rpcUsed,
      signature: event.signature,
      classification: event.classification,
      message: event.message
    }));
  const fallbackUsed = result.rpcUsed === "fallback" || result.lifecycle.some((event) => event.rpcUsed === "fallback");
  const attempted = result.retryCount > 0 || result.lifecycle.some((event) => event.stage === "retried");

  return {
    attempted,
    retryCount: result.retryCount,
    fallbackConfigured: Boolean(config.fallbackRpcUrl),
    fallbackUsed,
    recovered: result.status === "confirmed" && (attempted || fallbackUsed),
    retryable: recommendedAction.retryable,
    reason: result.classification,
    attempts
  };
}

function buildReliabilityDiagnosis(
  result: TxDoctorResult,
  classification: ClassifiedSolanaError | null,
  retry: TxDoctorRetryFallbackResult,
  recommendedAction: TxDoctorRecommendedAction
): TxDoctorReliabilityDiagnosis {
  return {
    status: result.status,
    signature: result.signature,
    rpcUsed: result.rpcUsed,
    classification: result.classification,
    classificationConfidence: classification?.confidence ?? null,
    matchedSignals: classification?.matchedSignals ?? [],
    summary: buildReliabilitySummary(result, retry),
    evidence: buildReliabilityEvidence(result, retry, recommendedAction),
    recommendedAction
  };
}

function buildReliabilitySummary(result: TxDoctorResult, retry: TxDoctorRetryFallbackResult): string {
  if (result.status === "confirmed" && retry.recovered) {
    return "Transaction confirmed after retry or RPC fallback recovery.";
  }

  if (result.status === "confirmed") {
    return "Transaction confirmed without detected reliability issues.";
  }

  if (result.classification === "BLOCKHASH_EXPIRED") {
    return "Transaction failed because the signed blockhash expired before it landed.";
  }

  if (result.status === "unknown" && result.signature) {
    return "Transaction was sent, but confirmation could not be determined before the timeout.";
  }

  if (result.classification) {
    return `Transaction did not confirm; likely cause is ${getErrorMetadata(result.classification).label}.`;
  }

  return "Transaction did not confirm and the SDK could not classify the failure.";
}

function buildReliabilityEvidence(
  result: TxDoctorResult,
  retry: TxDoctorRetryFallbackResult,
  recommendedAction: TxDoctorRecommendedAction
): string[] {
  const evidence: string[] = [];

  if (result.signature) {
    evidence.push(`Observed transaction signature ${result.signature}.`);
  }

  if (result.lifecycle.some((event) => event.stage === "simulated")) {
    evidence.push("Preflight simulation was attempted before broadcast.");
  }

  if (result.retryCount > 0) {
    evidence.push(`The SDK performed ${result.retryCount} retry attempt(s) with bounded backoff.`);
  }

  if (retry.fallbackUsed) {
    evidence.push("Fallback RPC was used during the send flow.");
  }

  if (result.classification) {
    evidence.push(`Classifier selected ${result.classification}.`);
  }

  if (result.classification === "BLOCKHASH_EXPIRED") {
    evidence.push("Expired blockhash requires rebuilding the transaction and requesting a new signature.");
  }

  if (recommendedAction.safeToRetrySameSignedTransaction) {
    evidence.push("The same signed transaction can be retried only while its blockhash remains valid.");
  }

  if (result.rawError) {
    evidence.push(`Raw error: ${truncateText(result.rawError)}`);
  }

  if (evidence.length === 0) {
    evidence.push("No failure evidence was detected in the send lifecycle.");
  }

  return evidence;
}

function buildDiagnosisResult(input: {
  status: TxDoctorStatus;
  signature: string;
  rpcUsed: TxDoctorRpcUsed;
  latencyMs: number;
  classification: ClassifiedSolanaError | null;
  confirmationStatus: TransactionConfirmationStatus | "expired" | null;
  slot?: number | null;
  contextSlot?: number | null;
  confirmations?: number | null;
  transactionFound?: boolean;
  transactionSlot?: number | null;
  transactionVersion?: string | number | null;
  blockTime?: number | null;
  feeLamports?: number | null;
  computeUnitsConsumed?: number | null;
  recentBlockhash?: string | null;
  blockhashValid?: boolean | null;
  logErrorSignals?: string[];
  logs?: string[];
  evidence: string[];
  rawError?: string;
}): TxDoctorSignatureDiagnosis {
  return {
    status: input.status,
    signature: input.signature,
    rpcUsed: input.rpcUsed,
    latencyMs: input.latencyMs,
    retryCount: 0,
    classification: input.classification?.code ?? null,
    developerExplanation: input.classification?.developerExplanation ?? null,
    userExplanation: input.classification?.userExplanation ?? null,
    recommendedFix: input.classification?.recommendedFix ?? null,
    lifecycle: [],
    confirmationStatus: input.confirmationStatus,
    slot: input.slot ?? null,
    contextSlot: input.contextSlot ?? null,
    confirmations: input.confirmations ?? null,
    transactionFound: input.transactionFound ?? false,
    transactionSlot: input.transactionSlot ?? null,
    transactionVersion: input.transactionVersion ?? null,
    blockTime: input.blockTime ?? null,
    feeLamports: input.feeLamports ?? null,
    computeUnitsConsumed: input.computeUnitsConsumed ?? null,
    recentBlockhash: input.recentBlockhash ?? null,
    blockhashValid: input.blockhashValid ?? null,
    logErrorSignals: input.logErrorSignals ?? [],
    logs: input.logs ?? [],
    matchedSignals: input.classification?.matchedSignals ?? [],
    classificationConfidence: input.classification?.confidence ?? null,
    evidence: input.evidence,
    rawError: input.rawError
  };
}

function buildResultFromClassification(input: {
  status: TxDoctorStatus;
  rpcUsed: TxDoctorRpcUsed | null;
  latencyMs: number;
  retryCount: number;
  classification: ClassifiedSolanaError;
  rawError?: string;
}): TxDoctorResult {
  return {
    status: input.status,
    rpcUsed: input.rpcUsed,
    latencyMs: input.latencyMs,
    retryCount: input.retryCount,
    classification: input.classification.code,
    developerExplanation: input.classification.developerExplanation,
    userExplanation: input.classification.userExplanation,
    recommendedFix: input.classification.recommendedFix,
    lifecycle: [],
    rawError: input.rawError
  };
}

function createLifecycleEmitter(
  lifecycle: TxDoctorLifecycleEvent[],
  listener: SendAndConfirmWithDoctorOptions["onLifecycleEvent"]
): (event: Omit<TxDoctorLifecycleEvent, "timestamp">) => void {
  return (event) => {
    const lifecycleEvent: TxDoctorLifecycleEvent = {
      ...event,
      timestamp: new Date().toISOString()
    };

    lifecycle.push(lifecycleEvent);
    listener?.(lifecycleEvent);
  };
}

function simulateTransaction(
  connection: Connection,
  transaction: Transaction | VersionedTransaction,
  commitment: Commitment
) {
  if (isVersionedTransaction(transaction)) {
    return connection.simulateTransaction(transaction, {
      commitment,
      sigVerify: false
    });
  }

  return connection.simulateTransaction(transaction);
}

function isVersionedTransaction(transaction: Transaction | VersionedTransaction): transaction is VersionedTransaction {
  return "version" in transaction;
}

function buildRpcRecommendation(endpoints: RpcEndpointHealth[]): string {
  const primary = endpoints.find((endpoint) => endpoint.rpcUsed === "primary");
  const fallback = endpoints.find((endpoint) => endpoint.rpcUsed === "fallback");

  if (primary?.status === "healthy") {
    return fallback?.status === "critical"
      ? "Use primary RPC for sends and replace the unhealthy fallback before relying on retries."
      : "Use primary RPC for sends and keep fallback RPC available for backup reads and retries.";
  }

  if (fallback?.status === "healthy") {
    return "Fail over to fallback RPC for sends until primary RPC recovers.";
  }

  if (primary?.status === "degraded" || fallback?.status === "degraded") {
    return "Use the least degraded endpoint for reads, avoid high-value sends, and retry with bounded backoff.";
  }

  return "Pause live sends until at least one configured RPC endpoint recovers.";
}

function buildOverallRpcStatus(endpoints: RpcEndpointHealth[]): RpcHealthStatus {
  const primary = endpoints.find((endpoint) => endpoint.rpcUsed === "primary");
  const fallback = endpoints.find((endpoint) => endpoint.rpcUsed === "fallback");

  if (primary?.status === "healthy" && (!fallback || fallback.status === "healthy")) {
    return "healthy";
  }

  if (endpoints.some((endpoint) => endpoint.status === "healthy" || endpoint.status === "degraded")) {
    return "degraded";
  }

  return "critical";
}

function buildRpcNote(status: RpcHealthStatus, note: string, slotDrift: number | null): string {
  const slotFreshnessNote =
    slotDrift === null
      ? " Slot freshness could not be compared."
      : slotDrift > 0
        ? ` Slot freshness is ${slotDrift} slot(s) behind the freshest configured endpoint.`
        : "";

  if (status === "healthy") {
    return `${note}${slotFreshnessNote}`;
  }

  if (status === "degraded") {
    return `${note}${slotFreshnessNote} Latency or slot freshness is degraded.`;
  }

  return `${note}${slotFreshnessNote} This endpoint should not be preferred for new sends.`;
}

function shouldRetry(code: SolanaErrorCode): boolean {
  return code === "RPC_RATE_LIMIT" || code === "RPC_TIMEOUT" || code === "RPC_UNAVAILABLE";
}

function normalizeTransactionFinality(commitment: Commitment): "confirmed" | "finalized" {
  return commitment === "finalized" ? "finalized" : "confirmed";
}

function getTransactionError(
  signatureStatus: SignatureStatus | null,
  transaction: VersionedTransactionResponse | null
): TransactionError | null {
  return signatureStatus?.err ?? transaction?.meta?.err ?? null;
}

function extractRecentBlockhash(transaction: VersionedTransactionResponse | null): string | null {
  return transaction?.transaction.message.recentBlockhash ?? null;
}

function extractLogErrorSignals(logs: string[]): string[] {
  const matches = logs.filter((log) =>
    /error|failed|fail|exceeded|insufficient|blockhash|custom program|invalid|constraint|panicked/i.test(log)
  );
  const unique = new Set<string>();

  for (const item of matches) {
    unique.add(item);

    if (unique.size >= 10) {
      break;
    }
  }

  return Array.from(unique);
}

function formatConfirmations(confirmations: number | null): string {
  return confirmations === null ? "finalized/rooted confirmation depth" : `${confirmations} confirmation(s)`;
}

function shortenHash(value: string): string {
  return value.length <= 14 ? value : `${value.slice(0, 6)}...${value.slice(-6)}`;
}

function truncateText(value: string, maxLength = 220): string {
  return value.length <= maxLength ? value : `${value.slice(0, maxLength - 3)}...`;
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, timeoutMessage: string): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error(timeoutMessage));
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  }
}

function normalizePositiveInteger(value: number | undefined, defaultValue: number): number {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.floor(value) : defaultValue;
}

function normalizeNonNegativeInteger(value: number | undefined, defaultValue: number): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.floor(value) : defaultValue;
}

function formatError(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return stringifyUnknown(error);
}

function stringifyUnknown(value: unknown): string {
  if (typeof value === "string") {
    return value;
  }

  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}
