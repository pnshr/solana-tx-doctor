import assert from "node:assert/strict";
import test from "node:test";
import {
  checkRpcHealth,
  classifySolanaError,
  createTxDoctorClient,
  diagnoseSignature,
  explainErrorForDeveloper,
  sendAndDiagnose,
  sendAndConfirmWithDoctor
} from "../src/index.js";
import { calculateRetryDelayMs } from "../src/retry.js";

test("re-exports the shared classifier helpers", () => {
  const classification = classifySolanaError("429 Too Many Requests: rate limit exceeded");

  assert.equal(classification.code, "RPC_RATE_LIMIT");
  assert.match(explainErrorForDeveloper("BLOCKHASH_EXPIRED"), /blockhash/i);
});

test("returns deterministic mock RPC health", async () => {
  const health = await checkRpcHealth({
    useMockData: true,
    fallbackRpcUrl: "mock-fallback"
  });

  assert.equal(health.mode, "mock");
  assert.equal(health.cluster, "devnet");
  assert.equal(health.status, "degraded");
  assert.equal(health.endpoints.length, 2);
  assert.equal(health.endpoints[0]?.rpcUsed, "primary");
  assert.equal(health.endpoints[1]?.rpcUsed, "fallback");
  assert.equal(health.endpoints[0]?.success, true);
  assert.deepEqual(
    health.endpoints[0]?.checks.map((check) => check.name),
    ["latency", "getSlot", "getBlockHeight", "getLatestBlockhash", "slotFreshness"]
  );
  assert.equal(health.endpoints[1]?.slotDrift, 12);
  assert.equal(health.endpoints[1]?.checks.find((check) => check.name === "slotFreshness")?.status, "success");
});

test("diagnoses mock signatures with classifier output", async () => {
  const diagnosis = await diagnoseSignature("5MockSignature111111111111111111111111111111111111111");

  assert.equal(diagnosis.status, "failed");
  assert.equal(diagnosis.classification, "BLOCKHASH_EXPIRED");
  assert.equal(diagnosis.confirmationStatus, "expired");
  assert.equal(diagnosis.transactionFound, false);
  assert.equal(diagnosis.blockhashValid, false);
  assert.deepEqual(diagnosis.logs, []);
  assert.ok((diagnosis.classificationConfidence ?? 0) >= 0.96);
  assert.ok(diagnosis.evidence.length >= 3);
  assert.ok(diagnosis.recommendedFix?.includes("blockhash"));
});

test("mock send result includes lifecycle and retry details", async () => {
  const events: string[] = [];
  const result = await sendAndConfirmWithDoctor({} as Parameters<typeof sendAndConfirmWithDoctor>[0], {
    useMockData: true,
    fallbackRpcUrl: "mock-fallback",
    onLifecycleEvent: (event) => events.push(event.stage)
  });

  assert.equal(result.status, "confirmed");
  assert.equal(result.rpcUsed, "fallback");
  assert.equal(result.retryCount, 1);
  assert.deepEqual(events, ["created", "simulated", "sent", "retried", "confirmed"]);
});

test("sendAndDiagnose returns retry, fallback, diagnosis, and action details", async () => {
  const result = await sendAndDiagnose({} as Parameters<typeof sendAndDiagnose>[0], {
    useMockData: true,
    fallbackRpcUrl: "mock-fallback"
  });

  assert.equal(result.status, "confirmed");
  assert.equal(result.retry.retryCount, 1);
  assert.equal(result.retry.fallbackConfigured, true);
  assert.equal(result.retry.fallbackUsed, true);
  assert.equal(result.retry.recovered, true);
  assert.equal(result.recommendedAction.code, "NONE");
  assert.equal(result.diagnosis.status, "confirmed");
  assert.equal(result.diagnosis.recommendedAction.code, "NONE");
  assert.match(result.diagnosis.summary, /confirmed/i);
  assert.ok(result.diagnosis.evidence.some((item) => /Fallback RPC/i.test(item)));
});

test("sendAndDiagnose requires rebuild and re-sign for expired blockhash", async () => {
  const expiredTransaction = {
    serialize() {
      throw new Error("TransactionExpiredBlockheightExceededError: block height exceeded");
    }
  } as unknown as Parameters<typeof sendAndDiagnose>[0];

  const result = await sendAndDiagnose(expiredTransaction, {
    useMockData: false,
    primaryRpcUrl: "http://127.0.0.1:8899",
    simulate: false,
    maxRetries: 2,
    timeoutMs: 10
  });

  assert.equal(result.status, "failed");
  assert.equal(result.classification, "BLOCKHASH_EXPIRED");
  assert.equal(result.retry.retryCount, 0);
  assert.equal(result.retry.retryable, false);
  assert.equal(result.recommendedAction.code, "REBUILD_AND_RESIGN");
  assert.equal(result.recommendedAction.requiresNewSignature, true);
  assert.equal(result.recommendedAction.safeToRetrySameSignedTransaction, false);
  assert.match(result.recommendedAction.message, /rebuild/i);
  assert.match(result.recommendedAction.message, /signature/i);
  assert.ok(result.diagnosis.evidence.some((item) => /new signature/i.test(item)));
});

test("client binds config defaults", async () => {
  const client = createTxDoctorClient({
    useMockData: true,
    fallbackRpcUrl: "mock-fallback"
  });

  const health = await client.checkRpcHealth();
  const sendResult = await client.sendAndDiagnose({} as Parameters<typeof sendAndDiagnose>[0]);

  assert.equal(health.mode, "mock");
  assert.equal(health.endpoints.length, 2);
  assert.equal(sendResult.retry.fallbackConfigured, true);
});

test("retry delay uses exponential backoff with deterministic jitter", () => {
  assert.equal(
    calculateRetryDelayMs({
      attempt: 0,
      baseDelayMs: 100,
      maxDelayMs: 1_000,
      jitterRatio: 0,
      random: () => 0.5
    }),
    100
  );
  assert.equal(
    calculateRetryDelayMs({
      attempt: 2,
      baseDelayMs: 100,
      maxDelayMs: 1_000,
      jitterRatio: 0,
      random: () => 0.5
    }),
    400
  );
});
