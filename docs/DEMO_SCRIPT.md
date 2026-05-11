# 3-Minute Demo Script

## Goal

Show that Solana TX Doctor turns confusing transaction failures into clear diagnosis, RPC health signals, and practical next actions for Solana developers.

## Before Presenting

Use mock mode for the primary demo:

```bash
npm install
npm run build
npm run dev
```

PowerShell:

```powershell
npm.cmd install
npm.cmd run build
npm.cmd run dev
```

Keep `.env` aligned with `.env.example` unless you intentionally want live read-only devnet checks:

```text
USE_MOCK_DATA=true
SOLANA_CLUSTER=devnet
```

## 0:00-0:25 - Problem Statement

"Solana transactions can fail or disappear in ways that are hard to explain. A user sees a spinner or vague wallet error, while the developer has to guess whether the problem was RPC instability, blockhash expiration, compute budget, priority fee, simulation, or confirmation polling. Solana TX Doctor gives dApps a shared diagnostic layer for those reliability problems."

## 0:25-0:50 - Show a Failed or Confusing Transaction

Open:

```text
http://localhost:3000/demo
```

If Next.js reports that port `3000` is busy, use the local URL printed by `npm run dev` and open the same `/demo` route.

Select `Blockhash expired simulation` or `Priority fee too low simulation`.

Click `Send demo transaction`.

Point out:

- A transaction-like flow starts normally.
- The user would usually see an ambiguous failure or delayed confirmation.
- The demo uses deterministic mock data, so no wallet or private key is required.

## 0:50-1:15 - Show TX Doctor Classification

In the demo result panel, highlight:

- Status
- RPC used
- Latency
- Retries
- Diagnosis code
- Developer explanation
- User explanation
- Recommended fix

Example narration:

"Instead of saying 'transaction failed', TX Doctor classifies this as `BLOCKHASH_EXPIRED`. It tells the developer to fetch a fresh blockhash, rebuild, re-sign, and resend. It tells the user that funds were not lost and they should try again."

## 1:15-1:40 - Show RPC Health Issue

Open:

```text
http://localhost:3000/dashboard/rpc
```

Point out:

- Primary, fallback, and public shared RPC health states.
- Latency and slot lag.
- Recent blockhash availability.
- Why a degraded endpoint can create stale confirmation or blockhash problems.

Optional CLI version:

```bash
npm exec txdoctor -- rpc-health
```

Use `npm.cmd exec txdoctor -- rpc-health` on Windows PowerShell.

For an optional live read-only devnet check, set `USE_MOCK_DATA=false` and run `txdoctor rpc-health`. Do not use private keys or frontend-exposed RPC secrets.

## 1:40-2:05 - Show Fallback and Retry

Return to:

```text
http://localhost:3000/demo
```

Select `Slow RPC simulation` or `Fallback RPC simulation`.

Click `Send demo transaction`.

Point out:

- Primary RPC timeout or unavailability is classified.
- Retry is bounded.
- Fallback RPC is selected.
- The flow recovers when the issue is transient.

Important note:

"TX Doctor does not blindly retry every error. It retries transient RPC issues, but tells developers to rebuild for blockhash, priority fee, compute, or program failures."

## 2:05-2:35 - Show Dashboard

Open:

```text
http://localhost:3000/dashboard
```

Point out:

- Transactions observed.
- Success rate.
- Median and p95 landing time.
- Failed attempts.
- RPC availability.
- Recent transaction attempts.
- Error breakdown.
- Latest demo event from browser local storage.

Example narration:

"The dashboard gives teams a single reliability view: what failed, where it failed, which RPC was involved, and what fix is recommended."

## 2:35-3:00 - Ecosystem Impact

Close with:

"For Solana builders, better transaction reliability means fewer support tickets, clearer user messaging, and safer retry behavior. For the ecosystem, it helps dApps avoid blaming wallets or the network blindly. The MVP already includes a shared classifier, CLI, SDK, dashboard, RPC health checker, and demo app, all mock-safe and devnet-first for hackathon review."

## Backup CLI Demo

If the browser is unavailable:

```bash
npm exec txdoctor -- demo-report
npm exec txdoctor -- explain BLOCKHASH_EXPIRED
npm exec txdoctor -- diagnose 5MockTxSignature1111111111111111111111111111111111111111111
```

PowerShell:

```powershell
npm.cmd exec txdoctor -- demo-report
npm.cmd exec txdoctor -- explain BLOCKHASH_EXPIRED
npm.cmd exec txdoctor -- diagnose 5MockTxSignature1111111111111111111111111111111111111111111
```
