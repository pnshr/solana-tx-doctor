# AGENTS.md

Permanent rules for Codex and future AI coding agents working on Solana TX Doctor.

## Project Identity

Solana TX Doctor is a hackathon-ready Solana developer tool for diagnosing failed, dropped, expired, delayed, or poorly landing transactions.

The product should help developers understand issues related to:

- Failed or dropped Solana transactions
- RPC instability
- Blockhash expiration
- Priority fee problems
- Compute budget problems
- Transaction landing and confirmation problems

The final product should include:

- TypeScript SDK
- CLI tool
- Dashboard
- Demo dApp
- Shared error classification module
- RPC health checker
- Documentation for hackathon submission

## Core Rules

- Prefer a small working MVP over a large broken architecture.
- Use TypeScript.
- Use Next.js for dashboard and demo UI work.
- Use `@solana/web3.js` for Solana interactions.
- Use devnet by default.
- Keep `USE_MOCK_DATA=true` mode working at all times.
- Never hardcode private keys.
- Never expose RPC secrets in frontend code.
- Use `.env` and `.env.example` for environment configuration.
- Do not add paid external services.
- Do not add unnecessary microservices.
- Do not add authentication unless explicitly requested.
- Do not add payments.
- Do not add AI features unless explicitly requested.

## MVP Data Rules

- If database setup becomes a blocker, use SQLite, simple local storage, JSON fixtures, or mock data.
- Prefer deterministic mock data for dashboard/demo flows.
- Mock mode must allow the project to run without a wallet, private RPC endpoint, or live Solana network dependency.
- Real Solana interactions should be isolated behind clear interfaces so mock and devnet modes can both work.

## Engineering Workflow

- After every meaningful change, verify install, build, and dev commands where applicable.
- If something is broken, fix it before adding new features.
- Keep changes small and easy to review.
- Do not implement unrelated architecture while finishing an MVP task.
- Prefer shared modules for reusable classification, RPC health, and transaction diagnosis logic.
- Keep dashboard, CLI, SDK, and demo dApp behavior consistent by reusing the shared classifier.

## Security Rules

- Never commit real private keys, wallet seed phrases, access tokens, or RPC secrets.
- Never place secret values in client-side Next.js environment variables.
- Public frontend environment variables must be safe to expose.
- Provide `.env.example` with placeholder values only.
- Prefer devnet and mock data unless the user explicitly asks for another network.

## Product Direction

The first usable version should make it easy to:

- Paste or inspect a transaction signature.
- See a plain-language diagnosis.
- Classify likely failure causes.
- Check RPC endpoint health.
- Understand whether blockhash, compute budget, priority fee, simulation, or confirmation issues are likely involved.
- Demo the tool clearly during a hackathon presentation.

## Out of Scope Unless Explicitly Requested

- Authentication
- Payments
- Paid APIs or paid infrastructure
- Production multi-tenant hosting architecture
- Unnecessary backend microservices
- AI-generated diagnosis features
- Mainnet-only behavior

