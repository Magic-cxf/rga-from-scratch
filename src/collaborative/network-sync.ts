// src/collaborative/network-sync.ts

import { CollaborativeDocument } from './document'
import { SyncMessage, TextOperation, CursorPosition, User } from './editor-types'

/**
 * 网络同步层 - 处理远程操作和广播
 * 模拟网络通信，实际项目中可以使用WebSocket、WebRTC等
 */
export class NetworkSync {
  private document: CollaborativeDocument
  private userId: string
  private messageHandlers = new Map<string, Function[]>()
  private connectedPeers = new Map<string, NetworkSync>()

  constructor(document: CollaborativeDocument, userId: string) {
    this.document = document
    this.userId = userId
    
    // 监听文档事件并广播
    this.document.on('text-change', (operation: TextOperation) => {
      this.broadcast({
        type: 'operation',
        documentId: document.getState().id,
        userId: this.userId,
        payload: operation,
        timestamp: Date.now()
      })
    })

    this.document.on('cursor-move', (cursor: CursorPosition) => {
      this.broadcast({
        type: 'cursor',
        documentId: document.getState().id,
        userId: this.userId,
        payload: cursor,
        timestamp: Date.now()
      })
    })
  }

  /**
   * 连接到另一个对等节点
   */
  connectToPeer(peer: NetworkSync): void {
    this.connectedPeers.set(peer.userId, peer)
    peer.connectedPeers.set(this.userId, this)
    
    // 通知其他节点有新用户加入
    this.broadcast({
      type: 'join',
      documentId: this.document.getState().id,
      userId: this.userId,
      payload: { userId: this.userId },
      timestamp: Date.now()
    })
  }

  /**
   * 断开与对等节点的连接
   */
  disconnectFromPeer(peerId: string): void {
    const peer = this.connectedPeers.get(peerId)
    if (peer) {
      this.connectedPeers.delete(peerId)
      peer.connectedPeers.delete(this.userId)
      
      // 通知其他节点用户离开
      this.broadcast({
        type: 'leave',
        documentId: this.document.getState().id,
        userId: this.userId,
        payload: { userId: peerId },
        timestamp: Date.now()
      })
    }
  }

  /**
   * 广播消息到所有连接的对等节点
   */
  private broadcast(message: SyncMessage): void {
    for (const peer of this.connectedPeers.values()) {
      peer.receiveMessage(message)
    }
  }

  /**
   * 接收消息
   */
  private receiveMessage(message: SyncMessage): void {
    switch (message.type) {
      case 'operation':
        this.handleRemoteOperation(message.payload as TextOperation)
        break
      case 'cursor':
        this.handleRemoteCursor(message.payload as CursorPosition)
        break
      case 'join':
        this.handleUserJoin(message.payload as { userId: string })
        break
      case 'leave':
        this.handleUserLeave(message.payload as { userId: string })
        break
      case 'state':
        this.handleStateSync(message.payload)
        break
    }
  }

  /**
   * 处理远程操作
   */
  private handleRemoteOperation(operation: TextOperation): void {
    if (operation.userId !== this.userId) {
      this.document.applyRemoteOperation(operation)
    }
  }

  /**
   * 处理远程光标移动
   */
  private handleRemoteCursor(cursor: CursorPosition): void {
    if (cursor.userId !== this.userId) {
      this.document.updateCursor(cursor.userId, cursor.position, cursor.selection)
    }
  }

  /**
   * 处理用户加入
   */
  private handleUserJoin(payload: { userId: string }): void {
    if (payload.userId !== this.userId) {
      // 创建新用户（在实际应用中，用户信息应该从服务器获取）
      const user: User = {
        id: payload.userId,
        name: `User ${payload.userId}`,
        color: this.generateUserColor(payload.userId)
      }
      this.document.addUser(user)
    }
  }

  /**
   * 处理用户离开
   */
  private handleUserLeave(payload: { userId: string }): void {
    if (payload.userId !== this.userId) {
      this.document.removeUser(payload.userId)
    }
  }

  /**
   * 处理状态同步
   */
  private handleStateSync(state: any): void {
    // 在实际应用中，这里会处理完整的状态同步
    console.log('Received state sync:', state)
  }

  /**
   * 请求完整状态同步
   */
  requestStateSync(): void {
    this.broadcast({
      type: 'state',
      documentId: this.document.getState().id,
      userId: this.userId,
      payload: this.document.getState(),
      timestamp: Date.now()
    })
  }

  /**
   * 生成用户颜色
   */
  private generateUserColor(userId: string): string {
    const colors = [
      '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', 
      '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F'
    ]
    const hash = userId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
    return colors[hash % colors.length] || '#000000'
  }

  /**
   * 获取连接的对等节点数量
   */
  getPeerCount(): number {
    return this.connectedPeers.size
  }

  /**
   * 获取所有连接的对等节点ID
   */
  getConnectedPeers(): string[] {
    return Array.from(this.connectedPeers.keys())
  }
}
