// src/sequences/rga/rga.ts

import { CRDT } from '../../core/crdt'
import { ReplicaID, Clock, UniqueID, compareID } from '../../core/replica'
import { RGANode, createRGANode, isNodeVisible, removeNode } from './rga-node'

/**
 * Replicated Growable Array (RGA) - A sequence CRDT
 * 
 * RGA supports:
 * - Concurrent insertions at any position
 * - Deletions with tombstones
 * - Merge operations that converge to the same state
 */
export class RGA<T> implements CRDT<T[]> {
  /** Storage for all nodes */
  private nodes = new Map<string, RGANode<T>>()
  
  /** Head and tail node IDs */
  private headId: UniqueID
  private tailId: UniqueID
  
  /** Replica identity */
  private replicaId: ReplicaID
  private clock: Clock
  
  /**
   * Create a new RGA instance
   */
  constructor(replicaId: ReplicaID) {
    this.replicaId = replicaId
    this.clock = new Clock()
    
    // Create head and tail sentinel nodes
    this.headId = { replica: this.replicaId, clock: 0 }
    this.tailId = { replica: this.replicaId, clock: -1 } // Use -1 for tail to avoid conflict
    
    // Initialize head and tail nodes
    const headNode = createRGANode<T>(this.headId, null as any, this.tailId)
    const tailNode = createRGANode<T>(this.tailId, null as any, null, this.headId)
    
    this.nodes.set(this.idToString(this.headId), headNode)
    this.nodes.set(this.idToString(this.tailId), tailNode)
  }
  
  /**
   * Convert UniqueID to string for Map key
   */
  private idToString(id: UniqueID): string {
    return `${id.replica}:${id.clock}`
  }
  
  /**
   * Get the current value of the RGA (visible elements only)
   */
  value(): T[] {
    const result: T[] = []
    let currentId: UniqueID | null = this.headId
    
    while (currentId) {
      const node = this.nodes.get(this.idToString(currentId))
      if (!node) break
      
      if (isNodeVisible(node) && node.content !== null) {
        result.push(node.content)
      }
      
      currentId = node.next
    }
    
    return result
  }
  
  /**
   * Insert a value at the specified position
   */
  insert(value: T, position: number): void {
    // Generate unique ID for new node
    const newId = { replica: this.replicaId, clock: this.clock.tick() }
    
    // Find the node at the insertion position
    const prevNode = this.findNodeAtPosition(position)
    if (!prevNode) {
      throw new Error(`Invalid position: ${position}`)
    }
    
    // Create new node
    const newNode = createRGANode(newId, value, prevNode.next, prevNode.id)
    
    // Update previous node's next pointer
    prevNode.next = newId
    
    // Update next node's prev pointer if it exists
    if (newNode.next) {
      const nextNode = this.nodes.get(this.idToString(newNode.next))
      if (nextNode) {
        nextNode.prev = newId
      }
    }
    
    // Store the new node
    this.nodes.set(this.idToString(newId), newNode)
  }
  
  /**
   * Delete the element at the specified position
   */
  delete(position: number): void {
    // Find the visible node at position (skip sentinel nodes)
    let currentId: UniqueID | null = this.headId
    let visibleCount = 0
    let targetNode: RGANode<T> | null = null
    
    while (currentId) {
      const node = this.nodes.get(this.idToString(currentId))
      if (!node) break
      
      if (isNodeVisible(node) && node.content !== null) {
        if (visibleCount === position) {
          targetNode = node
          break
        }
        visibleCount++
      }
      
      currentId = node.next
    }
    
    if (!targetNode) {
      throw new Error(`Invalid position: ${position}`)
    }
    
    removeNode(targetNode)
  }
  
  /**
   * Find the node at the given position (considering only visible nodes)
   */
  private findNodeAtPosition(position: number): RGANode<T> | null {
    let currentId: UniqueID | null = this.headId
    let visibleCount = 0
    
    while (currentId) {
      const node = this.nodes.get(this.idToString(currentId))
      if (!node) break
      
      if (visibleCount === position) {
        return node
      }
      
      if (isNodeVisible(node)) {
        visibleCount++
      }
      
      currentId = node.next
    }
    
    return null
  }
  
  /**
   * Get the length of visible elements
   */
  get length(): number {
    let count = 0
    let currentId: UniqueID | null = this.headId
    
    while (currentId) {
      const node = this.nodes.get(this.idToString(currentId))
      if (!node) break
      
      if (isNodeVisible(node) && node.content !== null) {
        count++
      }
      
      currentId = node.next
    }
    
    return count
  }
  
  /**
   * Merge another RGA into this one
   */
  merge(other: RGA<T>): void {
    // Merge nodes from other replica
    for (const [idStr, remoteNode] of other.nodes) {
      const localNode = this.nodes.get(idStr)
      
      if (!localNode) {
        // Node doesn't exist locally, add it
        this.nodes.set(idStr, { ...remoteNode })
      } else {
        // Node exists, merge the state
        localNode.removed = localNode.removed || remoteNode.removed
      }
    }
    
    // Rebuild the sequence based on global ordering
    this.rebuildSequence()
    
    // Update clock to max of both replicas
    const maxClock = Math.max(this.clock.peek(), other.clock.peek())
    while (this.clock.peek() < maxClock) {
      this.clock.tick()
    }
  }
  
  /**
   * Rebuild the sequence based on global ordering of node IDs
   */
  private rebuildSequence(): void {
    // Get all nodes except head and tail
    const nodeIds: UniqueID[] = []
    
    for (const [idStr, node] of this.nodes) {
      if (idStr !== this.idToString(this.headId) && idStr !== this.idToString(this.tailId)) {
        nodeIds.push(node.id)
      }
    }
    
    // Sort nodes by their unique IDs
    nodeIds.sort((a, b) => compareID(a, b))
    
    // Reset head's next pointer
    const headNode = this.nodes.get(this.idToString(this.headId))
    if (headNode) {
      headNode.next = nodeIds.length > 0 ? nodeIds[0]! : this.tailId
    }
    
    // Rebuild the linked list
    let prevId = this.headId
    
    for (const nodeId of nodeIds) {
      const node = this.nodes.get(this.idToString(nodeId))
      if (node) {
        node.prev = prevId
        const prevNode = this.nodes.get(this.idToString(prevId))
        if (prevNode) {
          prevNode.next = nodeId
        }
        prevId = nodeId
      }
    }
    
    // Connect to tail
    const lastNode = this.nodes.get(this.idToString(prevId))
    if (lastNode) {
      lastNode.next = this.tailId
    }
    
    const tailNode = this.nodes.get(this.idToString(this.tailId))
    if (tailNode) {
      tailNode.prev = prevId
      tailNode.next = null
    }
  }
  
  /**
   * Get the replica ID
   */
  getReplicaId(): ReplicaID {
    return this.replicaId
  }
  
  /**
   * Get the current clock value
   */
  getClock(): number {
    return this.clock.peek()
  }
}