import type { Filter } from "./Filter.js";

/** Exponential moving average: smoothed = alpha * value + (1 - alpha) * smoothed. */
export class ExponentialFilter implements Filter<number> {
  readonly name: string;
  private value: number | null = null;

  constructor(private readonly alpha: number = 0.2) {
    if (alpha <= 0 || alpha > 1) {
      throw new RangeError("alpha must be in the range (0, 1]");
    }
    this.name = `exponential(alpha=${alpha})`;
  }

  next(value: number): number {
    this.value = this.value === null ? value : this.alpha * value + (1 - this.alpha) * this.value;
    return this.value;
  }

  reset(): void {
    this.value = null;
  }
}
