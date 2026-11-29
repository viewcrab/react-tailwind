import { http } from '../http'
import { interpolate } from './expression'
import type { VariableScope } from './expression'
import { buildScope, getRootApis } from './rootConfig'
import type { ApiDefinition, ApiMethod, LayoutNode } from './types'

/** 解析后的请求（变量已完成插值） */
export interface ResolvedApiRequest {
  method: ApiMethod
  url: string
  params?: Record<string, string>
  data?: unknown
}

export type ApiExecutor = (request: ResolvedApiRequest) => Promise<unknown>

const defaultExecutor: ApiExecutor = async (request) => {
  const response = await http.request({
    method: request.method,
    url: request.url,
    params: request.params,
    data: request.data,
  })
  return response.data
}

/** 把接口定义 + 作用域解析为可直接执行的请求 */
export function resolveApiRequest(
  api: ApiDefinition,
  scope: VariableScope,
): ResolvedApiRequest {
  const url = interpolate(api.url, scope).trim()
  if (!url) {
    throw new Error(`接口「${api.name || api.id}」未配置 URL`)
  }

  const params: Record<string, string> = {}
  for (const entry of Array.isArray(api.params) ? api.params : []) {
    if (!entry.key) {
      continue
    }
    params[entry.key] = interpolate(entry.value, scope)
  }

  const method = api.method || 'GET'
  let data: unknown
  if (api.body && method !== 'GET' && method !== 'DELETE') {
    const body = interpolate(api.body, scope)
    if (body.trim()) {
      try {
        data = JSON.parse(body)
      } catch {
        throw new Error(`接口「${api.name || api.id}」的请求体不是合法 JSON`)
      }
    }
  }

  return {
    method,
    url,
    params: Object.keys(params).length > 0 ? params : undefined,
    data,
  }
}

/**
 * 调用根布局上定义的接口。
 * @param root 根节点（接口 / 参数 / 变量来源）
 * @param name 接口名称
 * @param runtimeParams 外部传入的参数，覆盖根节点参数默认值
 * @param executor 自定义执行器（默认使用 @shared/http）
 * @param scopeOverride 运行时变量（输入框写回 / 接口返回值），优先级最高
 */
export function triggerRootApi(
  root: LayoutNode,
  name: string,
  runtimeParams?: Record<string, string>,
  executor: ApiExecutor = defaultExecutor,
  scopeOverride?: VariableScope,
): Promise<unknown> {
  const api = getRootApis(root).find((item) => item.name === name)
  if (!api) {
    return Promise.reject(new Error(`未找到接口：${name}`))
  }

  const scope = { ...buildScope(root, runtimeParams), ...scopeOverride }
  return executor(resolveApiRequest(api, scope))
}

/** 接口约定的成功 code：0 或 200 */
export function isApiSuccessCode(code: unknown): boolean {
  if (code === null || code === undefined || code === '') {
    return false
  }
  const parsed = Number(code)
  return parsed === 0 || parsed === 200
}

/** 按 `a.b.c` 路径读取响应字段（只读自有属性） */
export function readResponseField(
  payload: Record<string, unknown>,
  field: string,
): unknown {
  const path = field.split('.').filter((key) => key.length > 0)
  let current: unknown = payload

  for (const key of path) {
    if (typeof current !== 'object' || current === null) {
      return undefined
    }
    if (!Object.prototype.hasOwnProperty.call(current, key)) {
      return undefined
    }
    current = (current as Record<string, unknown>)[key]
  }

  return current
}

export interface ParsedApiResponse {
  /** code 为 0 / 200 */
  ok: boolean
  code: number | string | undefined
  /** 错误原因（成功时也可作为提示） */
  msg: string
  /** 解析后的响应对象 */
  payload: Record<string, unknown>
}

/**
 * 解析接口返回值：约定为带 code / msg 的 JSON 对象。
 * 非 JSON 或非对象时 payload 为空、ok 为 false。
 */
export function parseApiResponse(value: unknown): ParsedApiResponse {
  let payload: Record<string, unknown> = {}

  if (typeof value === 'string') {
    try {
      const parsed: unknown = JSON.parse(value)
      if (
        typeof parsed === 'object' &&
        parsed !== null &&
        !Array.isArray(parsed)
      ) {
        payload = parsed as Record<string, unknown>
      }
    } catch {
      // 非 JSON 响应按失败处理
    }
  } else if (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value)
  ) {
    payload = value as Record<string, unknown>
  }

  const rawCode = payload.code
  const code =
    typeof rawCode === 'string' || typeof rawCode === 'number'
      ? rawCode
      : undefined

  return {
    ok: isApiSuccessCode(rawCode),
    code,
    msg: typeof payload.msg === 'string' ? payload.msg : '',
    payload,
  }
}
