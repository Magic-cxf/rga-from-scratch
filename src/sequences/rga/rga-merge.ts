// src/sequences/rga/rga-merge.ts

import { UniqueID, compareID } from '../../core/replica'
import { RGANode, isNodeVisible } from './rga-node'

/**
 * RGA merge utilities and conflict resolution strategies
 */

/**
 * Represents the state of an RGA for merging purposes
 */
export interface RGAState<T> {
  nodes: Map<string, RGANode<T>>
  headId: UniqueID
  tailId: UniqueID
  replicaId: string
  clock: number
}

/**
 * Merge two RGA states into a new state
 * 
 * The merge algorithm ensures:
 * - All nodes from both states are present
 * - Deletions are merged (logical OR)
 * - Sequence ordering is consistent across replicas
 */
export function mergeRGAStates<T>(
  localState: RGAState<T>,
  remoteState: RGAState<T>
): RGAState<T> {
  const mergedNodes = new Map<string, RGANode<T>>()
  
  // Merge nodes from both states
  for (const [idStr, localNode] of localState.nodes) {
    const remoteNode = remoteState.nodes.get(idStr)
    
    if (!remoteNode) {
      // Node only exists locally
      mergedNodes.set(idStr, { ...localNode })
    } else {
      // Node exists in both states - merge the node state
      mergedNodes.set(idStr, mergeNodes(localNode, remoteNode))
    }
  }
  
  // Add nodes that only exist remotely
  for (const [idStr, remoteNode] of remoteState.nodes) {
    if (!localState.nodes.has(idStr)) {
      mergedNodes.set(idStr, { ...remoteNode })
    }
  }
  
  // Determine which head/tail to use (prefer higher clock)
  const headId = compareID(localState.headId, remoteState.headId) > 0 
    ? localState.headId 
    : remoteState.headId
    
  const tailId = compareID(localState.tailId, remoteState.tailId) > 0
    ? localState.tailId
    : remoteState.tailId
  
  // Merge clocks (take maximum)
  const mergedClock = Math.max(localState.clock, remoteState.clock)
  
  return {
    nodes: mergedNodes,
    headId,
    tailId,
    replicaId: localState.replicaId, // Keep local replica ID
    clock: mergedClock
  }
}

/**
 * Merge two individual nodes
 */
export function mergeNodes<T>(localNode: RGANode<T>, remoteNode: RGANode<T>): RGANode<T> {
  // Merge content - they should be the same for the same ID
  // If they differ, we need a conflict resolution strategy
  const content = mergeContent(localNode.content, remoteNode.content)
  
  // Merge removed state (logical OR)
  const removed = localNode.removed || remoteNode.removed
  
  // Keep the same ID
  const id = localNode.id
  
  // Merge next references - prefer the one with higher ID
  let next: UniqueID | null = null
  if (localNode.next && remoteNode.next) {
    next = compareID(localNode.next, remoteNode.next) > 0 ? localNode.next : remoteNode.next
  } else if (localNode.next) {
    next = localNode.next
  } else if (remoteNode.next) {
    next = remoteNode.next
  }
  
  // Merge prev references - prefer the one with higher ID
  let prev: UniqueID | null = null
  if (localNode.prev && remoteNode.prev) {
    prev = compareID(localNode.prev, remoteNode.prev) > 0 ? localNode.prev : remoteNode.prev
  } else if (localNode.prev) {
    prev = localNode.prev
  } else if (remoteNode.prev) {
    prev = remoteNode.prev
  }
  
  return {
    id,
    content,
    next,
    prev,
    removed
  }
}

/**
 * Merge content with conflict resolution
 */
function mergeContent<T>(localContent: T, remoteContent: T): T {
  // For now, assume content should be identical
  // In a real implementation, you might need more sophisticated conflict resolution
  if (JSON.stringify(localContent) !== JSON.stringify(remoteContent)) {
    console.warn('Content mismatch detected, using local content')
  }
  return localContent
}

