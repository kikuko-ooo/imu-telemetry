import type { Filter } from "./Filter.js";
import type { Axis, SensorReading } from "../types.js";
import { AXES } from "../types.js";

type AxisFilters = Record<Axis, Filter<number>>;

/**
 * Applies one Filter<number> per axis of a SensorReading. Each axis gets its
 * own filter instance (built from the factory) since axes shouldn't share state.
 */
export class ReadingFilter {
  readonly name: string;
  private readonly filters: AxisFilters;

  constructor(makeFilter: () => Filter<number>) {
    this.filters = {
      accX: makeFilter(),
      accY: makeFilter(),
      accZ: makeFilter(),
    };
    this.name = this.filters.accX.name;
  }

  next(reading: SensorReading): SensorReading {
    return {
      timestamp: reading.timestamp,
      accX: this.filters.accX.next(reading.accX),
      accY: this.filters.accY.next(reading.accY),
      accZ: this.filters.accZ.next(reading.accZ),
    };
  }

  reset(): void {
    for (const axis of AXES) {
      this.filters[axis].reset();
    }
  }
}
