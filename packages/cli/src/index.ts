#!/usr/bin/env node
import {
  SOLANA_ERROR_CODES,
  getErrorMetadata,
  isSolanaErrorCode,
  type SolanaErrorCode
} from "@solana-tx-doctor/classifier";
import {
  checkRpcHealth,
  diagnoseSignature,
  type RpcEndpointHealth,
  type RpcHealthCheck,
  type TxDoctorCluster,
  type TxDoctorSignatureDiagnosis
} from "@solana-tx-doctor/sdk";
import { clusterApiUrl, type Commitment } from "@solana/web3.js";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

type Config = {
  useMockData: boolean;
  cluster: TxDoctorCluster;
  primaryRpcUrl: string;
  fallbackRpcUrl: string;
};

const DEFAULT_CLUSTER: TxDoctorCluster = "devnet";
const DEFAULT_COMMITMENT: Commitment = "confirmed";

const MOCK_DEMO_REPORT = {
  transactionsObserved: 1284,
  successRate: 91.8,
  medianLandingMs: 820,
  p95LandingMs: 2780,
  failedAttempts: 83,
  retryRecovered: 47,
  rpcAvailability: 97.2,
  topIssues: [
    { code: "RPC_TIMEOUT", count: 24 },
    { code: "RPC_RATE_LIMIT", count: 17 },
    { code: "BLOCKHASH_EXPIRED", count: 14 },
    { code: "COMPUTE_LIMIT_EXCEEDED", count: 11 }
  ] satisfies Array<{ code: SolanaErrorCode; count: number }>
};

loadDotEnv();

main(process.argv.slice(2)).catch((error: unknown) => {
  console.error("txdoctor failed:");
  console.error(formatError(error));
  process.exitCode = 1;
});

async function main(args: string[]): Promise<void> {
  const [command, ...commandArgs] = args;

  if (!command || command === "--help" || command === "-h") {
    printHelp();
    return;
  }

  const config = readConfig();

  switch (command) {
    case "rpc-health":
      await runRpcHealth(config);
      return;
    case "explain":
      runExplain(commandArgs[0]);
      return;
    case "diagnose":
      await runDiagnose(commandArgs[0], config);
      return;
    case "demo-report":
      runDemoReport(config);
      return;
    default:
      console.error(`Unknown command: ${command}`);
      console.error("");
      printHelp();
      process.exitCode = 1;
  }
}

function printHelp(): void {
  console.log("Solana TX Doctor CLI");
  console.log("");
  console.log("Usage:");
  console.log("  txdoctor rpc-health");
  console.log("  txdoctor explain <error-code>");
  console.log("  txdoctor diagnose <signature>");
  console.log("  txdoctor demo-report");
  console.log("");
  console.log("Environment:");
  console.log("  USE_MOCK_DATA=true");
  console.log("  SOLANA_CLUSTER=devnet");
  console.log("  PRIMARY_RPC_URL=https://api.devnet.solana.com");
  console.log("  FALLBACK_RPC_URL=https://api.devnet.solana.com");
  console.log("");
  console.log(`Known error codes: ${SOLANA_ERROR_CODES.join(", ")}`);
}

async function runRpcHealth(config: Config): Promise<void> {
  const health = await checkRpcHealth({
    useMockData: config.useMockData,
    cluster: config.cluster,
    primaryRpcUrl: config.primaryRpcUrl,
    fallbackRpcUrl: config.fallbackRpcUrl
  });

  console.log("Solana TX Doctor - RPC Health");
  console.log(`Mode: ${health.mode}`);
  console.log(`Cluster: ${health.cluster}`);
  console.log(`Overall: ${health.status}`);
  console.log(`Checked at: ${health.checkedAt}`);
  console.log("");

  for (const endpoint of health.endpoints) {
    console.log(formatRpcHealthLine(endpoint));
    console.log(`  Result: ${endpoint.success ? "success" : "failure"}`);
    console.log(`  Block height: ${formatNullableNumber(endpoint.blockHeight)}`);
    console.log(`  Latest blockhash: ${endpoint.latestBlockhash ? shortenHash(endpoint.latestBlockhash) : "unavailable"}`);
    console.log(`  Last valid block height: ${formatNullableNumber(endpoint.lastValidBlockHeight)}`);
    console.log(`  Recent blockhash: ${endpoint.recentBlockhashOk ? "ok" : "unavailable"}`);
    console.log("  Checks:");

    for (const check of endpoint.checks) {
      console.log(`  - ${formatRpcCheckLine(check)}`);
    }

    console.log(`  Note: ${endpoint.note}`);
  }

  console.log("");
  console.log(`Recommendation: ${health.recommendation}`);
}

