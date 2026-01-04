// src/collaborative/editor-types.ts

/**
 * 协同编辑器的核心类型定义
 */

export interface User {
  id: string
  name: string
  color: string
}

export interface TextOperation {
  type: 'insert' | 'delete'
  position: number
  content?: string
  length?: number
  userId: string
  timestamp: number
}

export interface CursorPosition {
  userId: string
  position: number
  selection?: { start: number; end: number }
}

export interface DocumentState {
  id: string
  content: string
  version: number
  lastModified: number
}

export interface SyncMessage {
  type: 'operation' | 'cursor' | 'state' | 'join' | 'leave'
  documentId: string
  userId: string
  payload: any
  timestamp: number
}

export interface EditorEvents {
  'text-change': (operation: TextOperation) => void
  'cursor-move': (cursor: CursorPosition) => void
  'user-join': (user: User) => void
  'user-leave': (userId: string) => void
  'remote-operation': (operation: TextOperation) => void
  'document-sync': (state: DocumentState) => void
}
