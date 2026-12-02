import { describe, expect, it } from 'vitest'

import { chunkText, cleanText } from './chunk'

describe('cleanText', () => {
  it('去掉行首尾空格并压缩连续空行', () => {
    expect(cleanText('  a  \n\n\n\n b  \r\n')).toBe('a\n\nb')
  })

  it('空文本返回空字符串', () => {
    expect(cleanText(' \n\t ')).toBe('')
  })
})

describe('chunkText', () => {
  it('按固定长度切分，最后一段可以不足', () => {
    const chunks = chunkText('a'.repeat(1100), 512, 0)
    expect(chunks.map((chunk) => chunk.length)).toEqual([512, 512, 76])
  })

  it('支持重叠切分', () => {
    expect(chunkText('abcdefghij', 4, 2)).toEqual([
      'abcd',
      'cdef',
      'efgh',
      'ghij',
    ])
  })

  it('重叠过大时步长至少为 1', () => {
    expect(chunkText('abcdef', 4, 10)).toEqual(['abcd', 'bcde', 'cdef'])
  })

  it('空文本返回空数组', () => {
    expect(chunkText('   ')).toEqual([])
  })
})
