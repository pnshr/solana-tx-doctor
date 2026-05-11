# Solana TX Doctor

Solana TX Doctor is a hackathon-ready Solana developer tool for diagnosing failed, dropped, expired, delayed, or poorly landing transactions.

It helps teams turn confusing Solana transaction behavior into clear classifications, RPC health signals, developer guidance, and user-safe explanations.

## Problem

Solana dApps often fail in ways that are hard for developers and users to interpret:

- A transaction signature is created, but the transaction never appears confirmed.
- A shared RPC endpoint times out, rate limits, or returns stale data.
- A blockhash expires before a transaction lands.
- Compute budget or priority fee settings are too low for current conditions.
- Program errors, simulation failures, and wallet cancellations look similar in product UI.

Without a common diagnostic layer, teams over-retry transactions, show vague error messages, and lose user trust during network or RPC instability.

## Solution

Solana TX Doctor provides a small TypeScript-first toolkit for transaction reliability diagnosis:

- A shared Solana error classifier.
- A mock-first dashboard for reliability metrics and recent failures.
- A user-facing diagnosis console for pasted signatures and raw Solana/RPC errors.
- RPC health checks for primary and fallback endpoints.
- A CLI for local diagnosis and demo reports.
- A TypeScript SDK for dApps that want diagnosis, RPC health, and retry/fallback helpers.
- A demo dApp route that shows realistic transaction failure and recovery scenarios.

The MVP defaults to devnet and `USE_MOCK_DATA=true`, so judges and developers can run it without a wallet, private RPC endpoint, database, or live network dependency.

## Features

- Classifies common Solana and RPC issues:
  - `RPC_RATE_LIMIT`
  - `RPC_TIMEOUT`
  - `RPC_UNAVAILABLE`
  - `BLOCKHASH_EXPIRED`
  - `SIMULATION_FAILED`
  - `INSUFFICIENT_FUNDS`
  - `COMPUTE_LIMIT_EXCEEDED`
  - `PRIORITY_FEE_TOO_LOW`
  - `PROGRAM_ERROR`
  - `USER_REJECTED`
  - `SIGNATURE_NOT_FOUND`
  - `WRONG_CLUSTER`
  - `UNKNOWN_ERROR`
- Explains errors for both developers and end users.
- Shows recommended fixes for each classification.
- Checks RPC latency, slot freshness, block height, and recent blockhash availability.
- Supports deterministic mock flows for reliable demos.
- Provides bounded retry/backoff and optional fallback RPC support in the SDK send path.
- Includes dashboard routes for overview, RPC health, transactions, errors, and demo scenarios.

## Project Structure

```text
apps/
  dashboard/
    src/app/                    User-facing diagnosis app and API routes
    src/app/dashboard/          Dashboard overview and detail pages
    src/app/demo/               Mock-first demo dApp
    src/components/             Shared dashboard and demo UI
    src/data/                   Deterministic mock data and demo scenarios
docs/
  ARCHITECTURE.md               System design and data flow
  DEMO_SCRIPT.md                3-minute hackathon demo script
  INTEGRATION_GUIDE.md          SDK integration guide
  PITCH.md                      Submission pitch material
  ROADMAP.md                    MVP and post-hackathon roadmap
examples/
  package.json                  ESM boundary for the TypeScript SDK example
  sdk-usage.ts                  Small SDK usage example
packages/
  classifier/                   Shared error classifier
  cli/                          txdoctor command-line tool
  sdk/                          TypeScript SDK
```

## Requirements

- Node.js 20 or newer
- npm

## Setup

Install dependencies from the repository root:

```bash
npm install
```

On Windows PowerShell, use `npm.cmd` if script execution policy blocks `npm.ps1`:

```powershell
npm.cmd install
```

Create a local environment file:

```bash
cp .env.example .env
```

PowerShell equivalent:

```powershell
Copy-Item .env.example .env
```

## Environment Variables

Default `.env.example` values:

```bash
USE_MOCK_DATA=true
SOLANA_CLUSTER=devnet
PRIMARY_RPC_URL=https://api.devnet.solana.com
FALLBACK_RPC_URL=https://api.devnet.solana.com
TX_DOCTOR_HISTORY_PATH=.data/diagnosis-history.json
```

