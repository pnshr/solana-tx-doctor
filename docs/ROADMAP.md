# Roadmap

Solana TX Doctor is being built in small phases. The priority is a working MVP that judges and developers can run locally.

## Completed

## Phase 1 - Project Scaffold and Mock Dashboard

- npm workspace scaffold.
- Next.js dashboard shell.
- TailwindCSS styling.
- Mock transaction and RPC health data.
- Safe `.env.example` defaults.

## Phase 2 - Shared Error Classifier

- Shared TypeScript classifier package.
- Normalized Solana/RPC/wallet error codes.
- Developer explanations.
- User-safe explanations.
- Recommended fixes.
- Classifier tests.

## Phase 3 - RPC Health Checker

- Basic RPC health concepts in dashboard mock data.
- SDK and CLI health checks for latency, slot, block height, and latest blockhash availability.
- Mock health mode for deterministic demos.

## Phase 4 - CLI Tool

- `txdoctor` executable.
- Commands:
  - `rpc-health`
  - `explain <error-code>`
  - `diagnose <signature>`
  - `demo-report`
- Mock mode by default.
- Basic live devnet signature lookup.

## Phase 5 - SDK Wrapper

- `createTxDoctorClient`.
- RPC health checks.
- Signature diagnosis.
- Error classification helpers.
- Send/confirm helper for already signed transactions.
- Retry/backoff and fallback RPC support for transient RPC errors.
- SDK tests and example usage.

## Phase 6 - Demo dApp

- Mock-first `/demo` route.
- Six transaction scenarios:
  - Normal transaction flow.
  - Forced failed transaction.
  - Slow RPC simulation.
  - Fallback RPC simulation.
  - Blockhash expired simulation.
  - Priority fee too low simulation.
- Latest demo event stored in browser local storage and surfaced on dashboard.

## Phase 7 - Documentation and Hackathon Materials

- README onboarding.
- SDK integration guide.
- 3-minute demo script.
- Hackathon pitch.
- Architecture overview.
- Roadmap.

## Phase 8 - Final MVP Audit and Stabilization

- Revalidated install, tests, typecheck, build, dev server, dashboard routes, demo route, API routes, CLI commands, SDK example, mock mode, and live read-only devnet checks.
- Confirmed devnet and `USE_MOCK_DATA=true` remain the default path.
- Confirmed no private keys, seed phrases, access tokens, secret RPC URLs, or `NEXT_PUBLIC_*` RPC exposure in source files.
- Documented known limitations and upstream dependency audit advisories.
- Tightened generated log/history ignores.

## Next Small Tasks

- Capture screenshots for the README and submission form.
- Confirm demo script timing with a dry run.

## Post-Hackathon Improvements

- Add live RPC health to the dashboard behind safe server-side configuration.
- Add wallet adapter integration to the demo dApp.
- Add real transaction timeline capture for dApps that opt in.
- Expand classifier fixtures from real public error examples.
- Add exportable support reports for failed transactions.
- Add richer priority fee and compute budget recommendations.
- Add optional local or lightweight database persistence.

## Explicitly Out of Scope for MVP

- Authentication.
- Payments.
- Paid APIs or paid infrastructure.
- Production multi-tenant hosting architecture.
- Private key handling.
- AI-generated diagnosis features.
- Mainnet-only behavior.
