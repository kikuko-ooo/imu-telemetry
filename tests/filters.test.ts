import { describe, expect, it } from "vitest";
import { MovingAverageFilter } from "../src/filters/MovingAverageFilter.js";
import { ExponentialFilter } from "../src/filters/ExponentialFilter.js";
import { KalmanFilter } from "../src/filters/KalmanFilter.js";
import { ReadingFilter } from "../src/filters/ReadingFilter.js";

describe("MovingAverageFilter", () => {
  it("averages over the configured window, dropping older samples", () => {
    const filter = new MovingAverageFilter(3);
    expect(filter.next(10)).toBe(10);
    expect(filter.next(20)).toBe(15);
    expect(filter.next(30)).toBe(20);
    expect(filter.next(60)).toBeCloseTo((20 + 30 + 60) / 3);
  });

  it("resets its window", () => {
    const filter = new MovingAverageFilter(3);
    filter.next(100);
    filter.reset();
    expect(filter.next(10)).toBe(10);
  });

  it("rejects a non-positive window size", () => {
    expect(() => new MovingAverageFilter(0)).toThrow(RangeError);
  });
});

describe("ExponentialFilter", () => {
  it("seeds on the first sample and pulls toward new samples afterward", () => {
    const filter = new ExponentialFilter(0.5);
    expect(filter.next(100)).toBe(100);
    expect(filter.next(0)).toBeCloseTo(50);
    expect(filter.next(0)).toBeCloseTo(25);
  });

  it("rejects alpha outside (0, 1]", () => {
    expect(() => new ExponentialFilter(0)).toThrow(RangeError);
    expect(() => new ExponentialFilter(1.5)).toThrow(RangeError);
  });
});

describe("KalmanFilter", () => {
  it("converges toward a steady measurement", () => {
    const filter = new KalmanFilter({ processNoise: 1e-3, measurementNoise: 0.5 });
    let estimate = 0;
    for (let i = 0; i < 50; i++) {
      estimate = filter.next(100);
    }
    expect(estimate).toBeCloseTo(100, 0);
  });

  it("smooths a single noisy outlier more than it reacts to it", () => {
    const filter = new KalmanFilter();
    for (let i = 0; i < 20; i++) filter.next(10);
    const afterOutlier = filter.next(1000);
    expect(afterOutlier).toBeLessThan(1000);
    expect(afterOutlier).toBeGreaterThan(10);
  });
});

describe("ReadingFilter", () => {
  it("applies an independent filter instance per axis", () => {
    const filter = new ReadingFilter(() => new MovingAverageFilter(2));
    const first = filter.next({ timestamp: 1, accX: 10, accY: 100, accZ: 1000 });
    const second = filter.next({ timestamp: 2, accX: 20, accY: 200, accZ: 2000 });

    expect(first).toEqual({ timestamp: 1, accX: 10, accY: 100, accZ: 1000 });
    expect(second).toEqual({ timestamp: 2, accX: 15, accY: 150, accZ: 1500 });
  });
});
