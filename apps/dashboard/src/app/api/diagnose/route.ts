import { NextResponse, type NextRequest } from "next/server";
import {
  classifySolanaError,
  getRecommendedFix,
  type ClassifiedSolanaError,
  type ErrorSeverity,
  type SolanaErrorCode
} from "@solana-tx-doctor/classifier";
import {
  diagnoseSignature,
  type TxDoctorCluster,
  type TxDoctorSignatureDiagnosis
} from "@solana-tx-doctor/sdk";
import { saveDiagnosisHistoryRecord } from "@/data/diagnosis-history";

export const dynamic = "force-dynamic";

type DiagnoseMode = "signature" | "raw-error";

type DiagnoseRequestBody = {
  mode?: DiagnoseMode;
  signature?: string;
  rawError?: string;
  saveToHistory?: boolean;
};

type UiDiagnosis = {
  mode: DiagnoseMode;
  status: "success" | "warning" | "failed";
  statusLabel: string;
  signature: string | null;
  classification: SolanaErrorCode | null;
  classificationLabel: string;
  classificationConfidence: number | null;
  severity: ErrorSeverity | "info";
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

type DiagnoseResponseBody = {
  runtimeMode: "mock" | "live";
  cluster: TxDoctorCluster;
  checkedAt: string;
  savedToHistory: boolean;
  saveMessage: string | null;
  diagnosis: UiDiagnosis;
};

export async function POST(request: NextRequest) {
  let body: DiagnoseRequestBody;

  try {
    body = (await request.json()) as DiagnoseRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const mode = body.mode === "raw-error" ? "raw-error" : "signature";
  const config = readRuntimeConfig();

  try {
    const response =
      mode === "raw-error"
        ? await diagnoseRawError(body, config)
        : await diagnoseTransactionSignature(body, config);

    return NextResponse.json(response);
  } catch (error: unknown) {
    return NextResponse.json({ error: sanitizeText(formatError(error)) }, { status: 400 });
  }
}

async function diagnoseTransactionSignature(
  body: DiagnoseRequestBody,
  config: ReturnType<typeof readRuntimeConfig>
): Promise<DiagnoseResponseBody> {
  const signature = normalizeText(body.signature);

  if (!signature) {
    throw new Error("Paste a transaction signature before running diagnosis.");
  }

  const diagnosis = await diagnoseSignature(signature, {
    useMockData: config.useMockData,
    cluster: config.cluster,
    primaryRpcUrl: config.primaryRpcUrl,
    fallbackRpcUrl: config.fallbackRpcUrl,
    commitment: "confirmed"
  });
  const uiDiagnosis = mapSignatureDiagnosis(diagnosis);
  const saveResult = await maybeSaveDiagnosis(uiDiagnosis, body.saveToHistory ?? true);

  return {
    runtimeMode: config.useMockData ? "mock" : "live",
    cluster: config.cluster,
    checkedAt: new Date().toISOString(),
    savedToHistory: saveResult.saved,
    saveMessage: saveResult.message,
    diagnosis: uiDiagnosis
  };
}

async function diagnoseRawError(
  body: DiagnoseRequestBody,
  config: ReturnType<typeof readRuntimeConfig>
): Promise<DiagnoseResponseBody> {
  const rawError = normalizeText(body.rawError);

  if (!rawError) {
    throw new Error("Paste a raw Solana, wallet, or RPC error before running diagnosis.");
  }

  const classification = classifySolanaError(rawError);
  const signature = normalizeText(body.signature);
  const uiDiagnosis = mapRawErrorDiagnosis(classification, rawError, signature);
  const saveResult = await maybeSaveDiagnosis(uiDiagnosis, Boolean(signature) && (body.saveToHistory ?? true));

  return {
    runtimeMode: config.useMockData ? "mock" : "live",
    cluster: config.cluster,
    checkedAt: new Date().toISOString(),
    savedToHistory: saveResult.saved,
    saveMessage: saveResult.message,
    diagnosis: uiDiagnosis
  };
}

function mapSignatureDiagnosis(diagnosis: TxDoctorSignatureDiagnosis): UiDiagnosis {
  const classification = diagnosis.classification;
  const status = mapStatus(diagnosis.status, diagnosis.classification);

  return {
    mode: "signature",
    status,
    statusLabel: formatStatusLabel(diagnosis.status, diagnosis.confirmationStatus ?? null),
    signature: diagnosis.signature ?? null,
    classification,
    classificationLabel: classification ? classificationLabel(classification) : "No issue detected",
    classificationConfidence: diagnosis.classificationConfidence ?? null,
    severity: classification ? classificationSeverity(classification) : "info",
    rpcUsed: diagnosis.rpcUsed,
    latencyMs: diagnosis.latencyMs,
    retryCount: diagnosis.retryCount,
    confirmationStatus: diagnosis.confirmationStatus ?? null,
    transactionFound: diagnosis.transactionFound ?? null,
    slot: diagnosis.slot ?? null,
    contextSlot: diagnosis.contextSlot ?? null,
    transactionSlot: diagnosis.transactionSlot ?? null,
    blockTime: diagnosis.blockTime ?? null,
    feeLamports: diagnosis.feeLamports ?? null,
    computeUnitsConsumed: diagnosis.computeUnitsConsumed ?? null,
    recentBlockhash: diagnosis.recentBlockhash ?? null,
    blockhashValid: diagnosis.blockhashValid ?? null,
    matchedSignals: diagnosis.matchedSignals ?? [],
    userExplanation:
      diagnosis.userExplanation ??
      "The signature is visible on the configured RPC. No user action is needed from this diagnosis.",
    developerExplanation:
      diagnosis.developerExplanation ??
      "No failed transaction status or known reliability signal was found for this signature.",
    recommendedFix:
      diagnosis.recommendedFix ??
      "Keep confirmation polling and RPC health checks enabled; no rebuild is required from this result.",
    evidence: sanitizeList(diagnosis.evidence),
    rawError: diagnosis.rawError ? sanitizeText(diagnosis.rawError) : null
  };
}

function mapRawErrorDiagnosis(
  classification: ClassifiedSolanaError,
  rawError: string,
  signature: string | null
): UiDiagnosis {
  return {
    mode: "raw-error",
    status: classification.severity === "critical" ? "failed" : "warning",
    statusLabel: classification.severity === "critical" ? "Likely failed" : "Needs review",
    signature,
    classification: classification.code,
    classificationLabel: classification.label,
    classificationConfidence: classification.confidence,
    severity: classification.severity,
    rpcUsed: null,
    latencyMs: null,
    retryCount: 0,
    confirmationStatus: null,
    transactionFound: null,
    slot: null,
    contextSlot: null,
    transactionSlot: null,
    blockTime: null,
    feeLamports: null,
    computeUnitsConsumed: null,
    recentBlockhash: null,
    blockhashValid: null,
    matchedSignals: classification.matchedSignals,
    userExplanation: classification.userExplanation,
    developerExplanation: classification.developerExplanation,
    recommendedFix: classification.recommendedFix,
    evidence: buildRawErrorEvidence(classification),
    rawError: sanitizeText(rawError)
  };
}

async function maybeSaveDiagnosis(
  diagnosis: UiDiagnosis,
  saveToHistory: boolean
): Promise<{ saved: boolean; message: string | null }> {
  if (!saveToHistory) {
    return { saved: false, message: null };
  }

  if (!diagnosis.signature) {
    return {
      saved: false,
      message: "Raw error diagnosis was not saved because no signature was provided."
    };
  }

  const classification = diagnosis.classification ?? "UNKNOWN_ERROR";

  try {
    await saveDiagnosisHistoryRecord({
      signature: diagnosis.signature,
      status: diagnosis.status,
      classification,
      rpcEndpoint: diagnosis.rpcUsed ?? "manual input",
      latencyMs: diagnosis.latencyMs ?? 0,
      retries: diagnosis.retryCount,
      timestamp: new Date().toISOString(),
      recommendedAction: diagnosis.recommendedFix || getRecommendedFix(classification)
    });

    return { saved: true, message: "Saved to local diagnosis history." };
  } catch (error: unknown) {
    return {
      saved: false,
      message: `Diagnosis completed, but history save failed: ${sanitizeText(formatError(error))}`
    };
  }
}

function readRuntimeConfig() {
  const cluster = parseCluster(process.env.SOLANA_CLUSTER);

  return {
    useMockData: parseBoolean(process.env.USE_MOCK_DATA ?? process.env.NEXT_PUBLIC_USE_MOCK_DATA, true),
    cluster,
    primaryRpcUrl: process.env.PRIMARY_RPC_URL,
    fallbackRpcUrl: process.env.FALLBACK_RPC_URL
  };
}

function parseCluster(value: string | undefined): TxDoctorCluster {
  if (value === "devnet" || value === "testnet" || value === "mainnet-beta") {
    return value;
  }

  return "devnet";
}

function parseBoolean(value: string | undefined, defaultValue: boolean): boolean {
  if (value === undefined) {
    return defaultValue;
  }

  return ["1", "true", "yes", "on"].includes(value.trim().toLowerCase());
}

function normalizeText(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim();

  return normalized.length > 0 ? normalized : null;
}

function mapStatus(status: TxDoctorSignatureDiagnosis["status"], classification: SolanaErrorCode | null): UiDiagnosis["status"] {
  if (status === "confirmed") {
    return "success";
  }

  if (status === "failed") {
    return "failed";
  }

  return classification === "BLOCKHASH_EXPIRED" || classification === "COMPUTE_LIMIT_EXCEEDED" ? "failed" : "warning";
}

function formatStatusLabel(
  status: TxDoctorSignatureDiagnosis["status"],
  confirmationStatus: TxDoctorSignatureDiagnosis["confirmationStatus"] | null
): string {
  if (confirmationStatus) {
    return `${status} / ${confirmationStatus}`;
  }

  return status;
}

function classificationLabel(code: SolanaErrorCode): string {
  return classifySolanaError(code).label;
}

function classificationSeverity(code: SolanaErrorCode): ErrorSeverity {
  return classifySolanaError(code).severity;
}

function buildRawErrorEvidence(classification: ClassifiedSolanaError): string[] {
  const evidence = [`Classifier selected ${classification.code} with ${Math.round(classification.confidence * 100)}% confidence.`];

  if (classification.matchedSignals.length > 0) {
    evidence.push(`Matched signal(s): ${classification.matchedSignals.join(", ")}.`);
  } else {
    evidence.push("No high-confidence known signal was found, so the issue needs manual review.");
  }

  evidence.push("This result came from raw text input rather than a live signature lookup.");

  return evidence;
}

function sanitizeList(items: string[]): string[] {
  return items.map(sanitizeText);
}

function sanitizeText(value: string): string {
  return value.replace(/https?:\/\/\S+/gi, "[rpc-url]");
}

function formatError(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  try {
    return JSON.stringify(error);
  } catch {
    return String(error);
  }
}
