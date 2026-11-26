# shared/http —— axios 重复请求取消

`shared/http` 封装了一个 axios 实例：当相同请求再次发出时，自动取消上一个还没完成的请求，
只保留最新的一次。典型场景是搜索框输入、列表快速翻页 / 切换筛选条件。

```
method + baseURL + url + params + data  相同  →  取消上一个未完成的请求
```

- 参数对象的 key 顺序不同也视为相同（内部做稳定序列化）
- 所有 HTTP 方法（GET / POST / PUT / DELETE …）都会参与去重
- 去重按实例隔离：不同 axios 实例之间不会互相取消
- 被取消的请求以 axios `CanceledError` 拒绝，可用 `isRequestCanceled(error)` 忽略

---

## 1. 快速开始

```ts
import { http, isRequestCanceled } from '@shared/http'

async function fetchUsers(page: number, keyword: string) {
  try {
    const { data } = await http.get('/api/users', {
      params: { page, keyword },
    })
    return data
  } catch (error) {
    // 被同参数的新请求取消时，通常直接忽略即可
    if (isRequestCanceled(error)) {
      return null
    }
    throw error
  }
}
```

搜索框连续触发时：

```ts
fetchUsers(1, 'a') // 发出
fetchUsers(1, 'ab') // 参数不同，不会取消上一个
fetchUsers(1, 'ab') // 与上一条相同，上一条会被 abort，只保留这一条
```

---

## 2. 创建自己的实例

默认的 `http` 不包含 `baseURL` / 超时等配置，业务里更推荐按模块创建：

```ts
// shared/http/client.ts 或业务自己的 service 文件
import { createHttpClient } from '@shared/http'

export const api = createHttpClient({
  baseURL: '/api',
  timeout: 10_000,
  headers: { 'Content-Type': 'application/json' },
})
```

```ts
import { api } from './client'

const { data } = await api.get('/users', { params: { page: 1 } })
```

> `createHttpClient` 返回的就是普通的 `AxiosInstance`，可以继续追加自己的拦截器。

---

## 3. 给已有的 axios 实例安装

项目里已经有 axios 实例时，不需要重新创建：

```ts
import axios from 'axios'
import { installDedupeInterceptor } from '@shared/http'

export const api = axios.create({ baseURL: '/api' })

installDedupeInterceptor(api)
```

> 同一个实例重复安装会叠加拦截器，请确保只安装一次。

---

## 4. 在 React 组件中使用

```tsx
import { useEffect, useState } from 'react'

import { isRequestCanceled } from '@shared/http'
import { api } from '@/services/client'

interface User {
  id: number
  name: string
}

export function UserList({ page, keyword }: { page: number; keyword: string }) {
  const [users, setUsers] = useState<User[]>([])
  const [error, setError] = useState<unknown>(null)

  useEffect(() => {
    let disposed = false

    api
      .get<User[]>('/users', { params: { page, keyword } })
      .then(({ data }) => {
        if (!disposed) {
          setUsers(data)
        }
      })
      .catch((reason) => {
        // 被新请求取消是正常现象，不要提示错误
        if (!disposed && !isRequestCanceled(reason)) {
          setError(reason)
        }
      })

    return () => {
      disposed = true
    }
  }, [page, keyword])

  if (error) {
    return <div>加载失败</div>
  }

  return (
    <ul>
      {users.map((user) => (
        <li key={user.id}>{user.name}</li>
      ))}
    </ul>
  )
}
```

> 开发模式下 React StrictMode 会执行两次 effect，第一次请求会被第二次自动取消，
> 这是预期行为，不需要额外处理。

---

## 5. 与调用方自己的 AbortController 配合

拦截器会保留你传入的 `signal`，你主动 abort 时当前请求同样会被取消：

```ts
const controller = new AbortController()

api.get('/report', {
  params: { month: '2026-11' },
  signal: controller.signal,
})

// 页面卸载 / 用户点击取消时
controller.abort()
```

被取消后的结果同样用 `isRequestCanceled(error)` 判断。

