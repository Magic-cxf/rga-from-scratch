// src/core/replica.ts

export type ReplicaID = string

/**
 * A simple logical clock.
 *
 * Each replica owns a clock that only increases.
 * No wall-clock time is used.
 */
export class Clock {
  private counter = 0

  tick(): number {
    this.counter += 1
    return this.counter
  }

  peek(): number {
    return this.counter
  }
}

/**
 * A globally unique identifier used by CRDT elements.
 *
 * (replica, clock) pairs are totally ordered.
 */
export interface UniqueID {
  replica: ReplicaID
  clock: number
}

/**
 * Compare two UniqueIDs to form a total order.
 *
 * - first by clock
 * - then by replica id (tie-breaker)
 */
export function compareID(a: UniqueID, b: UniqueID): number {
  if (a.clock !== b.clock) {
    return a.clock - b.clock
  }
  return a.replica < b.replica ? -1 : a.replica > b.replica ? 1 : 0
}