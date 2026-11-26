/** 根作用域：参数 + 变量，键值均为字符串 */
export type VariableScope = Record<string, string>

const PLACEHOLDER = /\{\{\s*([\w.-]+)\s*\}\}/g

/**
 * 把 `{{name}}` 替换为作用域中的值。
 * - 支持前后空格：`{{ name }}`
 * - 找不到的变量保留原占位符，便于发现未定义引用
 */
export function interpolate(
  template: string | undefined,
  scope?: VariableScope,
): string {
  if (!template) {
    return ''
  }
  if (!scope) {
    return template
  }

  return template.replace(PLACEHOLDER, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(scope, key) ? scope[key] : match,
  )
}
