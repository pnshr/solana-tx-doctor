import type { LucideIcon } from "lucide-react";
import clsx from "clsx";

type SummaryCardProps = {
  icon: LucideIcon;
  label: string;
  value: string;
  detail: string;
  tone: "blue" | "green" | "amber" | "red";
};

const toneStyles: Record<SummaryCardProps["tone"], string> = {
  blue: "border-solana-cyan/30 bg-solana-cyan/10 text-cyan-800",
  green: "border-solana-green/30 bg-solana-green/10 text-emerald-800",
  amber: "border-solana-orange/30 bg-solana-orange/10 text-amber-800",
  red: "border-red-200 bg-red-50 text-red-700"
};

export function SummaryCard({ icon: Icon, label, value, detail, tone }: SummaryCardProps) {
  return (
    <section className="glass-panel rounded-lg border border-white/80 p-5 shadow-panel transition hover:-translate-y-0.5 hover:border-solana-cyan/40">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">{label}</p>
          <p className="mt-3 text-2xl font-semibold text-slate-950">{value}</p>
        </div>
        <div className={clsx("flex h-10 w-10 items-center justify-center rounded-lg border", toneStyles[tone])}>
          <Icon size={20} aria-hidden="true" />
        </div>
      </div>
      <p className="mt-4 border-t border-slate-100 pt-3 text-sm font-medium text-slate-600">{detail}</p>
    </section>
  );
}
