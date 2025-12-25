// src/core/crdt.ts

/**
 * A Conflict-free Replicated Data Type (CRDT)
 *
 * The core idea:
 * - local replicas can be updated independently
 * - replicas can be merged in any order
 * - all replicas eventually converge to the same state
 */
export interface CRDT<T> {
  /**
   * Returns the user-visible value of this CRDT.
   */
  value(): T

  /**
   * Merges another replica's state into this one.
   *
   * The merge operation must be:
   * - commutative
   * - associative
   * - idempotent
   */
  merge(other: this): void
}