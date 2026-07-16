/** One accelerometer sample from the M5Atom IMU6886, in milli-g. */
export interface SensorReading {
  readonly timestamp: number;
  readonly accX: number;
  readonly accY: number;
  readonly accZ: number;
}

export type Axis = "accX" | "accY" | "accZ";

export const AXES: readonly Axis[] = ["accX", "accY", "accZ"];
