import type { AxiosRequestConfig } from 'axios'

/** 非普通对象（FormData / Blob 等）用实例 id 区分，避免误判为同一个请求 */
const opaqueIds = new WeakMap<object, number>()
let opaqueSeed = 0

function opaqueId(value: object): string {
  let id = opaqueIds.get(value)
  if (id === undefined) {
    opaqueSeed += 1
    id = opaqueSeed
    opaqueIds.set(value, id)
  }
  return `opaque#${id}`
}

/**
 * 稳定序列化：对象 key 排序，保证参数顺序不同也能得到相同字符串。
 * 循环引用输出 `[circular]`，非普通对象（FormData / Blob 等）按实例区分。
 */
export function stableStringify(
  value: unknown,
  stack: WeakSet<object> = new WeakSet(),
): string {
  if (value === null || value === undefined) {
    return ''
  }

  const type = typeof value
  if (type === 'string') {
    return value as string
  }
  if (type === 'number' || type === 'boolean' || type === 'bigint') {
    return String(value)
  }
  if (type !== 'object') {
    return ''
  }

  const object = value as object

  if (object instanceof Date) {
    return object.toISOString()
  }
  if (
    typeof URLSearchParams !== 'undefined' &&
    object instanceof URLSearchParams
  ) {
    return object.toString()
  }

  if (stack.has(object)) {
    return '[circular]'
  }

  if (Array.isArray(object)) {
    stack.add(object)
    const result = `[${object
      .map((item) => stableStringify(item, stack))
      .join(',')}]`
    stack.delete(object)
    return result
  }

  const prototype = Object.getPrototypeOf(object)
  if (prototype !== Object.prototype && prototype !== null) {
    return opaqueId(object)
  }

  stack.add(object)
  const record = object as Record<string, unknown>
  const result = `{${Object.keys(record)
    .sort()
    .map((key) => `${key}:${stableStringify(record[key], stack)}`)
    .join(',')}}`
  stack.delete(object)
  return result
}

/**
 * 生成请求去重 key：method + baseURL + url + params + data。
 * 相同 key 的新请求会取消上一个未完成的请求。
 */
export function buildRequestKey(config: AxiosRequestConfig): string {
  const method = (config.method ?? 'get').toLowerCase()
  return [
    method,
    config.baseURL ?? '',
    config.url ?? '',
    stableStringify(config.params),
    stableStringify(config.data),
  ].join('|')
}
