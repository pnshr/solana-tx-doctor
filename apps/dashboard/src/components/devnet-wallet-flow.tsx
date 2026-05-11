"use client";

import { useMemo, useState } from "react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL, SystemProgram, Transaction } from "@solana/web3.js";
import { Activity, CheckCircle2, ExternalLink, ShieldCheck, WalletCards } from "lucide-react";

type FlowState = "idle" | "checking" | "sending" | "confirmed" | "failed";

type DevnetWalletFlowProps = {
  isMockMode: boolean;
};

export function DevnetWalletFlow({ isMockMode }: DevnetWalletFlowProps) {
  const { connection } = useConnection();
  const { connected, publicKey, sendTransaction, wallet } = useWallet();
  const [flowState, setFlowState] = useState<FlowState>("idle");
  const [balanceSol, setBalanceSol] = useState<number | null>(null);
  const [signature, setSignature] = useState<string | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const explorerUrl = useMemo(
    () => (signature ? `https://explorer.solana.com/tx/${signature}?cluster=devnet` : null),
    [signature]
  );

  async function handleRunDevnetFlow() {
    if (!publicKey) {
      setErrorMessage("Connect a devnet wallet before running the live flow.");
      setFlowState("failed");
      return;
    }

    setFlowState("checking");
    setErrorMessage(null);
    setSignature(null);
    setLatencyMs(null);

    const startedAt = performance.now();

    try {
      const [balanceLamports, latestBlockhash] = await Promise.all([
        connection.getBalance(publicKey, "confirmed"),
        connection.getLatestBlockhash("confirmed")
      ]);
      setBalanceSol(balanceLamports / LAMPORTS_PER_SOL);

      if (balanceLamports === 0) {
        throw new Error("The connected devnet wallet needs a small SOL balance for the network fee.");
      }

      setFlowState("sending");

      const transaction = new Transaction({
        feePayer: publicKey,
        blockhash: latestBlockhash.blockhash,
        lastValidBlockHeight: latestBlockhash.lastValidBlockHeight
      }).add(
        SystemProgram.transfer({
          fromPubkey: publicKey,
          toPubkey: publicKey,
          lamports: 0
        })
      );

      const nextSignature = await sendTransaction(transaction, connection, {
        maxRetries: 3,
        preflightCommitment: "confirmed",
        skipPreflight: false
      });

      const confirmation = await connection.confirmTransaction(
        {
          signature: nextSignature,
          blockhash: latestBlockhash.blockhash,
          lastValidBlockHeight: latestBlockhash.lastValidBlockHeight
        },
        "confirmed"
      );

      if (confirmation.value.err) {
        throw new Error(`Devnet confirmation returned an error: ${JSON.stringify(confirmation.value.err)}`);
      }

      setSignature(nextSignature);
      setLatencyMs(Math.round(performance.now() - startedAt));
      setFlowState("confirmed");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Devnet wallet flow failed.");
      setLatencyMs(Math.round(performance.now() - startedAt));
      setFlowState("failed");
    }
  }

  const isBusy = flowState === "checking" || flowState === "sending";

  return (
    <section className="glass-panel rounded-lg border border-white/80 p-5 shadow-panel sm:p-6">
      <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <div>
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#2f6f95]">
                Live devnet
              </p>
              <h2 className="mt-2 text-base font-semibold text-slate-950">Wallet adapter flow</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Optional wallet-backed path for a 0-lamport self-transfer on Solana devnet. The
                mock scenarios remain available without a wallet.
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-emerald-200 bg-emerald-50 text-emerald-700">
              <ShieldCheck size={20} aria-hidden="true" />
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <WalletMultiButton />
            <button
              type="button"
              onClick={handleRunDevnetFlow}
              disabled={!connected || isBusy}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-[#101827] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1b263b] disabled:cursor-not-allowed disabled:bg-slate-400"
            >
              <Activity size={17} aria-hidden="true" />
              {isBusy ? "Running devnet flow" : "Send devnet self-transfer"}
            </button>
          </div>

          <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-600">
            {isMockMode
              ? "USE_MOCK_DATA=true: the demo scenario runner stays deterministic. This block is isolated and only runs when you connect a wallet."
              : "Live/devnet mode: this block uses the connected wallet and the public Solana devnet endpoint."}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <WalletFlowMetric
            icon={WalletCards}
            label="Wallet"
            value={publicKey ? trimAddress(publicKey.toBase58()) : "Not connected"}
          />
          <WalletFlowMetric label="Adapter" value={wallet?.adapter.name ?? "None selected"} />
          <WalletFlowMetric
            icon={CheckCircle2}
            label="Status"
            value={flowStatusLabel[flowState]}
          />
          <WalletFlowMetric
            label="Balance"
            value={balanceSol === null ? "Not checked" : `${balanceSol.toFixed(4)} devnet SOL`}
          />
          <WalletFlowMetric
            label="Latency"
            value={latencyMs === null ? "Not measured" : `${latencyMs} ms`}
          />
          <WalletFlowMetric label="Network" value="devnet" />

          <div className="rounded-md border border-slate-200 bg-slate-50 p-3 sm:col-span-2">
            <p className="text-xs font-semibold uppercase text-slate-500">Signature</p>
            {explorerUrl ? (
              <a
                href={explorerUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex max-w-full items-center gap-2 rounded bg-white px-2 py-1 text-xs font-semibold text-cyan-800 transition hover:text-cyan-950"
              >
                <span className="truncate">{signature}</span>
                <ExternalLink size={13} aria-hidden="true" />
              </a>
            ) : (
              <code className="mt-2 block rounded bg-white px-2 py-1 text-xs font-semibold text-slate-800">
                pending
              </code>
            )}
          </div>

          {errorMessage ? (
            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm leading-6 text-red-700 sm:col-span-2">
              {errorMessage}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function WalletFlowMetric({
  icon: Icon,
  label,
  value
}: {
  icon?: typeof CheckCircle2;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
      <div className="flex items-center gap-2 text-slate-500">
        {Icon ? <Icon size={15} aria-hidden="true" /> : null}
        <p className="text-xs font-semibold uppercase">{label}</p>
      </div>
      <p className="mt-2 break-words text-sm font-semibold text-slate-950">{value}</p>
    </div>
  );
}

const flowStatusLabel: Record<FlowState, string> = {
  idle: "Ready",
  checking: "Checking wallet",
  sending: "Awaiting confirmation",
  confirmed: "Confirmed",
  failed: "Needs attention"
};

function trimAddress(value: string): string {
  return `${value.slice(0, 4)}...${value.slice(-4)}`;
}
