const SPARK_CHARS = "▁▂▃▄▅▆▇█";

/** Renders a series of numbers as a single-line sparkline, scaled to its own min/max. */
export function renderSparkline(values: readonly number[]): string {
  if (values.length === 0) {
    return "";
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  return values
    .map((v) => {
      const ratio = (v - min) / span;
      const index = Math.min(SPARK_CHARS.length - 1, Math.floor(ratio * SPARK_CHARS.length));
      return SPARK_CHARS[index];
    })
    .join("");
}

/** Renders a value as a horizontal bar within [min, max], for an at-a-glance instantaneous reading. */
export function renderBar(value: number, min: number, max: number, width = 40): string {
  const clamped = Math.min(max, Math.max(min, value));
  const ratio = (clamped - min) / (max - min || 1);
  const filled = Math.round(ratio * width);
  const bar = "#".repeat(filled) + "-".repeat(width - filled);
  return `[${bar}] ${value.toFixed(1).padStart(8)}`;
}