---

## 6. 去重规则

### 6.1 参与比较的内容

| 字段 | 说明 |
| --- | --- |
| `method` | 统一转小写 |
| `baseURL` | 不同 baseURL 视为不同请求 |
| `url` | 请求路径 |
| `params` | 查询参数，对象 key 顺序不影响结果 |
| `data` | 请求体（POST / PUT 等） |

示例：

```ts
// 视为同一个请求 —— 参数顺序不同
api.get('/list', { params: { page: 1, size: 20 } })
api.get('/list', { params: { size: 20, page: 1 } })

// 视为不同请求
api.get('/list', { params: { page: 2 } })
api.post('/list', { page: 1 })
api.get('/other', { params: { page: 1 } })
```

### 6.2 特殊值处理

- `Date` → ISO 字符串
- `URLSearchParams` → 其字符串形式
- 循环引用 → 标记为 `[circular]`
- `FormData` / `Blob` / 其他非普通对象 → 按实例区分，**不会**被误判为同一个请求
- `undefined` / 函数 / `symbol` → 序列化为空字符串

### 6.3 不想参与去重

当前实现默认对所有请求生效。若某个请求必须并行发出，可以：

1. 使用一个**没有安装拦截器**的独立 axios 实例；
2. 或改用 `axios` 直接请求。

```ts
import axios from 'axios'

await axios.get('/api/parallel-task') // 不参与去重
```

---

## 7. 取消后的表现

- 请求 Promise 会 **reject**，错误类型是 axios 的 `CanceledError`
- `error.code === 'ERR_CANCELED'`，`isRequestCanceled(error) === true`
- 如果项目里有全局错误提示 / 上报拦截器，记得先过滤掉取消错误：

```ts
instance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!isRequestCanceled(error)) {
      // 这里再弹全局错误提示
    }
    return Promise.reject(error)
  },
)
```

---

## 8. API

| 导出 | 说明 |
| --- | --- |
| `http` | 已安装去重拦截器的默认 axios 实例 |
| `createHttpClient(config?)` | 创建带去重能力的 axios 实例 |
| `installDedupeInterceptor(instance)` | 给已有 axios 实例安装拦截器，返回该实例 |
| `isRequestCanceled(error)` | 判断错误是否来自请求取消 |
| `buildRequestKey(config)` | 生成请求去重 key（调试 / 单测用） |
| `stableStringify(value)` | 稳定序列化工具（调试 / 单测用） |

类型：

```ts
import type { AxiosInstance, AxiosRequestConfig } from 'axios'
```

---

## 9. 注意事项

- 被取消的请求是 **reject**，请务必 `catch`，否则控制台会出现未处理的 Promise rejection。
- 相同 key 只保留最新一个请求；快速连续 N 次请求时，前 N-1 个都会取消。
- 取消发生在请求发出前后都有可能：如果旧请求还没进入网络层就被取消，它不会真正打到后端。
- 去重记录在请求结束（成功 / 失败 / 取消）后自动清理，不会内存泄漏。
- 远程应用如需复用：`modules/remote/tsconfig.json` 的 `include` 需要显式包含
  `../../shared/http`，引用路径使用 `@root/shared/http`。
- 需要注意拦截器顺序：响应拦截器按**安装顺序**执行；请求拦截器默认按**安装的逆序**
  执行（axios 的 `synchronous` 模式除外），后安装的请求拦截器会先运行。
  如果另写了请求拦截器去设置 `config.signal`，注意与去重拦截器的先后关系。

---

## 10. 文件说明

| 文件 | 说明 |
| --- | --- |
| `index.ts` | 对外入口：`http` / `createHttpClient` 等 |
| `dedupe.ts` | 去重取消拦截器实现 |
| `requestKey.ts` | 稳定序列化与去重 key 生成 |
| `dedupe.test.ts` | 拦截器行为测试 |
| `requestKey.test.ts` | key 生成规则测试 |

运行测试：

```bash
npx vitest run shared/http --pool=vmThreads
```
