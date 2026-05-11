import clsx from "clsx";

type PageHeaderProps = {
  eyebrow: string;
  title: string;
  description: string;
  modeIndicator?: {
    label: string;
    tone: "mock" | "live" | "fallback";
  };
};

const indicatorStyles: Record<NonNullable<PageHeaderProps["modeIndicator"]>["tone"], { shell: string; dot: string }> = {
  mock: {
    shell: "border-solana-orange/30 bg-solana-orange/10 text-solana-orange",
    dot: "bg-solana-orange"
  },
  live: {
    shell: "border-solana-green/30 bg-solana-green/10 text-solana-green",
    dot: "bg-solana-green"
  },
  fallback: {
    shell: "border-solana-cyan/30 bg-solana-cyan/10 text-solana-cyan",
    dot: "bg-solana-cyan"
  }
};

export function PageHeader({ eyebrow, title, description, modeIndicator }: PageHeaderProps) {
  const indicator = modeIndicator ?? {
    label: "Mock mode / deterministic data",
    tone: "mock" as const
  };
  const styles = indicatorStyles[indicator.tone];

  return (
    <header className="solana-grid-dark w-full max-w-full min-w-0 overflow-hidden rounded-lg border border-white/10 shadow-panel">
      <div className="min-w-0 px-5 py-6 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-solana-cyan">{eyebrow}</p>
      <div className="mt-2 flex min-w-0 flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0">
          <h1 className="break-words text-3xl font-bold tracking-tight text-white sm:text-4xl">
            <span className="text-gradient-solana">{title}</span>
          </h1>
          <p className="mt-3 max-w-3xl break-words text-sm leading-6 text-slate-300 sm:text-base">{description}</p>
        </div>
        <div className={clsx("flex w-fit items-center gap-2 rounded-full border px-3 py-2 text-sm font-semibold", styles.shell)}>
          <span className={clsx("h-2 w-2 rounded-full pulse-success", styles.dot)} aria-hidden="true" />
          <span>{indicator.label}</span>
        </div>
      </div>
      </div>
    </header>
  );
}
