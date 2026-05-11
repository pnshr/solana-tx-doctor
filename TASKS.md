# TASKS.md

Project task plan for Solana TX Doctor.

## Phase 1: Project Scaffold + Mock Dashboard

Goal: create a small working MVP foundation with a mock dashboard that can run locally.

Tasks:

- Scaffold the TypeScript project structure.
- Set up package scripts for install, build, lint, and dev where applicable.
- Create `.env.example`.
- Keep `USE_MOCK_DATA=true` as the default safe development path.
- Build a basic Next.js dashboard shell.
- Display mock transaction diagnosis data.
- Document working local commands in `PROJECT_STATUS.md`.

Exit criteria:

- A developer can install dependencies and run the dashboard locally.
- The dashboard works with mock data.
- No private keys or RPC secrets are required.

## Phase 2: Shared Error Classifier

Goal: create a reusable classification module for transaction and RPC failure patterns.

Tasks:

- Define shared TypeScript types for diagnosis inputs and outputs.
- Implement classifier categories for common Solana transaction issues.
- Include blockhash expiration, compute budget, priority fee, RPC, simulation, and confirmation categories.
- Add deterministic tests or fixture-based checks.
- Reuse classifier output in the dashboard mock flow.

Exit criteria:

- The classifier can be imported by dashboard, CLI, SDK, and demo code.
- Mock examples show useful plain-language explanations.

## Phase 3: RPC Health Checker

Goal: diagnose RPC endpoint reliability and basic devnet health.

Tasks:

- Implement a simple RPC health checker using `@solana/web3.js`.
- Check latency, slot freshness, block height, recent blockhash availability, and basic request success/failure.
- Keep mock health data available under `USE_MOCK_DATA=true`.
- Surface health checker output in the dashboard.

Exit criteria:

- Devnet RPC health can be checked locally.
- Mock mode still works without live network access.

## Phase 4: CLI Tool

Goal: provide a command-line workflow for transaction diagnosis and RPC checks.

Tasks:

- Create a TypeScript CLI entry point.
- Add commands for diagnosing a transaction signature and checking RPC health.
- Support devnet by default.
- Support mock mode for demos.
- Print concise, readable diagnosis output.

Exit criteria:

- The CLI can run locally.
- The CLI reuses shared classifier and RPC health modules.

## Phase 5: SDK Wrapper

Goal: expose a small TypeScript SDK for developers to embed Solana TX Doctor behavior.

Tasks:

- Create SDK exports for diagnosis, classification, and RPC health.
- Keep APIs minimal and well typed.
- Provide mock/devnet examples.
- Ensure dashboard and CLI can use the SDK or shared modules consistently.

Exit criteria:

- The SDK can be imported from TypeScript.
- Example usage is documented.

## Phase 6: Demo dApp

Goal: create a small Next.js demo dApp that shows how developers would use Solana TX Doctor.

Tasks:

- Build a simple demo UI.
- Use devnet by default.
- Avoid private key handling in frontend code.
- Demonstrate failed/dropped/diagnosed transaction scenarios with mock data if needed.
- Link diagnosis results back to the shared classifier.

Exit criteria:

- The demo dApp can run locally.
- The demo is safe for hackathon presentation.

## Phase 7: Documentation and Pitch Materials

Goal: prepare the project for hackathon review and developer adoption.

Tasks:

- Write setup instructions.
- Document dashboard, CLI, SDK, and demo usage.
- Explain mock mode and devnet mode.
- Add troubleshooting notes.
- Prepare hackathon submission copy.
- Add a concise pitch, feature list, architecture overview, and demo script.

Exit criteria:

- A reviewer can understand and run the project from the docs.
- The hackathon story is clear.

## Phase 8: Final Audit and Bugfix

Goal: stabilize the MVP before submission.

Tasks:

- Verify install, build, lint, test, and dev commands.
- Check mock mode end to end.
- Check devnet mode where possible.
- Review for hardcoded secrets or unsafe frontend environment usage.
- Fix broken flows before adding polish.
- Update `PROJECT_STATUS.md` with final status and known limitations.

Exit criteria:

- The MVP is runnable and demo-ready.
- Known issues are documented.
- No secret material is committed.

