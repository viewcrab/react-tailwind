import { describe, expect, it, vi } from 'vitest'

import {
  isApiSuccessCode,
  parseApiResponse,
  readResponseField,
  resolveApiRequest,
  triggerRootApi,
} from './api'
import { buildScope } from './rootConfig'
import type { ApiDefinition, LayoutNode } from './types'

function createRoot(): LayoutNode {
  return {
    id: 'root',
    type: 'root',
    props: {
      direction: 'column',
      gap: 8,
      params: [
        { key: 'userId', value: '1' },
        { key: 'keyword', value: '默认关键字' },
      ],
      variables: [
        { key: 'base', value: 'https://api.test' },
        // 同名时变量优先
        { key: 'keyword', value: '变量关键字' },
      ],
      apis: [],
    },
    children: [],
  }
}

const getApi: ApiDefinition = {
  id: 'a1',
  name: 'loadUser',
  method: 'GET',
  url: '{{base}}/users/{{userId}}',
  params: [{ key: 'q', value: '{{keyword}}' }],
}

const postApi: ApiDefinition = {
  id: 'a2',
  name: 'saveUser',
  method: 'POST',
  url: '{{base}}/users',
  params: [],
  body: '{"id":"{{userId}}"}',
}

describe('buildScope', () => {
  it('运行时参数覆盖默认值，变量优先于同名参数', () => {
    const scope = buildScope(createRoot(), { userId: '42', keyword: '外部' })
    expect(scope.userId).toBe('42')
    expect(scope.base).toBe('https://api.test')
    // 同名变量优先
    expect(scope.keyword).toBe('变量关键字')
  })
})

describe('resolveApiRequest', () => {
  const scope = buildScope(createRoot(), { userId: '42' })

  it('对 URL 与查询参数做插值', () => {
    expect(resolveApiRequest(getApi, scope)).toEqual({
      method: 'GET',
      url: 'https://api.test/users/42',
      params: { q: '变量关键字' },
      data: undefined,
    })
  })

  it('非 GET 请求把 body 解析为 JSON', () => {
    expect(resolveApiRequest(postApi, scope)).toEqual({
      method: 'POST',
      url: 'https://api.test/users',
      params: undefined,
      data: { id: '42' },
    })
  })

  it('URL 为空或 body 非法时抛出明确错误', () => {
    expect(() =>
      resolveApiRequest({ ...getApi, url: '' }, scope),
    ).toThrow('未配置 URL')

    expect(() =>
      resolveApiRequest({ ...postApi, body: '{bad json' }, scope),
    ).toThrow('请求体不是合法 JSON')
  })
})

describe('triggerRootApi', () => {
  it('找到接口并交给执行器', async () => {
    const root = createRoot()
    root.props = { ...root.props, apis: [getApi] }
    const executor = vi.fn(async () => ({ ok: true }))

    await expect(
      triggerRootApi(root, 'loadUser', { userId: '9' }, executor),
    ).resolves.toEqual({ ok: true })

    expect(executor).toHaveBeenCalledWith({
      method: 'GET',
      url: 'https://api.test/users/9',
      params: { q: '变量关键字' },
      data: undefined,
    })
  })

  it('接口不存在时拒绝', async () => {
    await expect(
      triggerRootApi(createRoot(), 'missing', undefined, vi.fn()),
    ).rejects.toThrow('未找到接口：missing')
  })
})

describe('isApiSuccessCode', () => {
  it('只有 0 和 200 视为成功', () => {
    expect(isApiSuccessCode(0)).toBe(true)
    expect(isApiSuccessCode('0')).toBe(true)
    expect(isApiSuccessCode(200)).toBe(true)
    expect(isApiSuccessCode('200')).toBe(true)
    expect(isApiSuccessCode(500)).toBe(false)
    expect(isApiSuccessCode(undefined)).toBe(false)
    expect(isApiSuccessCode('')).toBe(false)
  })
})

describe('parseApiResponse', () => {
  it('解析带 code / msg 的 JSON 响应', () => {
    const parsed = parseApiResponse({ code: 0, msg: 'ok', data: { a: 1 } })

    expect(parsed.ok).toBe(true)
    expect(parsed.code).toBe(0)
    expect(parsed.msg).toBe('ok')
    expect(parsed.payload.data).toEqual({ a: 1 })
  })

  it('字符串 JSON 同样可以解析', () => {
    const parsed = parseApiResponse('{"code":"200","msg":"success"}')

    expect(parsed.ok).toBe(true)
    expect(parsed.code).toBe('200')
    expect(parsed.msg).toBe('success')
  })

  it('非成功 code 保留错误信息', () => {
    const parsed = parseApiResponse({ code: 500, msg: '服务器错误' })

    expect(parsed.ok).toBe(false)
    expect(parsed.code).toBe(500)
    expect(parsed.msg).toBe('服务器错误')
  })

  it('非 JSON / 非对象响应按失败处理', () => {
    expect(parseApiResponse('RESULT').ok).toBe(false)
    expect(parseApiResponse(null).ok).toBe(false)
    expect(parseApiResponse([1, 2]).ok).toBe(false)
  })
})

describe('readResponseField', () => {
  it('支持点路径与数组下标', () => {
    const payload = {
      data: { user: { name: '张三' }, list: [{ id: 1 }] },
    }

    expect(readResponseField(payload, 'data.user.name')).toBe('张三')
    expect(readResponseField(payload, 'data.list.0.id')).toBe(1)
    expect(readResponseField(payload, 'data.missing')).toBeUndefined()
  })

  it('不读取原型链属性', () => {
    expect(readResponseField({}, 'constructor')).toBeUndefined()
  })
})
