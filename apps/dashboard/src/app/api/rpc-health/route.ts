import { NextResponse } from "next/server";
import {
  checkRpcHealth,
  type RpcEndpointHealth,
  type RpcHealthCheck,
  type RpcHealthCheckResult,
  type TxDoctorCluster
} from "@solana-tx-doctor/sdk";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await checkRpcHealth({
      useMockData: parseBoolean(process.env.USE_MOCK_DATA, true),
      cluster: parseCluster(process.env.SOLANA_CLUSTER),
      primaryRpcUrl: process.env.PRIMARY_RPC_URL,
      fallbackRpcUrl: process.env.FALLBACK_RPC_URL
    });

    return NextResponse.json(sanitizeRpcHealthResult(result));
  } catch (error: unknown) {
    return NextResponse.json({ error: sanitizeText(formatError(error)) }, { status: 500 });
  }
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

  return ["1", "true", "yes", "on"].includes(value.toLowerCase());
}

function sanitizeRpcHealthResult(result: RpcHealthCheckResult): RpcHealthCheckResult {
  return {
    ...result,
    recommendation: sanitizeText(result.recommendation),
    endpoints: result.endpoints.map(sanitizeEndpoint)
  };
}

function sanitizeEndpoint(endpoint: RpcEndpointHealth): RpcEndpointHealth {
  return {
    ...endpoint,
    note: sanitizeText(endpoint.note),
    checks: endpoint.checks.map(sanitizeCheck),
    developerExplanation: endpoint.developerExplanation ? sanitizeText(endpoint.developerExplanation) : null,
    userExplanation: endpoint.userExplanation ? sanitizeText(endpoint.userExplanation) : null,
    recommendedFix: endpoint.recommendedFix ? sanitizeText(endpoint.recommendedFix) : null
  };
}

function sanitizeCheck(check: RpcHealthCheck): RpcHealthCheck {
  return {
    ...check,
    message: sanitizeText(check.message)
  };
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