/**
 * Resolve concurrent insertions at the same position
 * 
 * When two replicas insert at the same position simultaneously,
 * we need a deterministic way to order them.
 */
export function resolveConcurrentInserts<T>(
  inserts: RGANode<T>[]
): RGANode<T>[] {
  // Sort by unique ID to establish total order
  return inserts.sort((a, b) => compareID(a.id, b.id))
}

/**
 * Find the correct insertion point for a node in a sequence
 */
export function findInsertionPoint<T>(
  targetPosition: number,
  nodes: Map<string, RGANode<T>>,
  headId: UniqueID
): UniqueID | null {
  let currentId = headId
  let visibleCount = 0
  
  while (currentId) {
    const node = nodes.get(idToString(currentId))
    if (!node) break
    
    if (visibleCount === targetPosition) {
      return currentId
    }
    
    if (isNodeVisible(node)) {
      visibleCount++
    }
    
    currentId = node.next!
  }
  
  return null
}

/**
 * Rebuild sequence order after merge
 * 
 * This ensures that all replicas have the same sequence ordering
 * after a merge operation.
 */
export function rebuildSequenceOrder<T>(
  nodes: Map<string, RGANode<T>>,
  headId: UniqueID,
  tailId: UniqueID
): void {
  // Collect all non-sentinel nodes
  const contentNodes: RGANode<T>[] = []
  
  for (const [idStr, node] of nodes) {
    if (idToString(node.id) !== idToString(headId) && 
        idToString(node.id) !== idToString(tailId)) {
      contentNodes.push(node)
    }
  }
  
  // Sort nodes by their unique IDs to establish total order
  contentNodes.sort((a, b) => compareID(a.id, b.id))
  
  // Rebuild the linked list structure
  let prevId = headId
  
  for (const node of contentNodes) {
    node.prev = prevId
    
    const prevNode = nodes.get(idToString(prevId))
    if (prevNode) {
      prevNode.next = node.id
    }
    
    prevId = node.id
  }
  
  // Connect to tail
  const lastNode = nodes.get(idToString(prevId))
  if (lastNode) {
    lastNode.next = tailId
  }
  
  const tailNode = nodes.get(idToString(tailId))
  if (tailNode) {
    tailNode.prev = prevId
  }
}

/**
 * Utility function to convert UniqueID to string
 */
function idToString(id: UniqueID): string {
  return `${id.replica}:${id.clock}`
}

/**
 * Validate RGA state consistency
 */
export function validateRGAState<T>(state: RGAState<T>): boolean {
  // Check that head and tail exist
  const headNode = state.nodes.get(idToString(state.headId))
  const tailNode = state.nodes.get(idToString(state.tailId))
  
  if (!headNode || !tailNode) {
    return false
  }
  
  // Check that sequence is properly linked
  let currentId: UniqueID | null = state.headId
  let visited = new Set<string>()
  
  while (currentId) {
    const idStr = idToString(currentId)
    
    // Detect cycles
    if (visited.has(idStr)) {
      return false
    }
    visited.add(idStr)
    
    const node = state.nodes.get(idStr)
    if (!node) {
      return false
    }
    
    currentId = node.next
  }
  
  // Should end at tail
  return currentId === null
}

/**
 * Optimize the RGA state by removing tombstones
 * 
 * This is an optional garbage collection operation that can be
 * performed when all replicas have acknowledged the deletions.
 */
export function garbageCollect<T>(
  state: RGAState<T>,
  acknowledgedDeletions: Set<string>
): RGAState<T> {
  const optimizedNodes = new Map<string, RGANode<T>>()
  
  for (const [idStr, node] of state.nodes) {
    // Keep the node if it's not removed or if its removal hasn't been acknowledged
    if (!node.removed || !acknowledgedDeletions.has(idStr)) {
      optimizedNodes.set(idStr, { ...node })
    }
  }
  
  return {
    ...state,
    nodes: optimizedNodes
  }
}