| Variable | Default | Purpose |
| --- | --- | --- |
| `USE_MOCK_DATA` | `true` | Keeps dashboard, CLI, SDK, and demo flows deterministic where mock mode is supported. |
| `SOLANA_CLUSTER` | `devnet` | Cluster used by CLI and SDK live flows. Supported values are `devnet`, `testnet`, and `mainnet-beta`; devnet is the MVP default. |
| `PRIMARY_RPC_URL` | `https://api.devnet.solana.com` | Primary Solana RPC endpoint for live checks and sends. |
| `FALLBACK_RPC_URL` | `https://api.devnet.solana.com` | Optional fallback endpoint for RPC health comparison and retry/fallback flows. |
| `TX_DOCTOR_HISTORY_PATH` | `.data/diagnosis-history.json` | Local JSON file used by the dashboard API for saved diagnosis history. |

Do not put private keys, seed phrases, access tokens, or secret RPC URLs in frontend-exposed environment variables. This MVP does not require a wallet private key.

## Run the User App

Start the Next.js app:

```bash
npm run dev
```

PowerShell:

```powershell
npm.cmd run dev
```

Open the working diagnosis console:

```text
http://localhost:3000/
```

The app lets you:

- Paste a transaction signature and get a diagnosis.
- Paste raw Solana, wallet, simulation, or RPC error text and classify it.
- Check configured RPC health from the same screen.
- Save diagnoses into local dashboard history.
- Run fully in `USE_MOCK_DATA=true` mode without a wallet, private RPC endpoint, database, or live Solana dependency.

Dashboard routes:

```text
http://localhost:3000/dashboard
```

If port `3000` is already in use, Next.js prints the next available local URL in the terminal. Use that printed URL with the same routes.

- `http://localhost:3000/dashboard`
- `http://localhost:3000/dashboard/rpc`
- `http://localhost:3000/dashboard/transactions`
- `http://localhost:3000/dashboard/errors`

## Run the Demo App

Start the same dev server:

```bash
npm run dev
```

Open:

```text
http://localhost:3000/demo
```

If the dev server selected another port, open the same `/demo` route on the printed local URL.

The demo dApp is mock-first and includes these scenarios:

- Normal transaction flow
- Forced failed transaction
- Slow RPC simulation
- Fallback RPC simulation
- Blockhash expired simulation
- Priority fee too low simulation

The latest demo run is saved to browser local storage and surfaced on the dashboard overview.

## Use the CLI

Build the CLI before running local commands:

```bash
npm run build -w @solana-tx-doctor/cli
```

PowerShell:

```powershell
npm.cmd run build -w @solana-tx-doctor/cli
```

Run CLI commands from the repository root:

```bash
npm exec txdoctor -- rpc-health
npm exec txdoctor -- explain BLOCKHASH_EXPIRED
npm exec txdoctor -- diagnose 5MockTxSignature1111111111111111111111111111111111111111111
npm exec txdoctor -- demo-report
```

PowerShell:

```powershell
npm.cmd exec txdoctor -- rpc-health
npm.cmd exec txdoctor -- explain BLOCKHASH_EXPIRED
npm.cmd exec txdoctor -- diagnose 5MockTxSignature1111111111111111111111111111111111111111111
npm.cmd exec txdoctor -- demo-report
```

Mock mode is enabled by default. For live devnet lookup, set `USE_MOCK_DATA=false` and configure safe devnet RPC URLs in `.env`.

## Use the SDK

Build the SDK package:

```bash
npm run build -w @solana-tx-doctor/sdk
```

PowerShell:

```powershell
npm.cmd run build -w @solana-tx-doctor/sdk
```

Import it from TypeScript inside this workspace:

```ts
import { createTxDoctorClient } from "@solana-tx-doctor/sdk";
import { clusterApiUrl } from "@solana/web3.js";

const txDoctor = createTxDoctorClient({
  primaryRpcUrl: process.env.PRIMARY_RPC_URL ?? clusterApiUrl("devnet"),
  fallbackRpcUrl: process.env.FALLBACK_RPC_URL,
  cluster: "devnet",
  useMockData: true,
  maxRetries: 2
});

const health = await txDoctor.checkRpcHealth();
const diagnosis = await txDoctor.diagnoseSignature(
  "5MockTxSignature1111111111111111111111111111111111111111111"
);

const classification = txDoctor.classifySolanaError(
  "TransactionExpiredBlockheightExceededError: Signature expired because block height exceeded"
);

console.log(health.recommendation);
console.log(diagnosis.classification);
console.log(classification.recommendedFix);
```

