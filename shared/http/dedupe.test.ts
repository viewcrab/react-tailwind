import axios from 'axios'
import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios'
import { describe, expect, it } from 'vitest'

import { isRequestCanceled } from './dedupe'
import { createHttpClient } from './index'

interface AdapterCall {
  config: InternalAxiosRequestConfig
  resolve: (data: unknown) => void
}

function createAdapter() {
  const calls: AdapterCall[] = []
  const adapter: AxiosAdapter = (config) =>
    new Promise((resolve, reject) => {
      calls.push({
        config,
        resolve: (data) => {
          resolve({
            data,
            status: 200,
            statusText: 'OK',
            headers: {},
            config,
          })
        },
      })
      config.signal?.addEventListener?.('abort', () => {
        reject(new axios.CanceledError('canceled'))
      })
    })

  return { adapter, calls }
}

function setup() {
  const { adapter, calls } = createAdapter()
  const instance = createHttpClient({ adapter })
  return { instance, calls }
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('installDedupeInterceptor', () => {
  it('连续发出相同请求时，前一个请求会被取消', async () => {
    const { instance, calls } = setup()

    const first = instance
      .get('/api/list', { params: { page: 1, size: 20 } })
      .catch((error: unknown) => error)
    const second = instance
      .get('/api/list', { params: { size: 20, page: 1 } })
      .catch((error: unknown) => error)

    await tick()
    // 第一个请求可能在进入适配器前就被取消，因此只断言第二个请求能继续
    expect(calls.length).toBeGreaterThanOrEqual(1)
    expect(isRequestCanceled(await first)).toBe(true)

    calls[calls.length - 1].resolve('second')
    await expect(second).resolves.toMatchObject({ data: 'second' })
  })

  it('请求已经开始执行后，同参数新请求会 abort 旧请求', async () => {
    const { instance, calls } = setup()

    const first = instance
      .get('/api/list', { params: { page: 1 } })
      .catch((error: unknown) => error)
    await tick()
    expect(calls).toHaveLength(1)

    const second = instance
      .get('/api/list', { params: { page: 1 } })
      .catch((error: unknown) => error)
    await tick()

    expect(calls).toHaveLength(2)
    expect(calls[0].config.signal?.aborted).toBe(true)

    calls[1].resolve('second')
    await expect(second).resolves.toMatchObject({ data: 'second' })
    expect(isRequestCanceled(await first)).toBe(true)
  })

  it('method / 参数不同不会互相取消', async () => {
    const { instance, calls } = setup()

    const first = instance
      .get('/api/list', { params: { id: 1 } })
      .catch((error: unknown) => error)
    const second = instance
      .get('/api/list', { params: { id: 2 } })
      .catch((error: unknown) => error)
    const third = instance
      .post('/api/list', { id: 1 })
      .catch((error: unknown) => error)

    await tick()
    expect(calls).toHaveLength(3)
    expect(calls.map((call) => call.config.signal?.aborted)).toEqual([
      false,
      false,
      false,
    ])

    calls[0].resolve('first')
    calls[1].resolve('second')
    calls[2].resolve('third')

    await expect(first).resolves.toMatchObject({ data: 'first' })
    await expect(second).resolves.toMatchObject({ data: 'second' })
    await expect(third).resolves.toMatchObject({ data: 'third' })
  })

  it('上一个请求完成后，同参数请求不会被取消', async () => {
    const { instance, calls } = setup()

    const first = instance
      .get('/api/list', { params: { page: 1 } })
      .catch((error: unknown) => error)
    await tick()
    calls[0].resolve('first')
    await expect(first).resolves.toMatchObject({ data: 'first' })

    const second = instance
      .get('/api/list', { params: { page: 1 } })
      .catch((error: unknown) => error)
    await tick()

    expect(calls).toHaveLength(2)
    expect(calls[1].config.signal?.aborted).toBe(false)

    calls[1].resolve('second')
    await expect(second).resolves.toMatchObject({ data: 'second' })
  })

  it('相同 POST data 会取消上一个请求', async () => {
    const { instance, calls } = setup()

    const first = instance
      .post('/save', { value: 1 })
      .catch((error: unknown) => error)
    const second = instance
      .post('/save', { value: 1 })
      .catch((error: unknown) => error)

    await tick()
    expect(calls.length).toBeGreaterThanOrEqual(1)
    expect(isRequestCanceled(await first)).toBe(true)

    calls[calls.length - 1].resolve('saved')
    await expect(second).resolves.toMatchObject({ data: 'saved' })
  })

  it('保留调用方传入的 signal', async () => {
    const { instance } = setup()
    const controller = new AbortController()

    const request = instance
      .get('/api/list', { signal: controller.signal })
      .catch((error: unknown) => error)

    await tick()
    controller.abort()

    expect(isRequestCanceled(await request)).toBe(true)
  })
})
