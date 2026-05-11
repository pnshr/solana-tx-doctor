import { StatusBadge } from "@/components/status-badge";
import type { ErrorBreakdownItem } from "@/data/mock-data";

type ErrorBreakdownProps = {
  items: ErrorBreakdownItem[];
  description?: string;
};

const severityBarStyles: Record<ErrorBreakdownItem["severity"], string> = {
  info: "bg-cyan-500",
  warning: "bg-amber-500",
  critical: "bg-red-500"
};

export function ErrorBreakdown({ items, description }: ErrorBreakdownProps) {
  return (
    <section className="glass-panel rounded-lg border border-white/80 p-5 shadow-panel">
      <div className="mb-5 flex flex-col gap-1">
        <h2 className="text-base font-semibold text-slate-950">Error breakdown</h2>
        <p className="text-sm text-slate-600">{description ?? "Frequency and impact by classification."}</p>
      </div>

      {items.length === 0 ? (
        <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-6 text-sm font-medium text-slate-600">
          No classifications to display yet.
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <div key={item.code} className="rounded-md border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <code className="rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-800">
                    {item.code}
                  </code>
                  <span className="text-sm font-medium text-slate-700">{item.label}</span>
                  <StatusBadge status={item.severity} />
                </div>
                <span className="text-sm font-medium text-slate-700">{item.count} events</span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white">
                <div
                  className={`h-full rounded-full ${severityBarStyles[item.severity]}`}
                  style={{ width: `${item.percentage}%` }}
                  aria-label={`${item.code} ${item.percentage}%`}
                />
              </div>
              <p className="mt-3 text-sm leading-6 text-slate-600">{item.summary}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
