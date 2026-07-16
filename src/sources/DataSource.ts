import type { SensorReading } from "../types.js";

/**
 * Anything that can stream sensor readings. Real serial hardware and the
 * simulator both implement this so the CLI never has to know which one it got.
 */
export interface DataSource extends AsyncIterable<SensorReading> {
  readonly name: string;
  close(): Promise<void>;
}
