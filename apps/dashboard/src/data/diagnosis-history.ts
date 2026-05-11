import {
  getErrorMetadata,
  getRecommendedFix,
  isSolanaErrorCode,
  type SolanaErrorCode
} from "@solana-tx-doctor/classifier";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { transactionAttempts, type ErrorBreakdownItem, type TransactionAttempt } from "@/data/mock-data";

export type DiagnosisHistoryStatus = TransactionAttempt["status"];

export type TransactionDiagnosisHistoryRecord = {
  signature: string;
  status: DiagnosisHistoryStatus;
  classification: SolanaErrorCode;
  rpcEndpoint: string;
  latencyMs: number;
  retries: number;
  timestamp: string;
  recommendedAction: string;
};

export type TransactionDiagnosisHistoryInput = {
  signature: string;
  status: DiagnosisHistoryStatus | "confirmed" | "unknown";
  classification: SolanaErrorCode | string;
  rpcEndpoint: string;
  rpc?: string;
  rpcUsed?: string | null;
  latencyMs?: number;
  latency?: number;
  retries?: number;
  retryCount?: number;
  timestamp?: string;
  recordedAt?: string;
  checkedAt?: string;
  recommendedAction?: string | { code?: string; message?: string } | null;
  recommendedFix?: string | null;
};

export type DashboardTransactionHistory = {
  source: "mock" | "persisted";
  runtimeMode: "mock" | "live";
  fallbackReason: "mock-mode" | "empty-history" | null;
  persistedRecordCount: number;
  transactions: TransactionAttempt[];
};

export type DashboardSummaryMetrics = {
  transactionsObserved: number;
  successRate: number;
  medianLandingMs: number;
  p95LandingMs: number;
  failedAttempts: number;
  retryRecovered: number;
  reviewQueue: number;
  criticalAlerts: number;
};

const MAX_HISTORY_RECORDS = 100;
const DEFAULT_HISTORY_PATH = resolve(process.cwd(), ".data", "diagnosis-history.json");

export async function getDashboardTransactionHistory(): Promise<DashboardTransactionHistory> {
  const persistedRecords = await readDiagnosisHistory();
  const runtimeMode = isMockMode() ? "mock" : "live";

  if (runtimeMode === "mock") {
    return {
      source: "mock",
      runtimeMode,
      fallbackReason: "mock-mode",
      persistedRecordCount: persistedRecords.length,
      transactions: transactionAttempts
    };
  }

  if (persistedRecords.length === 0) {
    return {
      source: "mock",
      runtimeMode,
      fallbackReason: "empty-history",
      persistedRecordCount: 0,
      transactions: transactionAttempts
    };
  }

  return {
    source: "persisted",
    runtimeMode,
    fallbackReason: null,
    persistedRecordCount: persistedRecords.length,
    transactions: persistedRecords.map(mapHistoryRecordToTransactionAttempt)
  };
}

export function buildDashboardSummaryMetrics(transactions: TransactionAttempt[]): DashboardSummaryMetrics {
  const transactionsObserved = transactions.length;
  const sortedLatencies = transactions.map((transaction) => transaction.latencyMs).sort((left, right) => left - right);
  const successCount = transactions.filter((transaction) => transaction.status === "success").length;
  const failedAttempts = transactions.filter((transaction) => transaction.status === "failed").length;
  const retryRecovered = transactions.filter(
    (transaction) => transaction.status === "success" && transaction.retries > 0
  ).length;
  const reviewQueue = transactions.filter((transaction) => transaction.status !== "success").length;
  const criticalAlerts = transactions.filter((transaction) => transaction.severity === "critical").length;

  return {
    transactionsObserved,
    successRate: transactionsObserved === 0 ? 0 : roundToOneDecimal((successCount / transactionsObserved) * 100),
    medianLandingMs: percentile(sortedLatencies, 50),
    p95LandingMs: percentile(sortedLatencies, 95),
    failedAttempts,
    retryRecovered,
    reviewQueue,
    criticalAlerts
  };
}

