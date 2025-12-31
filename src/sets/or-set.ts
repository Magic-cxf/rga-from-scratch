import { CRDT } from "../core/crdt";
import { ReplicaID, Clock, UniqueID } from "../core/replica";

function serializeID(id: UniqueID): string {
  return `${id.replica}:${id.clock}`;
}

export class ORSet implements CRDT<Set<string>> {
  private replica: ReplicaID;
  private clock: Clock;

  private adds = new Map<string, Set<string>>(); // element -> tag set
  private removes = new Set<string>(); // removed tags

  constructor(replica: ReplicaID) {
    this.replica = replica;
    this.clock = new Clock();
  }

  add(element: string) {
    const id: UniqueID = {
      replica: this.replica,
      clock: this.clock.tick(),
    };

    const tag = serializeID(id);

    if (!this.adds.has(element)) {
      this.adds.set(element, new Set());
    }

    this.adds.get(element)!.add(tag);
  }

  remove(element: string) {
    const tags = this.adds.get(element);
    if (!tags) return;

    for (const tag of tags) {
      this.removes.add(tag);
    }
  }

  value(): Set<string> {
    const result = new Set<string>();

    for (const [element, tags] of this.adds) {
      for (const tag of tags) {
        if (!this.removes.has(tag)) {
          result.add(element);
          break;
        }
      }
    }

    return result;
  }

  merge(other: ORSet): void {
    // merge adds
    for (const [element, tags] of other.adds) {
      if (!this.adds.has(element)) {
        this.adds.set(element, new Set());
      }
      const local = this.adds.get(element)!;
      for (const tag of tags) {
        local.add(tag);
      }
    }

    // merge removes
    for (const tag of other.removes) {
      this.removes.add(tag);
    }
  }
}
