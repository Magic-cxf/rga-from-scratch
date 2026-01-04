import { RGA } from './dist/index.js'

// 简单测试
const rga1 = new RGA<string>('replica1')
const rga2 = new RGA<string>('replica2')

rga1.insert('A', 0)
console.log('RGA1 after insert A:', rga1.value())

rga2.insert('B', 0)
console.log('RGA2 after insert B:', rga2.value())

rga1.merge(rga2)
console.log('RGA1 after merge:', rga1.value())
