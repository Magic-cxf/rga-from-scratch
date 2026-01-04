// src/sequences/rga/rga-node.ts

import { UniqueID } from '../../core/replica'

/**
 * A node in the Replicated Growable Array (RGA).
 * 
 * Each node represents an element in the sequence and contains:
 * - A unique identifier for global ordering
 * - The actual content/value
 * - Links to maintain the sequence structure
 * - A tombstone for deletions
 */
export interface RGANode<T> {
  /** Unique identifier for this node */
  id: UniqueID
  
  /** The content/value stored in this node */
  content: T
  
  /** Reference to the next node in the sequence */
  next: UniqueID | null
  
  /** Tombstone flag - true if this node has been removed */
  removed: boolean
  
  /** Optional reference to the previous node (for optimization) */
  prev?: UniqueID | null
}

/**
 * Create a new RGA node
 */
export function createRGANode<T>(
  id: UniqueID,
  content: T,
  next: UniqueID | null = null,
  prev: UniqueID | null = null
): RGANode<T> {
  return {
    id,
    content,
    next,
    prev,
    removed: false
  }
}

/**
 * Check if a node is visible (not removed)
 */
export function isNodeVisible<T>(node: RGANode<T>): boolean {
  return !node.removed
}

/**
 * Mark a node as removed (logical deletion)
 */
export function removeNode<T>(node: RGANode<T>): void {
  node.removed = true
}

/**
 * Compare two nodes based on their unique IDs
 */
export function compareNodes<T>(a: RGANode<T>, b: RGANode<T>): number {
  // Use the existing compareID function from replica.ts
  if (a.id.clock !== b.id.clock) {
    return a.id.clock - b.id.clock
  }
  return a.id.replica < b.id.replica ? -1 : a.id.replica > b.id.replica ? 1 : 0
}