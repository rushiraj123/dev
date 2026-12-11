/**
 * Abstraction over "now". Business rules such as "an event that has started
 * cannot be booked" depend on the current time; injecting a clock keeps those
 * rules deterministic under test.
 */
export interface Clock {
  now(): Date;
}

export const systemClock: Clock = {
  now: () => new Date(),
};
