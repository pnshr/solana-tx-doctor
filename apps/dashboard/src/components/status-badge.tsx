import clsx from "clsx";

type StatusBadgeProps = {
  status: "healthy" | "degraded" | "critical" | "success" | "warning" | "failed" | "info";
};

const statusLabel: Record<StatusBadgeProps["status"], string> = {
  healthy: "Healthy",
  degraded: "Degraded",
  critical: "Critical",
  success: "Success",
  warning: "Warning",
  failed: "Failed",
  info: "Info"
};

const statusStyles: Record<StatusBadgeProps["status"], { badge: string; dot: string }> = {
  healthy: {
    badge: "border-solana-green/30 bg-solana-green/10 text-emerald-900",
    dot: "bg-solana-green"
  },
  degraded: {
    badge: "border-solana-orange/30 bg-solana-orange/10 text-amber-900",
    dot: "bg-solana-orange"
  },
  critical: {
    badge: "border-red-200 bg-red-50 text-red-800",
    dot: "bg-red-500"
  },
  success: {
    badge: "border-solana-green/30 bg-solana-green/10 text-emerald-900",
    dot: "bg-solana-green"
  },
  warning: {
    badge: "border-solana-orange/30 bg-solana-orange/10 text-amber-900",
    dot: "bg-solana-orange"
  },
  failed: {
    badge: "border-red-200 bg-red-50 text-red-800",
    dot: "bg-red-500"
  },
  info: {
    badge: "border-solana-cyan/30 bg-solana-cyan/10 text-cyan-900",
    dot: "bg-solana-cyan"
  }
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const styles = statusStyles[status];

  return (
    <span
      className={clsx(
        "inline-flex min-h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold",
        styles.badge
      )}
    >
      <span className={clsx("h-1.5 w-1.5 rounded-full", styles.dot)} aria-hidden="true" />
      {statusLabel[status]}
    </span>
  );
}
