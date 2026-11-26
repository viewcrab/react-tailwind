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
