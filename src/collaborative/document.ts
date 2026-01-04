// src/collaborative/document.ts

import { RGA } from '../sequences/rga/rga'
import { ReplicaID } from '../core/replica'
import { User, TextOperation, CursorPosition, DocumentState } from './editor-types'

/**
 * 基于RGA的协作文档
 */
export class CollaborativeDocument {
  private rga: RGA<string>
  private users = new Map<string, User>()
  private cursors = new Map<string, CursorPosition>()
  private documentId: string
  private eventListeners = new Map<string, Function[]>()

  constructor(documentId: string, replicaId: ReplicaID) {
    this.documentId = documentId
    this.rga = new RGA<string>(replicaId)
  }

  /**
   * 获取文档内容
   */
  getContent(): string {
    return this.rga.value().join('')
  }

  /**
   * 插入文本
   */
  insert(position: number, content: string, userId: string): TextOperation {
    const chars = content.split('')
    let actualPosition = position
    
    // 逐个字符插入
    for (const char of chars) {
      this.rga.insert(char, actualPosition)
      actualPosition++
    }

    const operation: TextOperation = {
      type: 'insert',
      position,
      content,
      userId,
      timestamp: Date.now()
    }

    this.emit('text-change', operation)
    return operation
  }

  /**
   * 删除文本
   */
  delete(position: number, length: number, userId: string): TextOperation {
    // 从后往前删除，避免位置偏移
    for (let i = position + length - 1; i >= position; i--) {
      try {
        this.rga.delete(i)
      } catch (error) {
        console.warn(`Failed to delete at position ${i}:`, error)
      }
    }

    const operation: TextOperation = {
      type: 'delete',
      position,
      length,
      userId,
      timestamp: Date.now()
    }

    this.emit('text-change', operation)
    return operation
  }

  /**
   * 应用远程操作
   */
  applyRemoteOperation(operation: TextOperation): void {
    if (operation.type === 'insert' && operation.content) {
      const chars = operation.content.split('')
      let actualPosition = operation.position
      
      for (const char of chars) {
        try {
          this.rga.insert(char, actualPosition)
          actualPosition++
        } catch (error) {
          console.warn(`Failed to apply remote insert at position ${actualPosition}:`, error)
        }
      }
    } else if (operation.type === 'delete' && operation.length) {
      for (let i = operation.position + operation.length - 1; i >= operation.position; i--) {
        try {
          this.rga.delete(i)
        } catch (error) {
          console.warn(`Failed to apply remote delete at position ${i}:`, error)
        }
      }
    }

    this.emit('remote-operation', operation)
  }

  /**
   * 合并来自其他副本的文档状态
   */
  merge(remoteDocument: CollaborativeDocument): void {
    this.rga.merge(remoteDocument.rga)
    this.emit('document-sync', this.getState())
  }

  /**
   * 更新用户光标位置
   */
  updateCursor(userId: string, position: number, selection?: { start: number; end: number }): void {
    const cursor: CursorPosition = {
      userId,
      position,
      ...(selection && { selection })
    }
    
    this.cursors.set(userId, cursor)
    this.emit('cursor-move', cursor)
  }

  /**
   * 添加用户
   */
  addUser(user: User): void {
    this.users.set(user.id, user)
    this.emit('user-join', user)
  }

  /**
   * 移除用户
   */
  removeUser(userId: string): void {
    this.users.delete(userId)
    this.cursors.delete(userId)
    this.emit('user-leave', userId)
  }

  /**
   * 获取文档状态
   */
  getState(): DocumentState {
    return {
      id: this.documentId,
      content: this.getContent(),
      version: this.rga.getClock(),
      lastModified: Date.now()
    }
  }

  /**
   * 获取所有用户
   */
  getUsers(): User[] {
    return Array.from(this.users.values())
  }

  /**
   * 获取所有光标位置
   */
  getCursors(): CursorPosition[] {
    return Array.from(this.cursors.values())
  }

  /**
   * 事件系统
   */
  on(event: string, callback: Function): void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, [])
    }
    this.eventListeners.get(event)!.push(callback)
  }

  off(event: string, callback: Function): void {
    const listeners = this.eventListeners.get(event)
    if (listeners) {
      const index = listeners.indexOf(callback)
      if (index > -1) {
        listeners.splice(index, 1)
      }
    }
  }

  private emit(event: string, data: any): void {
    const listeners = this.eventListeners.get(event)
    if (listeners) {
      listeners.forEach(callback => callback(data))
    }
  }

  /**
   * 获取RGA实例（用于调试）
   */
  getRGA(): RGA<string> {
    return this.rga
  }
}
