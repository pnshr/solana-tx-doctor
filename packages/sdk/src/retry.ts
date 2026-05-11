export type RetryDelayOptions = {
  attempt: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  jitterRatio?: number;
  random?: () => number;
};

const DEFAULT_BASE_DELAY_MS = 250;
const DEFAULT_MAX_DELAY_MS = 4_000;
const DEFAULT_JITTER_RATIO = 0.25;

export function calculateRetryDelayMs(options: RetryDelayOptions): number {
  const baseDelayMs = positiveNumberOrDefault(options.baseDelayMs, DEFAULT_BASE_DELAY_MS);
  const maxDelayMs = positiveNumberOrDefault(options.maxDelayMs, DEFAULT_MAX_DELAY_MS);
  const jitterRatio = Math.max(0, Math.min(1, options.jitterRatio ?? DEFAULT_JITTER_RATIO));
  const random = options.random ?? Math.random;
  const exponentialDelay = Math.min(maxDelayMs, baseDelayMs * 2 ** Math.max(0, options.attempt));
  const jitterWindow = exponentialDelay * jitterRatio;
  const jitter = jitterWindow === 0 ? 0 : (random() * 2 - 1) * jitterWindow;

  return Math.max(0, Math.round(exponentialDelay + jitter));
}

export function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function positiveNumberOrDefault(value: number | undefined, defaultValue: number): number {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : defaultValue;
}