Main SDK exports:

- `createTxDoctorClient(config)`
- `checkRpcHealth(config?)`
- `classifySolanaError(input)`
- `explainErrorForUser(errorCode)`
- `explainErrorForDeveloper(errorCode)`
- `getRecommendedFix(errorCode)`
- `diagnoseSignature(signature, options?)`
- `sendAndConfirmWithDoctor(transaction, options?)`

`sendAndConfirmWithDoctor` accepts an already prepared and signed legacy or versioned transaction. It does not manage wallets, private keys, transaction builders, blockhash refresh, transaction rebuilding, or re-signing.

See `examples/sdk-usage.ts` for a small Node-oriented example. The example is an ESM TypeScript file and can be typechecked from the repository root:

```bash
npm exec tsc -- --noEmit --module NodeNext --moduleResolution NodeNext --target ES2022 --skipLibCheck --strict examples/sdk-usage.ts
```

On Node.js versions that support built-in TypeScript type stripping, it can also be run directly:

```bash
node --experimental-strip-types examples/sdk-usage.ts
```

## Mock Mode

Mock mode is the safest way to run the MVP:

```bash
USE_MOCK_DATA=true
```

In mock mode:

- The dashboard and demo app use deterministic local data.
- The CLI returns predictable health, diagnosis, and report output.
- The SDK returns deterministic RPC health, signature diagnosis, and send lifecycle results.
- No wallet, private RPC endpoint, database, or live Solana network dependency is required.

To try live devnet checks:

```bash
USE_MOCK_DATA=false
SOLANA_CLUSTER=devnet
PRIMARY_RPC_URL=https://api.devnet.solana.com
FALLBACK_RPC_URL=https://api.devnet.solana.com
```

Live mode is intentionally basic in this MVP. CLI diagnosis uses signature status lookup. SDK send/confirm requires the caller to provide an already signed transaction.

## Validation Commands

These commands are expected to run from the repository root:

```bash
npm run test
npm run typecheck
npm run build
```

PowerShell:

```powershell
npm.cmd run test
npm.cmd run typecheck
npm.cmd run build
```

Known environment note: PowerShell may block bare `npm` through `npm.ps1`. Use `npm.cmd` when that happens.

## Screenshots

Screenshots are not committed yet. Suggested placeholders for the hackathon submission:

- Dashboard overview: `docs/screenshots/dashboard-overview.png`
- RPC health page: `docs/screenshots/rpc-health.png`
- Demo dApp scenario: `docs/screenshots/demo-scenario.png`
- CLI output: `docs/screenshots/cli-output.png`

## Current Limitations

- The `/dashboard/rpc` page is mock-oriented by design; the user app, server API route, CLI, and SDK can perform live read-only devnet RPC health checks when `USE_MOCK_DATA=false`.
- The demo dApp is mock-first and includes an optional wallet-backed devnet self-transfer flow.
- CLI live transaction diagnosis is intentionally basic and relies on configured RPC signature status lookup.
- SDK live send/confirm does not rebuild transactions, refresh blockhashes, re-sign, or integrate wallets.
- Retrying the same signed transaction can help RPC timeout, rate-limit, and unavailable errors, but it cannot fix expired blockhashes, insufficient funds, program errors, or low priority fees without rebuilding the transaction.
- Dashboard latest demo event uses browser local storage, not a backend database.
- Avoid running multiple Next.js dev/start servers from the same checkout at the same time because they share `.next` output.
- `npm audit` currently reports 17 moderate advisories from upstream `@solana/web3.js`/wallet adapter dependency chains and Next.js bundled PostCSS; npm did not offer a safe nonbreaking automatic fix during the final audit.

## Docs

- [Integration Guide](docs/INTEGRATION_GUIDE.md)
- [Demo Script](docs/DEMO_SCRIPT.md)
- [Pitch](docs/PITCH.md)
- [Roadmap](docs/ROADMAP.md)
- [Architecture](docs/ARCHITECTURE.md)
