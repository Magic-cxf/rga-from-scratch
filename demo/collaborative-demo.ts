// demo/collaborative-demo.ts

import { CollaborativeDocument, NetworkSync } from '../dist/index.js'

/**
 * 协同编辑器演示脚本
 */
export function runCollaborativeDemo() {
  console.log('🚀 协同编辑器演示')
  console.log('==================')
  
  // 创建两个用户和文档
  const user1Id = 'user1'
  const user2Id = 'user2'
  const documentId = 'demo-doc'
  
  const doc1 = new CollaborativeDocument(documentId, user1Id)
  const doc2 = new CollaborativeDocument(documentId, user2Id)
  
  const sync1 = new NetworkSync(doc1, user1Id)
  const sync2 = new NetworkSync(doc2, user2Id)
  
  // 连接两个用户
  sync1.connectToPeer(sync2)
  
  console.log('\n📝 初始状态:')
  console.log('文档1内容:', doc1.getContent())
  console.log('文档2内容:', doc2.getContent())
  
  // 用户1插入文本
  console.log('\n➕ 用户1插入: "Hello"')
  doc1.insert(0, 'Hello', user1Id)
  console.log('文档1内容:', doc1.getContent())
  console.log('文档2内容:', doc2.getContent())
  
  // 用户2并发插入
  console.log('\n➕ 用户2并发插入: "World"')
  doc2.insert(5, ' World', user2Id)
  console.log('文档1内容:', doc1.getContent())
  console.log('文档2内容:', doc2.getContent())
  
  // 用户1在中间插入
  console.log('\n➕ 用户1在位置5插入: " Beautiful"')
  doc1.insert(5, ' Beautiful', user1Id)
  console.log('文档1内容:', doc1.getContent())
  console.log('文档2内容:', doc2.getContent())
  
  // 测试删除操作
  console.log('\n🗑️ 用户2删除位置6-15 ("Beautiful")')
  doc2.delete(6, 9, user2Id)
  console.log('文档1内容:', doc1.getContent())
  console.log('文档2内容:', doc2.getContent())
  
  // 验证最终一致性
  console.log('\n✅ 最终一致性检查:')
  const consistent = doc1.getContent() === doc2.getContent()
  console.log('两个文档是否一致:', consistent ? '✅ 是' : '❌ 否')
  console.log('最终内容:', doc1.getContent())
  
  // 测试光标同步
  console.log('\n👆 测试光标同步:')
  doc1.updateCursor(user1Id, 3)
  doc2.updateCursor(user2Id, 8)
  
  console.log('文档1光标:', doc1.getCursors())
  console.log('文档2光标:', doc2.getCursors())
  
  // 测试用户管理
  console.log('\n👥 测试用户管理:')
  const user1 = { id: user1Id, name: 'Alice', color: '#FF6B6B' }
  const user2 = { id: user2Id, name: 'Bob', color: '#4ECDC4' }
  
  doc1.addUser(user1)
  doc1.addUser(user2)
  
  console.log('在线用户:', doc1.getUsers().map(u => u.name))
  
  // 断开连接
  console.log('\n🔌 断开连接:')
  sync1.disconnectFromPeer(user2Id)
  console.log('连接状态 - 用户1对等节点:', sync1.getPeerCount())
  console.log('连接状态 - 用户2对等节点:', sync2.getPeerCount())
  
  return { doc1, doc2, sync1, sync2 }
}

// 运行演示
if (import.meta.main) {
  runCollaborativeDemo()
}
