import axios from 'axios'
import type { AxiosInstance, AxiosRequestConfig } from 'axios'

import { installDedupeInterceptor } from './dedupe'

export { installDedupeInterceptor, isRequestCanceled } from './dedupe'
export { buildRequestKey, stableStringify } from './requestKey'

/**
 * 创建带“重复请求取消”能力的 axios 实例。
 *
 * ```ts
 * import { createHttpClient, isRequestCanceled } from '@shared/http'
 *
 * const client = createHttpClient({ baseURL: '/api', timeout: 10_000 })
 *
 * try {
 *   const { data } = await client.get('/list', { params: { page: 1 } })
 * } catch (error) {
 *   if (!isRequestCanceled(error)) throw error
 * }
 * ```
 */
export function createHttpClient(config?: AxiosRequestConfig): AxiosInstance {
  return installDedupeInterceptor(axios.create(config))
}

/** 已安装去重拦截器的默认实例 */
export const http = createHttpClient()

export default http
