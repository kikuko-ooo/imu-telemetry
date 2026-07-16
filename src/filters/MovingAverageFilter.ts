import type { Filter } from "./Filter.js";

export class MovingAverageFilter implements Filter<number> {
  readonly name: string;
  private window: number[] = [];

  constructor(private readonly windowSize: number = 5) {
    if (!Number.isInteger(windowSize) || windowSize < 1) {
      throw new RangeError("windowSize must be a positive integer");
    }
    this.name = `moving-average(${windowSize})`;
  }

  next(value: number): number {
    this.window.push(value);
    if (this.window.length > this.windowSize) {
      this.window.shift();
    }
    const sum = this.window.reduce((total, v) => total + v, 0);
    return sum / this.window.length;
  }

  reset(): void {
    this.window = [];
  }
}
