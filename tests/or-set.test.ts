import { describe, it, expect, beforeEach } from 'vitest';
import { ORSet } from '../src/sets/or-set';

describe('ORSet', () => {
  let set1: ORSet;
  let set2: ORSet;

  beforeEach(() => {
    set1 = new ORSet('replica1');
    set2 = new ORSet('replica2');
  });

  it('should add and retrieve elements', () => {
    set1.add('apple');
    set1.add('banana');
    
    expect(set1.value()).toEqual(new Set(['apple', 'banana']));
  });

  it('should remove elements', () => {
    set1.add('apple');
    set1.add('banana');
    set1.remove('apple');
    
    expect(set1.value()).toEqual(new Set(['banana']));
  });

  it('should handle removing non-existent elements gracefully', () => {
    set1.remove('nonexistent');
    expect(set1.value()).toEqual(new Set());
  });

  it('should merge correctly with concurrent additions', () => {
    // Both replicas add different elements
    set1.add('apple');
    set1.add('banana');
    
    set2.add('cherry');
    set2.add('date');
    
    // Merge in both directions
    set1.merge(set2);
    set2.merge(set1);
    
    // Both should have all elements
    const expected = new Set(['apple', 'banana', 'cherry', 'date']);
    expect(set1.value()).toEqual(expected);
    expect(set2.value()).toEqual(expected);
  });

  it('should handle concurrent add-remove operations correctly', () => {
    // Replica 1 adds an element
    set1.add('apple');
    
    // Replica 2 adds the same element
    set2.add('apple');
    
    // Replica 1 removes the element
    set1.remove('apple');
    
    // Merge - element should still exist because replica 2 added it
    set1.merge(set2);
    set2.merge(set1);
    
    // The element should still be present due to replica 2's addition
    expect(set1.value()).toEqual(new Set(['apple']));
    expect(set2.value()).toEqual(new Set(['apple']));
  });

  it('should handle multiple additions of the same element', () => {
    set1.add('apple');
    set1.add('apple');
    set1.add('banana');
    
    const value = set1.value();
    expect(value.size).toBe(2);
    expect(value.has('apple')).toBe(true);
    expect(value.has('banana')).toBe(true);
  });

  it('should maintain convergence after complex operations', () => {
    // Complex scenario with multiple operations
    set1.add('a');
    set1.add('b');
    
    set2.add('c');
    set2.add('d');
    
    // Sync
    set1.merge(set2);
    set2.merge(set1);
    
    // More operations
    set1.remove('a');
    set2.add('e');
    
    // Final sync
    set1.merge(set2);
    set2.merge(set1);
    
    // Both should converge to the same state
    const expected = new Set(['b', 'c', 'd', 'e']);
    expect(set1.value()).toEqual(expected);
    expect(set2.value()).toEqual(expected);
  });
});
