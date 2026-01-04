// demo/rga-demo/index.ts

import { RGA } from '../../dist/index.js'

/**
 * RGA演示：展示并发编辑和合并
 */
export function runRGADemo() {
  console.log('🚀 RGA CRDT Demo')
  console.log('==================')
  
  // 创建两个副本
  const rga1 = new RGA<string>('replica1')
  const rga2 = new RGA<string>('replica2')
  
  console.log('\n📝 初始状态:')
  console.log('RGA1:', rga1.value())
  console.log('RGA2:', rga2.value())
  
  // 副本1插入一些内容
  console.log('\n➕ 副本1插入: "Hello"')
  rga1.insert('Hello', 0)
  console.log('RGA1:', rga1.value())
  
  // 副本2并发插入
  console.log('\n➕ 副本2并发插入: "World"')
  rga2.insert('World', 0)
  console.log('RGA2:', rga2.value())
  
  // 副本1继续插入
  console.log('\n➕ 副本1插入: " " (空格)')
  rga1.insert(' ', 1)
  console.log('RGA1:', rga1.value())
  
  // 合并操作
  console.log('\n🔄 合并操作:')
  console.log('合并前 RGA1:', rga1.value())
  console.log('合并前 RGA2:', rga2.value())
  
  rga1.merge(rga2)
  rga2.merge(rga1)
  
  console.log('合并后 RGA1:', rga1.value())
  console.log('合并后 RGA2:', rga2.value())
  
  // 测试删除操作
  console.log('\n🗑️ 删除操作:')
  rga1.delete(0) // 删除第一个元素 "Hello"
  console.log('RGA1删除位置0后:', rga1.value())
  
  rga2.merge(rga1)
  console.log('再次合并后 RGA2:', rga2.value())
  
  // 验证最终一致性
  console.log('\n✅ 最终一致性检查:')
  const consistent = JSON.stringify(rga1.value()) === JSON.stringify(rga2.value())
  console.log('两个副本是否一致:', consistent ? '✅ 是' : '❌ 否')
  console.log('最终内容:', rga1.value())
  
  return { rga1, rga2 }
}

// 运行演示
if (import.meta.main) {
  runRGADemo()
}