import type { VariableScope } from './expression'
import type {
  ApiDefinition,
  LayoutNode,
  RootProps,
  SchemaField,
} from './types'

/** 读取根节点配置（非 root 类型的节点返回空对象） */
export function getRootConfig(root: LayoutNode): Partial<RootProps> {
  return root.type === 'root' ? (root.props as Partial<RootProps>) : {}
}

export function getRootApis(root: LayoutNode): ApiDefinition[] {
  const apis = getRootConfig(root).apis
  return Array.isArray(apis) ? apis : []
}

export function getRootVariables(root: LayoutNode): SchemaField[] {
  const variables = getRootConfig(root).variables
  return Array.isArray(variables) ? variables : []
}

function toEntries(value: SchemaField[] | undefined): SchemaField[] {
  return Array.isArray(value) ? value : []
}

/**
 * 构建根作用域：
 * - 参数取 runtimeParams 覆盖值，否则取参数默认值；
 * - 变量取根节点上定义的值；
 * - 同名时变量优先。
 */
export function buildScope(
  root: LayoutNode,
  runtimeParams?: Record<string, string>,
): VariableScope {
  const config = getRootConfig(root)
  const scope: VariableScope = {}

  for (const param of toEntries(config.params)) {
    if (!param.key) {
      continue
    }
    scope[param.key] = runtimeParams?.[param.key] ?? param.value ?? ''
  }

  for (const variable of toEntries(config.variables)) {
    if (!variable.key) {
      continue
    }
    scope[variable.key] = variable.value ?? ''
  }

  return scope
}
