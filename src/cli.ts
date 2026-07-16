import type { DataSource } from "./sources/DataSource.js";
import { SimulatedSource } from "./sources/SimulatedSource.js";
import { SerialSource } from "./sources/SerialSource.js";
import type { Filter } from "./filters/Filter.js";
import { MovingAverageFilter } from "./filters/MovingAverageFilter.js";
import { ExponentialFilter } from "./filters/ExponentialFilter.js";
import { KalmanFilter } from "./filters/KalmanFilter.js";
import { ReadingFilter } from "./filters/ReadingFilter.js";
import { renderSparkline, renderBar } from "./visualize.js";

type FilterKind = "none" | "moving-average" | "exponential" | "kalman";

interface CliOptions {
  readonly source: { readonly kind: "sim" } | { readonly kind: "serial"; readonly path: string };
  readonly filterKind: FilterKind;
  readonly windowSize: number;
  readonly alpha: number;
  readonly historyLength: number;
}

function parseArgs(argv: readonly string[]): CliOptions {
  let source: CliOptions["source"] = { kind: "sim" };
  let filterKind: FilterKind = "exponential";
  let windowSize = 5;
  let alpha = 0.2;
  const historyLength = 40;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    switch (arg) {
      case "--serial": {
        const path = argv[++i];
        if (!path) throw new Error("--serial requires a port path, e.g. --serial COM3");
        source = { kind: "serial", path };
        break;
      }
      case "--sim":
        source = { kind: "sim" };
        break;
      case "--filter": {
        const value = argv[++i];
        if (value !== "none" && value !== "moving-average" && value !== "exponential" && value !== "kalman") {
          throw new Error(`--filter must be one of none|moving-average|exponential|kalman, got: ${value}`);
        }
        filterKind = value;
        break;
      }
      case "--window":
        windowSize = Number.parseInt(argv[++i] ?? "", 10);
        break;
      case "--alpha":
        alpha = Number.parseFloat(argv[++i] ?? "");
        break;
      default:
        throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return { source, filterKind, windowSize, alpha, historyLength };
}

function makeFilterFactory(options: CliOptions): () => Filter<number> {
  switch (options.filterKind) {
    case "none":
      return () => passthroughFilter();
    case "moving-average":
      return () => new MovingAverageFilter(options.windowSize);
    case "exponential":
      return () => new ExponentialFilter(options.alpha);
    case "kalman":
      return () => new KalmanFilter();
  }
}

function passthroughFilter(): Filter<number> {
  return {
    name: "none",
    next: (value) => value,
    reset: () => {},
  };
}

function makeDataSource(options: CliOptions): DataSource {
  return options.source.kind === "sim"
    ? new SimulatedSource()
    : new SerialSource({ path: options.source.path });
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  const source = makeDataSource(options);
  const readingFilter = new ReadingFilter(makeFilterFactory(options));

  const rawHistory: number[] = [];
  const filteredHistory: number[] = [];

  const shutdown = async () => {
    await source.close();
    process.exit(0);
  };
  process.on("SIGINT", () => void shutdown());

  console.log(`source=${source.name} filter=${readingFilter.name}\n`);

  for await (const reading of source) {
    const filtered = readingFilter.next(reading);

    rawHistory.push(reading.accX);
    filteredHistory.push(filtered.accX);
    if (rawHistory.length > options.historyLength) rawHistory.shift();
    if (filteredHistory.length > options.historyLength) filteredHistory.shift();

    process.stdout.write("\x1b[3A\x1b[0J");
    console.log(`accX raw      ${renderSparkline(rawHistory)}`);
    console.log(`accX filtered ${renderSparkline(filteredHistory)}`);
    console.log(renderBar(filtered.accZ, -2000, 2000));
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