function runExplain(errorCodeInput: string | undefined): void {
  if (!errorCodeInput) {
    console.error("Missing error code.");
    console.error(`Known error codes: ${SOLANA_ERROR_CODES.join(", ")}`);
    process.exitCode = 1;
    return;
  }

  const errorCode = errorCodeInput.toUpperCase();

  if (!isSolanaErrorCode(errorCode)) {
    console.error(`Unknown error code: ${errorCodeInput}`);
    console.error(`Known error codes: ${SOLANA_ERROR_CODES.join(", ")}`);
    process.exitCode = 1;
    return;
  }

  const metadata = getErrorMetadata(errorCode);

  console.log("Solana TX Doctor - Error Explanation");
  console.log(`Code: ${metadata.code}`);
  console.log(`Label: ${metadata.label}`);
  console.log(`Severity: ${metadata.severity}`);
  console.log("");
  console.log(`Developer explanation: ${metadata.developerExplanation}`);
  console.log(`User explanation: ${metadata.userExplanation}`);
  console.log(`Recommended fix: ${metadata.recommendedFix}`);
}

async function runDiagnose(signature: string | undefined, config: Config): Promise<void> {
  if (!signature) {
    console.error("Missing transaction signature.");
    console.error("Usage: txdoctor diagnose <signature>");
    process.exitCode = 1;
    return;
  }

  const diagnosis = await diagnoseSignature(signature, {
    useMockData: config.useMockData,
    cluster: config.cluster,
    primaryRpcUrl: config.primaryRpcUrl,
    fallbackRpcUrl: config.fallbackRpcUrl,
    commitment: DEFAULT_COMMITMENT
  });

  printDiagnosis(diagnosis, config);
}

function runDemoReport(config: Config): void {
  console.log("Solana TX Doctor - Demo Report");
  console.log(`Mode: ${config.useMockData ? "mock" : "live config with mock report"}`);
  console.log(`Cluster: ${config.cluster}`);
  console.log("");
  console.log(`Transactions observed: ${MOCK_DEMO_REPORT.transactionsObserved}`);
  console.log(`Success rate: ${MOCK_DEMO_REPORT.successRate}%`);
  console.log(`Median landing: ${MOCK_DEMO_REPORT.medianLandingMs}ms`);
  console.log(`P95 landing: ${MOCK_DEMO_REPORT.p95LandingMs}ms`);
  console.log(`Failed attempts: ${MOCK_DEMO_REPORT.failedAttempts}`);
  console.log(`Recovered by retry/fallback: ${MOCK_DEMO_REPORT.retryRecovered}`);
  console.log(`RPC availability: ${MOCK_DEMO_REPORT.rpcAvailability}%`);
  console.log("");
  console.log("Top reliability issues:");

  for (const issue of MOCK_DEMO_REPORT.topIssues) {
    const metadata = getErrorMetadata(issue.code);
    console.log(`- ${issue.code}: ${issue.count} cases - ${metadata.label}`);
    console.log(`  Fix: ${metadata.recommendedFix}`);
  }

  console.log("");
  console.log("Demo takeaway: Solana TX Doctor turns failed or delayed transactions into clear causes and next actions.");
}

function printDiagnosis(diagnosis: TxDoctorSignatureDiagnosis, config: Config): void {
  console.log("Solana TX Doctor - Transaction Diagnosis");
  console.log(`Mode: ${config.useMockData ? "mock" : "live"}`);
  console.log(`Cluster: ${config.cluster}`);
  console.log(`Signature: ${diagnosis.signature ?? "n/a"}`);
  console.log(`Status: ${formatDiagnosisStatus(diagnosis)}`);
  console.log(`RPC used: ${diagnosis.rpcUsed ?? "n/a"}`);
  console.log(`Latency: ${diagnosis.latencyMs}ms`);

  if (diagnosis.slot !== null && diagnosis.slot !== undefined) {
    console.log(`Status slot: ${diagnosis.slot}`);
  }

  if (diagnosis.transactionFound) {
    console.log(`Transaction slot: ${formatNullableNumber(diagnosis.transactionSlot ?? null)}`);
    console.log(`Transaction version: ${diagnosis.transactionVersion ?? "legacy/unknown"}`);
    console.log(`Fee: ${formatNullableNumber(diagnosis.feeLamports ?? null)} lamports`);
    console.log(`Compute units: ${formatNullableNumber(diagnosis.computeUnitsConsumed ?? null)}`);
  }

  if (diagnosis.recentBlockhash) {
    console.log(`Recent blockhash: ${diagnosis.recentBlockhash}`);
    console.log(`Blockhash still valid: ${formatNullableBoolean(diagnosis.blockhashValid ?? null)}`);
  }

  console.log("");

  if (diagnosis.classification) {
    printClassification(diagnosis);
  } else {
    console.log("Likely issue: none detected from signature status");
    console.log("Recommendation: the signature is visible on the configured RPC. Check landing latency or app-side confirmation polling if users still saw a delay.");
  }

  if (diagnosis.rawError) {
    console.log("");
    console.log(`Raw error: ${diagnosis.rawError}`);
  }

  if ((diagnosis.logErrorSignals?.length ?? 0) > 0) {
    console.log("");
    console.log("Log signals:");

    for (const item of diagnosis.logErrorSignals ?? []) {
      console.log(`- ${item}`);
    }
  }

  console.log("");
  console.log("Evidence:");

  for (const item of diagnosis.evidence) {
    console.log(`- ${item}`);
  }
}

