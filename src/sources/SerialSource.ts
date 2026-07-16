import { SerialPort } from "serialport";
import { ReadlineParser } from "@serialport/parser-readline";
import type { DataSource } from "./DataSource.js";
import type { SensorReading } from "../types.js";

export interface SerialSourceOptions {
  readonly path: string;
  readonly baudRate?: number;
}

// Matches the .ino's `Serial.printf("%.2f,%.2f,%.2f mg\r\n", ...)` output.
const LINE_PATTERN = /^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)\s*mg$/;

/** A queue that lets a callback-based producer feed an async-iterator consumer. */
class AsyncQueue<T> {
  private readonly buffered: T[] = [];
  private readonly waiting: Array<(value: IteratorResult<T>) => void> = [];
  private done = false;

  push(value: T): void {
    const resolve = this.waiting.shift();
    if (resolve) {
      resolve({ value, done: false });
    } else {
      this.buffered.push(value);
    }
  }

  finish(): void {
    this.done = true;
    for (const resolve of this.waiting.splice(0)) {
      resolve({ value: undefined, done: true });
    }
  }

  next(): Promise<IteratorResult<T>> {
    const value = this.buffered.shift();
    if (value !== undefined) {
      return Promise.resolve({ value, done: false });
    }
    if (this.done) {
      return Promise.resolve({ value: undefined, done: true });
    }
    return new Promise((resolve) => this.waiting.push(resolve));
  }
}

/** Reads real accelerometer data from an M5Atom running the IMU6886 sketch. */
export class SerialSource implements DataSource {
  readonly name: string;
  private readonly port: SerialPort;
  private readonly parser: ReadlineParser;
  private readonly queue = new AsyncQueue<SensorReading>();

  constructor(options: SerialSourceOptions) {
    this.name = `serial:${options.path}`;
    this.port = new SerialPort({
      path: options.path,
      baudRate: options.baudRate ?? 115200,
    });
    this.parser = this.port.pipe(new ReadlineParser({ delimiter: "\r\n" }));
    this.parser.on("data", (line: string) => {
      const reading = parseLine(line);
      if (reading) {
        this.queue.push(reading);
      }
    });
    this.port.on("error", () => this.queue.finish());
    this.port.on("close", () => this.queue.finish());
  }

  async close(): Promise<void> {
    this.queue.finish();
    if (this.port.isOpen) {
      await new Promise<void>((resolve) => this.port.close(() => resolve()));
    }
  }

  [Symbol.asyncIterator](): AsyncIterator<SensorReading> {
    return {
      next: () => this.queue.next(),
    };
  }
}

function parseLine(line: string): SensorReading | null {
  const match = LINE_PATTERN.exec(line.trim());
  if (!match) {
    return null;
  }
  const [, x, y, z] = match as unknown as [string, string, string, string];
  return {
    timestamp: Date.now(),
    accX: Number.parseFloat(x),
    accY: Number.parseFloat(y),
    accZ: Number.parseFloat(z),
  };
}
