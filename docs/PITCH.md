# Pitch

## Problem

Solana transaction failures are often hard to diagnose. A transaction can be dropped, delayed, expired, underpriced, blocked by compute limits, rejected by a program, or hidden behind an unreliable RPC endpoint. Developers need to inspect raw RPC errors, wallet messages, simulation logs, blockhash timing, and confirmation state just to understand what happened.

That complexity creates bad user experiences: vague errors, unsafe retries, long spinners, duplicate support tickets, and lost trust.

## Solution

Solana TX Doctor is a developer tool that classifies Solana transaction reliability problems and recommends the next action.

The MVP includes:

- A shared TypeScript error classifier.
- RPC health checking for latency, slot freshness, block height, and blockhash availability.
- A CLI for local diagnosis and demo reports.
- A TypeScript SDK for dApp integration.
- A dashboard for transaction reliability and error breakdowns.
- A mock-first demo dApp for hackathon presentation.

It translates low-level failures into:

- Classification code.
- Developer explanation.
- User-safe explanation.
- Recommended fix.
- RPC and retry context.

## Why Solana

Solana's performance makes it ideal for consumer, DePIN, payments, gaming, and trading applications, but those same high-throughput expectations make failed or delayed transactions especially painful. Users expect fast finality. Developers need better tools when the issue is not obvious.

Solana TX Doctor focuses on Solana-specific reliability patterns:

- Recent blockhash expiration.
- Confirmation polling uncertainty.
- Compute budget issues.
- Priority fee competitiveness.
- RPC slot lag and stale blockhash responses.
- Program and simulation failures.

## Why Now

Solana usage keeps expanding into applications where users will not tolerate unclear transaction states. As more teams build production-grade dApps, reliability tooling becomes part of the developer stack, not an afterthought.

The timing is also right for hackathon teams: builders need small, easy-to-integrate tools that improve transaction UX without requiring paid infrastructure or heavy backend systems.

## Target Users

- Solana dApp developers.
- Hackathon teams preparing demos.
- Wallet and app support engineers.
- Protocol teams debugging transaction landing.
- Developer relations teams helping builders understand common failure modes.

## Ecosystem Impact

Solana TX Doctor helps the ecosystem by:

- Reducing vague transaction failure messages.
- Encouraging safe retry and fallback strategies.
- Making RPC instability visible.
- Helping developers distinguish app bugs from network/provider issues.
- Giving users clearer explanations when funds were not moved.
- Creating reusable language around common Solana reliability problems.

## Product-Market Fit

The first wedge is developer tooling for teams already shipping Solana transactions. The pain is frequent, specific, and easy to feel: failed transactions are visible in every dApp support channel.

The MVP is intentionally small:

- No authentication.
- No paid services.
- No private key handling.
- No database requirement.
- Mock mode works out of the box.

That makes it easy for teams to try during development, demos, and support debugging.

## User Growth Potential

Growth can come from:

- SDK adoption in Solana dApps.
- CLI usage by developers debugging signatures.
- Dashboard screenshots in support and developer relations workflows.
- Templates for common dApp stacks.
- Integrations with wallet adapter flows, RPC providers, and monitoring dashboards after the MVP.

The long-term opportunity is to become a standard reliability layer for Solana transaction UX.

## Roadmap

Near-term:

- Improve live RPC health checks in dashboard.
- Add wallet adapter demo integration.
- Expand classifier coverage with more real-world logs.
- Add transaction timeline export for support/debugging.

Later:

- Optional backend storage for teams that want historical reliability data.
- More advanced priority fee and compute budget recommendations.
- Multi-RPC comparison views.
- Framework examples for common Solana app stacks.

## What Was Built During Hackathon

Built MVP components:

- npm workspace scaffold.
- Next.js dashboard.
- Demo dApp route.
- Shared TypeScript classifier package.
- CLI package with `txdoctor` executable.
- SDK package with diagnosis, RPC health, send/confirm, retry, and fallback helpers.
- Deterministic mock data and demo scenarios.
- Tests for classifier and SDK behavior.
- Documentation, integration guide, demo script, pitch, roadmap, and architecture overview.

Current limitations are clearly documented: mock-first dashboard/demo, basic CLI live lookup, SDK requires signed transactions, no wallet adapter integration yet, and no backend persistence.
