# Integration Guide

This guide shows how a Solana dApp can use the Solana TX Doctor SDK to classify transaction issues, explain errors, check RPC health, and wrap send/confirm behavior.

## Install or Import

During the hackathon, the SDK lives inside this monorepo as `@solana-tx-doctor/sdk`.

Inside this repository:

```bash
npm install
npm run build -w @solana-tx-doctor/sdk
```

PowerShell:

```powershell
npm.cmd install
npm.cmd run build -w @solana-tx-doctor/sdk
```

In a future published package flow, the install command would be:

```bash
npm install @solana-tx-doctor/sdk @solana/web3.js
```

If consuming locally before publication, use a workspace or file dependency that points to `packages/sdk`.

## Basic Usage

```ts
import { createTxDoctorClient } from "@solana-tx-doctor/sdk";
import { clusterApiUrl } from "@solana/web3.js";

const txDoctor = createTxDoctorClient({
  cluster: "devnet",
  primaryRpcUrl: process.env.PRIMARY_RPC_URL ?? clusterApiUrl("devnet"),
  fallbackRpcUrl: process.env.FALLBACK_RPC_URL,
  useMockData: process.env.USE_MOCK_DATA !== "false",
  timeoutMs: 15_000,
  maxRetries: 2
});

const rpcHealth = await txDoctor.checkRpcHealth();
console.log(rpcHealth.recommendation);

const diagnosis = await txDoctor.diagnoseSignature("5MockTxSignature1111111111111111111111111111111111111111111");
console.log(diagnosis.classification, diagnosis.recommendedFix);
```

## RPC Config Example

Use devnet by default for demos and development:

```ts
const txDoctor = createTxDoctorClient({
  cluster: "devnet",
  primaryRpcUrl: "https://api.devnet.solana.com",
  fallbackRpcUrl: "https://api.devnet.solana.com",
  useMockData: true
});
```

For live checks, keep secrets out of frontend code. If an RPC URL contains a private token, route it through a backend or server-only environment variable.

```ts
const txDoctor = createTxDoctorClient({
  cluster: "devnet",
  primaryRpcUrl: process.env.PRIMARY_RPC_URL,
  fallbackRpcUrl: process.env.FALLBACK_RPC_URL,
  useMockData: false,
  timeoutMs: 10_000,
  maxRetries: 2
});
```

## SDK Example

The repository includes `examples/sdk-usage.ts`. It is marked as ESM by `examples/package.json` so top-level `await` typechecks cleanly.

Typecheck it from the repository root:

```bash
npm exec tsc -- --noEmit --module NodeNext --moduleResolution NodeNext --target ES2022 --skipLibCheck --strict examples/sdk-usage.ts
```

On Node.js versions with built-in TypeScript type stripping, it can also be run directly:

```bash
node --experimental-strip-types examples/sdk-usage.ts
```

## Error Explanation Example

```ts
const classification = txDoctor.classifySolanaError(
  "TransactionExpiredBlockheightExceededError: Signature expired because block height exceeded"
);

console.log(classification.code);
console.log(classification.developerExplanation);
console.log(classification.userExplanation);
console.log(classification.recommendedFix);
```

Expected classification:

```text
BLOCKHASH_EXPIRED
```

Use developer explanations in logs, support tooling, dashboards, and internal debugging UI. Use user explanations in product surfaces where the user needs reassurance and a next action.

## Send and Confirm Wrapper

`sendAndConfirmWithDoctor` accepts an already prepared and signed Solana transaction.

```ts
const result = await txDoctor.sendAndConfirmWithDoctor(signedTransaction, {
  simulate: true,
  maxRetries: 2,
  onLifecycleEvent(event) {
    console.log(event.stage, event.rpcUsed, event.classification);
  }
});

console.log(result.status);
console.log(result.classification);
console.log(result.recommendedFix);
```

Important MVP limitation: the SDK does not create transactions, connect wallets, hold private keys, refresh blockhashes, rebuild instructions, or re-sign transactions. Your app remains responsible for those steps.

## Best Practices

- Keep `USE_MOCK_DATA=true` for demos, CI smoke checks, and local onboarding.
- Use devnet until you explicitly need another cluster.
- Do not expose private RPC tokens through `NEXT_PUBLIC_*` variables.
- Classify raw wallet, simulation, RPC, and confirmation errors before showing users a generic failure.
- Retry only transient RPC issues such as rate limits, timeouts, and unavailable endpoints.
- Do not retry deterministic failures such as insufficient funds, program errors, simulation failures, and expired blockhashes with the same signed transaction.
- For blockhash expiration, rebuild with a fresh blockhash and request a new signature.
- For low priority fees, estimate current priority fees and rebuild with a higher compute unit price.
- For compute failures, increase the compute unit limit or reduce instruction cost before retrying.
- Compare primary and fallback RPC health before declaring a transaction dropped.
- Treat live devnet signature lookup as read-only diagnosis. Actual sends still require your dApp to prepare, sign, and own transaction rebuilding logic.
