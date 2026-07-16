import type { DataSource } from "./DataSource.js";
import type { SensorReading } from "../types.js";

export interface SimulatedSourceOptions {
  readonly intervalMs?: number;
  readonly noiseAmplitude?: number;
}

/**
 * Stands in for the real M5Atom over serial: emits a noisy sine wave in the
 * same milli-g range the .ino sketch prints, so the rest of the pipeline
 * (filters, visualization) can be built and tested without hardware attached.
 */
export class SimulatedSource implements DataSource {
  readonly name = "simulated";
  private stopped = false;
  private readonly intervalMs: number;
  private readonly noiseAmplitude: number;

  constructor(options: SimulatedSourceOptions = {}) {
    this.intervalMs = options.intervalMs ?? 150;
    this.noiseAmplitude = options.noiseAmplitude ?? 40;
  }

  async close(): Promise<void> {
    this.stopped = true;
  }

  async *[Symbol.asyncIterator](): AsyncIterator<SensorReading> {
    const start = Date.now();
    while (!this.stopped) {
      const t = (Date.now() - start) / 1000;
      const noise = () => (Math.random() * 2 - 1) * this.noiseAmplitude;
      const reading: SensorReading = {
        timestamp: Date.now(),
        accX: 300 * Math.sin(t * 0.8) + noise(),
        accY: 300 * Math.cos(t * 0.5) + noise(),
        accZ: 1000 + 100 * Math.sin(t * 0.3) + noise(),
      };
      yield reading;
      await sleep(this.intervalMs);
    }
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
