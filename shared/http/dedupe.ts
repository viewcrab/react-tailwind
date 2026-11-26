import axios from 'axios'
import type { AxiosInstance, InternalAxiosRequestConfig } from 'axios'

import { buildRequestKey } from './requestKey'

interface PendingEntry {
  key: string
  controller: AbortController
  /** 解绑调用方原始 signal 的监听 */
  detach?: () => void
}

/** 判断请求是否因为“被新的同参数请求取消”而失败 */
export function isRequestCanceled(error: unknown): boolean {
  return axios.isCancel(error)
}

/**
 * 为 axios 实例安装重复请求取消拦截器：
 *
 * - 以 `method + baseURL + url + params + data` 作为去重 key；
 * - 相同 key 的新请求发出时，自动 abort 上一个未完成的请求；
 * - 请求结束（成功 / 失败 / 被取消）后清理 pending 记录；
 * - 保留调用方自己传入的 signal，并在其 abort 时同步取消当前请求。
 *
 * 被取消的请求会以 axios 的 `CanceledError` 拒绝，
 * 调用方可用 `isRequestCanceled(error)` 忽略。
 */
export function installDedupeInterceptor(
  instance: AxiosInstance,
): AxiosInstance {
  const pending = new Map<string, AbortController>()
  const entries = new WeakMap<object, PendingEntry>()

  const cleanup = (config?: InternalAxiosRequestConfig) => {
    if (!config) {
      return
    }
    const entry = entries.get(config)
    if (!entry) {
      return
    }

    entries.delete(config)
    entry.detach?.()

    // 只有仍然是当前最新请求时才删除，避免误删后续请求
    if (pending.get(entry.key) === entry.controller) {
      pending.delete(entry.key)
    }
  }

  instance.interceptors.request.use((config) => {
    const key = buildRequestKey(config)

    // 同参数的旧请求直接取消
    pending.get(key)?.abort()

    const controller = new AbortController()
    pending.set(key, controller)

    // 兼容调用方自己传入的 signal
    const originalSignal = config.signal
    let detach: (() => void) | undefined
    if (originalSignal) {
      if (originalSignal.aborted) {
        controller.abort()
      } else {
        const onAbort = () => {
          controller.abort()
        }
        originalSignal.addEventListener?.('abort', onAbort)
        detach = () => {
          originalSignal.removeEventListener?.('abort', onAbort)
        }
      }
    }

    config.signal = controller.signal
    entries.set(config, { key, controller, detach })
    return config
  })

  instance.interceptors.response.use(
    (response) => {
      cleanup(response.config)
      return response
    },
    (error: unknown) => {
      if (axios.isAxiosError(error)) {
        cleanup(error.config)
      }
      return Promise.reject(error)
    },
  )

  return instance
}
