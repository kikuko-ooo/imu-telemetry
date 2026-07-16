import type { Filter } from "./Filter.js";

export interface KalmanFilterOptions {
  /** How much we expect the true value to drift between samples. */
  readonly processNoise?: number;
  /** How noisy we believe the raw sensor reading is. */
  readonly measurementNoise?: number;
  readonly initialEstimateError?: number;
}

/** 1D Kalman filter over a constant-value model; good for a slowly-drifting scalar like one accel axis. */
export class KalmanFilter implements Filter<number> {
  readonly name = "kalman";
  private estimate: number | null = null;
  private errorCovariance: number;
  private readonly processNoise: number;
  private readonly measurementNoise: number;

  constructor(options: KalmanFilterOptions = {}) {
    this.processNoise = options.processNoise ?? 1e-3;
    this.measurementNoise = options.measurementNoise ?? 0.5;
    this.errorCovariance = options.initialEstimateError ?? 1;
  }

  next(measurement: number): number {
    if (this.estimate === null) {
      this.estimate = measurement;
      return this.estimate;
    }

    const predictedEstimate = this.estimate;
    const predictedError = this.errorCovariance + this.processNoise;

    const kalmanGain = predictedError / (predictedError + this.measurementNoise);
    this.estimate = predictedEstimate + kalmanGain * (measurement - predictedEstimate);
    this.errorCovariance = (1 - kalmanGain) * predictedError;

    return this.estimate;
  }

  reset(): void {
    this.estimate = null;
    this.errorCovariance = 1;
  }
}
