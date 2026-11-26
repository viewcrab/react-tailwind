import { describe, expect, it } from 'vitest'

import { interpolate } from './expression'

describe('interpolate', () => {
  it('替换已知变量并支持前后空格', () => {
    expect(interpolate('Hi {{name}}', { name: 'Tom' })).toBe('Hi Tom')
    expect(interpolate('Hi {{ name }}', { name: 'Tom' })).toBe('Hi Tom')
  })

  it('支持多个占位符与点号 / 连字符', () => {
    expect(
      interpolate('{{a}}-{{b}} {{user.name}}', {
        a: '1',
        b: '2',
        'user.name': 'Tom',
      }),
    ).toBe('1-2 Tom')
  })

  it('未知变量保留原占位符', () => {
    expect(interpolate('Hi {{missing}}', { name: 'Tom' })).toBe(
      'Hi {{missing}}',
    )
  })

  it('空模板返回空字符串', () => {
    expect(interpolate(undefined)).toBe('')
    expect(interpolate('')).toBe('')
  })

  it('没有作用域时原样返回', () => {
    expect(interpolate('Hi {{name}}')).toBe('Hi {{name}}')
  })
})
