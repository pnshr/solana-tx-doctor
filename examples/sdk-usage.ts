import { createTxDoctorClient } from "@solana-tx-doctor/sdk";
import { clusterApiUrl, type Transaction, type VersionedTransaction } from "@solana/web3.js";

const client = createTxDoctorClient({
  primaryRpcUrl: process.env.PRIMARY_RPC_URL ?? clusterApiUrl("devnet"),
  fallbackRpcUrl: process.env.FALLBACK_RPC_URL,
  cluster: "devnet",
  useMockData: process.env.USE_MOCK_DATA !== "false",
  timeoutMs: 15_000,
  maxRetries: 2
});

const health = await client.checkRpcHealth();
console.log("RPC health:", health.recommendation);

const diagnosis = await client.diagnoseSignature(
  "5MockTxSignature1111111111111111111111111111111111111111111"
);
console.log("Diagnosis:", diagnosis.classification, diagnosis.developerExplanation);

const classification = client.classifySolanaError("TransactionExpiredBlockheightExceededError");
console.log("Recommended fix:", classification.recommendedFix);

async function sendSignedTransactionFromWallet(signedTransaction: Transaction | VersionedTransaction) {
  const result = await client.sendAndDiagnose(signedTransaction, {
    simulate: true,
    commitment: "confirmed"
  });

  console.log("Send status:", result.status);
  console.log("Reliability diagnosis:", result.diagnosis.summary);
  console.log("Retry/fallback:", {
    retryCount: result.retry.retryCount,
    fallbackUsed: result.retry.fallbackUsed,
    recovered: result.retry.recovered
  });
  console.log("Recommended action:", result.recommendedAction.message);

  if (result.recommendedAction.code === "REBUILD_AND_RESIGN") {
    console.log("Important: rebuild the transaction with a fresh blockhash and ask the wallet to sign again.");
  }

  return result;
}

void sendSignedTransactionFromWallet;