export function buildDashboardErrorBreakdown(transactions: TransactionAttempt[]): ErrorBreakdownItem[] {
  const counts = new Map<SolanaErrorCode, number>();

  for (const transaction of transactions) {
    counts.set(transaction.classification, (counts.get(transaction.classification) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .map(([code, count]) => {
      const metadata = getErrorMetadata(code);

      return {
        code,
        label: metadata.label,
        count,
        percentage: transactions.length === 0 ? 0 : Math.round((count / transactions.length) * 100),
        severity: metadata.severity,
        summary: metadata.developerExplanation
      };
    })
    .sort((left, right) => right.count - left.count || left.code.localeCompare(right.code));
}

export function getDashboardModeIndicator(history: DashboardTransactionHistory): {
  label: string;
  tone: "mock" | "live" | "fallback";
} {
  if (history.source === "persisted") {
    return {
      label: `${getClusterLabel()} / saved history`,
      tone: "live"
    };
  }

  if (history.fallbackReason === "empty-history") {
    return {
      label: `${getClusterLabel()} / mock fallback`,
      tone: "fallback"
    };
  }

  return {
    label: "Mock mode / deterministic data",
    tone: "mock"
  };
}

export async function readDiagnosisHistory(): Promise<TransactionDiagnosisHistoryRecord[]> {
  try {
    const rawHistory = await readFile(getHistoryPath(), "utf8");
    const parsedHistory = JSON.parse(rawHistory) as unknown;

    return parseHistoryFile(parsedHistory).sort(compareRecordsByTimestampDesc);
  } catch {
    return [];
  }
}

export async function saveDiagnosisHistoryRecord(
  input: unknown
): Promise<TransactionDiagnosisHistoryRecord> {
  const record = normalizeHistoryRecord(input, { defaultTimestamp: true });

  if (!record) {
    throw new Error("Invalid diagnosis history record.");
  }

  const existingRecords = await readDiagnosisHistory();
  const nextRecords = [
    record,
    ...existingRecords.filter((existingRecord) => existingRecord.signature !== record.signature)
  ]
    .sort(compareRecordsByTimestampDesc)
    .slice(0, MAX_HISTORY_RECORDS);

  await writeDiagnosisHistory(nextRecords);

  return record;
}

function isMockMode(): boolean {
  const value = process.env.USE_MOCK_DATA ?? process.env.NEXT_PUBLIC_USE_MOCK_DATA;

  if (value === undefined) {
    return true;
  }

  return !["0", "false", "no", "off"].includes(value.trim().toLowerCase());
}

function getClusterLabel(): string {
  const cluster = process.env.SOLANA_CLUSTER;

  if (cluster === "devnet" || cluster === "testnet" || cluster === "mainnet-beta") {
    return cluster;
  }

  return "devnet";
}

function getHistoryPath(): string {
  const configuredPath = process.env.TX_DOCTOR_HISTORY_PATH;

  return configuredPath ? resolve(process.cwd(), configuredPath) : DEFAULT_HISTORY_PATH;
}

function parseHistoryFile(value: unknown): TransactionDiagnosisHistoryRecord[] {
  const records = Array.isArray(value) ? value : getRecordsProperty(value);

  return records
    .map((record) => normalizeHistoryRecord(record, { defaultTimestamp: false }))
    .filter((record): record is TransactionDiagnosisHistoryRecord => record !== null);
}

function getRecordsProperty(value: unknown): unknown[] {
  if (!isObjectRecord(value) || !Array.isArray(value.records)) {
    return [];
  }

  return value.records;
}

function normalizeHistoryRecord(
  value: unknown,
  options: { defaultTimestamp: boolean }
): TransactionDiagnosisHistoryRecord | null {
  if (!isObjectRecord(value)) {
    return null;
  }

  const signature = normalizeRequiredString(value.signature);
  const status = normalizeStatus(value.status);
  const classification = normalizeClassification(value.classification);
  const rpcEndpoint = normalizeRpcEndpoint(value.rpcEndpoint ?? value.rpc ?? value.rpcUsed);
  const latencyMs = normalizeNonNegativeNumber(value.latencyMs ?? value.latency);
  const retries = normalizeNonNegativeInteger(value.retries ?? value.retryCount, 0);
  const timestamp =
    normalizeTimestamp(value.timestamp ?? value.recordedAt ?? value.checkedAt) ??
    (options.defaultTimestamp ? new Date().toISOString() : null);

  if (!signature || !status || !classification || !rpcEndpoint || latencyMs === null || !timestamp) {
    return null;
  }

  const recommendedAction = normalizeRecommendedAction(value.recommendedAction ?? value.recommendedFix) ?? getRecommendedFix(classification);

  return {
    signature,
    status,
    classification,
    rpcEndpoint,
    latencyMs,
    retries,
    timestamp,
    recommendedAction
  };
}

function mapHistoryRecordToTransactionAttempt(record: TransactionDiagnosisHistoryRecord): TransactionAttempt {
  const metadata = getErrorMetadata(record.classification);

  return {
    signature: record.signature,
    status: record.status,
    severity: metadata.severity,
    classification: metadata.code,
    classificationLabel: metadata.label,
    confidence: 1,
    rpcEndpoint: record.rpcEndpoint,
    latencyMs: record.latencyMs,
    retries: record.retries,
    timestamp: record.timestamp,
    landingStatus: buildLandingStatus(record.status),
    userExplanation: metadata.userExplanation,
    developerExplanation: metadata.developerExplanation,
    recommendedAction: record.recommendedAction
  };
}

function buildLandingStatus(status: DiagnosisHistoryStatus): string {
  if (status === "success") {
    return "Confirmed or recovered";
  }

  if (status === "warning") {
    return "Needs review";
  }

  return "Failed diagnosis";
}

function normalizeStatus(value: unknown): DiagnosisHistoryStatus | null {
  if (value === "success" || value === "warning" || value === "failed") {
    return value;
  }

  if (value === "confirmed") {
    return "success";
  }

  if (value === "unknown") {
    return "warning";
  }

  return null;
}

function normalizeClassification(value: unknown): SolanaErrorCode | null {
  if (typeof value !== "string" || !isSolanaErrorCode(value)) {
    return null;
  }

  return value;
}

function normalizeRequiredString(value: unknown): string | null {
  const normalizedValue = normalizeOptionalString(value);

  return normalizedValue && normalizedValue.length > 0 ? normalizedValue : null;
}

function normalizeRpcEndpoint(value: unknown): string | null {
  const normalizedValue = normalizeRequiredString(value);

  if (!normalizedValue) {
    return null;
  }

  if (normalizedValue === "primary" || normalizedValue === "fallback") {
    return `${normalizedValue} RPC`;
  }

  return normalizedValue;
}

function normalizeOptionalString(value: unknown): string | null {
  return typeof value === "string" ? value.trim() : null;
}

function normalizeRecommendedAction(value: unknown): string | null {
  const stringValue = normalizeOptionalString(value);

  if (stringValue) {
    return stringValue;
  }

  if (!isObjectRecord(value)) {
    return null;
  }

  return normalizeOptionalString(value.message) ?? normalizeOptionalString(value.code);
}

function normalizeNonNegativeNumber(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return null;
  }

  return Math.round(value);
}

function normalizeNonNegativeInteger(value: unknown, defaultValue: number): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return defaultValue;
  }

  return Math.floor(value);
}

function normalizeTimestamp(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const timestamp = new Date(value);

  return Number.isNaN(timestamp.getTime()) ? null : timestamp.toISOString();
}

function compareRecordsByTimestampDesc(
  left: TransactionDiagnosisHistoryRecord,
  right: TransactionDiagnosisHistoryRecord
): number {
  return new Date(right.timestamp).getTime() - new Date(left.timestamp).getTime();
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function percentile(sortedValues: number[], percentileValue: number): number {
  if (sortedValues.length === 0) {
    return 0;
  }

  const rank = Math.ceil((percentileValue / 100) * sortedValues.length) - 1;
  const index = Math.max(0, Math.min(sortedValues.length - 1, rank));

  return sortedValues[index];
}

function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

async function writeDiagnosisHistory(records: TransactionDiagnosisHistoryRecord[]): Promise<void> {
  const historyPath = getHistoryPath();

  await mkdir(dirname(historyPath), { recursive: true });
  await writeFile(historyPath, `${JSON.stringify(records, null, 2)}\n`, "utf8");
}
