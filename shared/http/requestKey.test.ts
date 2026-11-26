import { describe, expect, it } from 'vitest'

import { buildRequestKey, stableStringify } from './requestKey'

describe('stableStringify', () => {
  it('对象 key 顺序不影响结果', () => {
    expect(stableStringify({ b: 2, a: 1 })).toBe(
      stableStringify({ a: 1, b: 2 }),
    )
  })

  it('支持数组 / 日期 / URLSearchParams / 循环引用', () => {
    expect(stableStringify([1, 'x', null])).toBe('[1,x,]')
    expect(
      stableStringify(new Date('2020-01-01T00:00:00.000Z')),
    ).toBe('2020-01-01T00:00:00.000Z')
    expect(stableStringify(new URLSearchParams({ b: '2', a: '1' }))).toBe(
      'b=2&a=1',
    )

    const circular: Record<string, unknown> = {}
    circular.self = circular
    expect(stableStringify(circular)).toBe('{self:[circular]}')
  })

  it('函数 / symbol 等无法序列化的值输出空字符串', () => {
    expect(stableStringify(() => null)).toBe('')
    expect(stableStringify(Symbol('x'))).toBe('')
  })

  it('非普通对象按实例区分', () => {
    const first = new FormData()
    const second = new FormData()
    expect(stableStringify(first)).not.toBe(stableStringify(second))
  })
})

describe('buildRequestKey', () => {
  it('method 大小写与参数顺序无关', () => {
    const first = buildRequestKey({
      method: 'get',
      url: '/api/user',
      params: { b: 2, a: 1 },
    })
    const second = buildRequestKey({
      method: 'GET',
      url: '/api/user',
      params: { a: 1, b: 2 },
    })
    expect(first).toBe(second)
  })

  it('method / url / 参数不同会生成不同 key', () => {
    const base = { method: 'get', url: '/api/user', params: { id: 1 } }
    expect(buildRequestKey(base)).not.toBe(
      buildRequestKey({ ...base, method: 'post' }),
    )
    expect(buildRequestKey(base)).not.toBe(
      buildRequestKey({ ...base, url: '/api/other' }),
    )
    expect(buildRequestKey(base)).not.toBe(
      buildRequestKey({ ...base, params: { id: 2 } }),
    )
    expect(buildRequestKey(base)).not.toBe(
      buildRequestKey({ ...base, baseURL: '/v2' }),
    )
  })

  it('POST data 不同会生成不同 key', () => {
    expect(
      buildRequestKey({ method: 'post', url: '/save', data: { value: 1 } }),
    ).not.toBe(
      buildRequestKey({ method: 'post', url: '/save', data: { value: 2 } }),
    )
  })
})
