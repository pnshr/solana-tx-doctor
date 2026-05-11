# Architecture

Solana TX Doctor is a TypeScript monorepo with one Next.js app and three reusable packages.

## High-Level Layout

```text
apps/dashboard
  Next.js dashboard and demo dApp routes

packages/classifier
  Shared error classifier and explanation metadata

packages/cli
  txdoctor command-line interface

packages/sdk
  TypeScript SDK for dApp integration
```

## Dashboard

The dashboard lives in `apps/dashboard`.

Current routes:

- `/dashboard`
- `/dashboard/rpc`
- `/dashboard/transactions`
- `/dashboard/errors`
- `/demo`

The dashboard uses deterministic data from `apps/dashboard/src/data/mock-data.ts`. It shows transaction reliability metrics, recent transaction attempts, RPC health, error breakdowns, and the latest demo event.

Current limitation: dashboard RPC health is mock-only. It does not call private RPC endpoints from frontend code.

## Demo dApp

The demo dApp is the `/demo` route inside the dashboard app.

It uses deterministic scenarios from `apps/dashboard/src/data/demo-scenarios.ts`:

- Normal transaction flow.
- Forced failed transaction.
- Slow RPC simulation.
- Fallback RPC simulation.
- Blockhash expired simulation.
- Priority fee too low simulation.

Each scenario produces transaction lifecycle events, classification output, developer explanation, user explanation, and recommended fix. The latest result is stored in browser local storage and read by the dashboard overview.

Current limitation: the demo does not integrate wallet adapter signing yet.

## Shared Classifier

The classifier lives in `packages/classifier`.

It exports:

- `classifySolanaError(input)`
- `explainErrorForUser(errorCode)`
- `explainErrorForDeveloper(errorCode)`
- `getRecommendedFix(errorCode)`
- `getErrorMetadata(errorCode)`
- Error code and metadata types.

The classifier normalizes unknown input into text, matches known Solana/RPC/wallet patterns, and returns:

- Error code.
- Label.
- Severity.
- Confidence.
- Matched signals.
- Developer explanation.
- User explanation.
- Recommended fix.

The dashboard, demo app, CLI, and SDK all reuse this package so classifications stay consistent.

## RPC Health Checker

RPC health is exposed through the CLI and SDK.

Live checks inspect:

- Request latency.
- Slot.
- Slot drift between configured endpoints.
- Block height.
- Recent blockhash availability.
- Request success or failure.

The SDK returns endpoint health with `healthy`, `degraded`, or `critical` status and an overall recommendation. The CLI prints a concise terminal version.

Mock mode returns deterministic health results so demos work without a live Solana dependency.

## CLI

The CLI lives in `packages/cli` and exposes the `txdoctor` executable.

Commands:

- `txdoctor rpc-health`
- `txdoctor explain <error-code>`
- `txdoctor diagnose <signature>`
- `txdoctor demo-report`

The CLI reads `.env` from the repository root. It defaults to `USE_MOCK_DATA=true` and `SOLANA_CLUSTER=devnet`.

Live diagnosis is intentionally basic: it uses `getSignatureStatuses` on the configured primary RPC and classifies the result.

## SDK

The SDK lives in `packages/sdk`.

Main exports:

- `createTxDoctorClient(config)`
- `checkRpcHealth(config?)`
- `diagnoseSignature(signature, options?)`
- `sendAndConfirmWithDoctor(transaction, options?)`
- Shared classifier helpers.

SDK behavior:

- Resolves safe defaults: devnet, mock mode, public devnet RPC.
- Checks RPC health in mock or live mode.
- Diagnoses signatures through mock data or live RPC status lookup.
- Can simulate, send, confirm, retry, and fall back for already signed transactions.
- Retries transient RPC failures with bounded backoff and jitter.

Current limitation: the SDK does not build transactions, connect wallets, manage private keys, refresh blockhashes, rebuild instructions, or re-sign transactions.

## Mock Mode

Mock mode is the default:

```text
USE_MOCK_DATA=true
```

Mock mode exists so the project can run during judging and development without:

- Wallet setup.
- Private RPC endpoint.
- Database.
- Live Solana network dependency.
- Secret environment variables.

Mock mode is deterministic across the dashboard, demo scenarios, CLI, and SDK.

## Data Flow

```text
Raw Solana/RPC/wallet error
  -> shared classifier
  -> code, severity, confidence, explanations, recommended fix
  -> dashboard, demo dApp, CLI, or SDK consumer
```

```text
Configured RPC endpoints
  -> CLI or SDK health check
  -> latency, slot, block height, recent blockhash result
  -> endpoint status and recommendation
```

```text
Prepared and signed transaction
  -> SDK sendAndConfirmWithDoctor
  -> optional simulation
  -> send through primary RPC
  -> retry transient RPC errors
  -> optional fallback RPC
  -> lifecycle events and final diagnosis
```

## Security Boundaries

- No private keys are stored or required.
- Secret RPC URLs must not be exposed in client-side environment variables.
- The dashboard does not call private RPC endpoints from frontend code.
- Mock mode should stay working at all times.
- Devnet remains the default cluster for MVP usage.
