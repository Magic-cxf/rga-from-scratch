# rga-from-scratch

This repository is an experimental project to build CRDTs from scratch.

Starting from the most basic CRDTs (such as G-Counter and OR-Set), the project gradually evolves towards implementing a full RGA (Replicated Growable Array) text CRDT.

The goal of this project is not performance or completeness, but understanding:

- why CRDTs are designed the way they are
- how convergence is guaranteed under concurrent updates
- how text CRDTs (like those used in Yjs) actually work internally

This is a learning-driven, step-by-step exploration of CRDT design.

In later stages, this project may:

- introduce operation-based CRDTs
- visualize merge processes
- compare design decisions with Yjs
