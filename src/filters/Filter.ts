/** A stateful, single-value smoothing filter. Each instance owns its own history. */
export interface Filter<T = number> {
  readonly name: string;
  next(value: T): T;
  reset(): void;
}
