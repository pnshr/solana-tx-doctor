import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  classifySolanaError,
  explainErrorForDeveloper,
  explainErrorForUser,
  getRecommendedFix,
  type SolanaErrorCode
} from "../src/index.js";

type ClassifierCase = {
  name: string;
  input: unknown;
  expected: SolanaErrorCode;
  minConfidence: number;
};

const cases: ClassifierCase[] = [
  {
    name: "RPC rate limit",
    input: "429 Too Many Requests: rate limit exceeded by public RPC",
    expected: "RPC_RATE_LIMIT",
    minConfidence: 0.95
  },
  {
    name: "RPC timeout",
    input: new Error("Transaction was not confirmed in 30.00 seconds. It is unknown if it succeeded."),
    expected: "RPC_TIMEOUT",
    minConfidence: 0.91
  },
  {
    name: "RPC unavailable",
    input: "503 Service Unavailable from https://api.devnet.solana.com",
    expected: "RPC_UNAVAILABLE",
    minConfidence: 0.9
  },
  {
    name: "blockhash expired",
    input: "TransactionExpiredBlockheightExceededError: Signature expired: block height exceeded",
    expected: "BLOCKHASH_EXPIRED",
    minConfidence: 0.96
  },
  {
    name: "simulation failed",
    input: "Transaction simulation failed: preflight failure before broadcast",
    expected: "SIMULATION_FAILED",
    minConfidence: 0.82
  },
  {
    name: "insufficient funds",
    input: "Attempt to debit an account but found no record of a prior credit",
    expected: "INSUFFICIENT_FUNDS",
    minConfidence: 0.95
  },
  {
    name: "compute limit exceeded",
    input: "Program failed to complete: exceeded maximum number of instructions allowed",
    expected: "COMPUTE_LIMIT_EXCEEDED",
    minConfidence: 0.94
  },
  {
    name: "priority fee too low",
    input: "Dropped due to congestion: priority fee too low to be competitive",
    expected: "PRIORITY_FEE_TOO_LOW",
    minConfidence: 0.82
  },
  {
    name: "program error",
    input: {
      logs: ["Program log: Error: invalid account data"],
      err: { InstructionError: [0, { Custom: 6001 }] }
    },
    expected: "PROGRAM_ERROR",
    minConfidence: 0.86
  },
  {
    name: "user rejected",
    input: "WalletSignTransactionError: User rejected the request.",
    expected: "USER_REJECTED",
    minConfidence: 0.96
  },
  {
    name: "signature not found",
    input: "getSignatureStatuses returned null: signature not found",
    expected: "SIGNATURE_NOT_FOUND",
    minConfidence: 0.84
  },
  {
    name: "wrong cluster",
    input: "Transaction not found on devnet; expected mainnet-beta cluster",
    expected: "WRONG_CLUSTER",
    minConfidence: 0.88
  },
  {
    name: "unknown error",
    input: "Unexpected wallet adapter state while polling confirmation",
    expected: "UNKNOWN_ERROR",
    minConfidence: 0.25
  }
];

describe("classifySolanaError", () => {
  for (const testCase of cases) {
    it(`classifies ${testCase.name}`, () => {
      const result = classifySolanaError(testCase.input);

      assert.equal(result.code, testCase.expected);
      assert.ok(result.confidence >= testCase.minConfidence);
      assert.ok(result.label.length > 0);
      assert.ok(result.userExplanation.length > 0);
      assert.ok(result.developerExplanation.length > 0);
      assert.ok(result.recommendedFix.length > 0);
    });
  }

  it("uses exported explanation helpers", () => {
    assert.match(explainErrorForDeveloper("BLOCKHASH_EXPIRED"), /expired recent blockhash/i);
    assert.match(explainErrorForUser("RPC_RATE_LIMIT"), /provider is overloaded/i);
    assert.match(getRecommendedFix("BLOCKHASH_EXPIRED"), /fresh blockhash/i);
  });
});