function printClassification(diagnosis: TxDoctorSignatureDiagnosis): void {
  if (!diagnosis.classification) {
    return;
  }

  const metadata = getErrorMetadata(diagnosis.classification);
  const confidence =
    typeof diagnosis.classificationConfidence === "number"
      ? `, confidence ${formatPercent(diagnosis.classificationConfidence)}`
      : "";

  console.log(`Likely issue: ${metadata.code} (${metadata.label}${confidence})`);
  console.log(`Developer explanation: ${diagnosis.developerExplanation ?? metadata.developerExplanation}`);
  console.log(`User explanation: ${diagnosis.userExplanation ?? metadata.userExplanation}`);
  console.log(`Recommended fix: ${diagnosis.recommendedFix ?? metadata.recommendedFix}`);

  if ((diagnosis.matchedSignals?.length ?? 0) > 0) {
    console.log(`Matched signals: ${diagnosis.matchedSignals?.join(", ")}`);
  }
}

function readConfig(): Config {
  const cluster = parseCluster(process.env.SOLANA_CLUSTER);
  const defaultRpcUrl = clusterApiUrl(cluster);

  return {
    useMockData: parseBoolean(process.env.USE_MOCK_DATA, true),
    cluster,
    primaryRpcUrl: process.env.PRIMARY_RPC_URL || defaultRpcUrl,
    fallbackRpcUrl: process.env.FALLBACK_RPC_URL || defaultRpcUrl
  };
}

function loadDotEnv(): void {
  const envPath = resolve(process.cwd(), ".env");

  if (!existsSync(envPath)) {
    return;
  }

  const contents = readFileSync(envPath, "utf8");

  for (const line of contents.split(/\r?\n/)) {
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const equalsIndex = trimmed.indexOf("=");

    if (equalsIndex === -1) {
      continue;
    }

    const key = trimmed.slice(0, equalsIndex).trim();
    const value = stripEnvQuotes(trimmed.slice(equalsIndex + 1).trim());

    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

function parseCluster(value: string | undefined): TxDoctorCluster {
  if (value === "devnet" || value === "testnet" || value === "mainnet-beta") {
    return value;
  }

  return DEFAULT_CLUSTER;
}

function parseBoolean(value: string | undefined, defaultValue: boolean): boolean {
  if (value === undefined) {
    return defaultValue;
  }

  return ["1", "true", "yes", "on"].includes(value.toLowerCase());
}

function stripEnvQuotes(value: string): string {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }

  return value;
}

function formatRpcHealthLine(endpoint: RpcEndpointHealth): string {
  return `${formatRpcEndpointName(endpoint)}: ${endpoint.status}, ${formatNullableMs(endpoint.latencyMs)}, slot ${formatNullableNumber(
    endpoint.slot
  )}, slot drift ${formatNullableNumber(endpoint.slotDrift)}`;
}

function formatRpcEndpointName(endpoint: RpcEndpointHealth): string {
  return endpoint.rpcUsed === "primary" ? "Primary RPC" : "Fallback RPC";
}

function formatRpcCheckLine(check: RpcHealthCheck): string {
  const latency = check.latencyMs === null ? "" : ` in ${check.latencyMs}ms`;
  const value = check.value === null ? "" : `, value ${check.value}`;

  return `${check.name}: ${check.status}${latency}${value} - ${check.message}`;
}

function formatNullableMs(value: number | null): string {
  return value === null ? "n/a" : `${value}ms`;
}

function formatNullableNumber(value: number | null): string {
  return value === null ? "n/a" : String(value);
}

function formatNullableBoolean(value: boolean | null): string {
  return value === null ? "n/a" : value ? "yes" : "no";
}

function formatDiagnosisStatus(diagnosis: TxDoctorSignatureDiagnosis): string {
  return diagnosis.confirmationStatus ? `${diagnosis.status} (${diagnosis.confirmationStatus})` : diagnosis.status;
}

function formatPercent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function shortenHash(value: string): string {
  return value.length <= 14 ? value : `${value.slice(0, 6)}...${value.slice(-6)}`;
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
