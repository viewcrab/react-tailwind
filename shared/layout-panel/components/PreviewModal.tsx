import { Modal } from 'antd'
import { useEffect, useMemo, useRef, useState } from 'react'

import { parseApiResponse, readResponseField, triggerRootApi } from '../api'
import type { ApiExecutor } from '../api'
import type { VariableScope } from '../expression'
import type { LayoutRegistry } from '../registry'
import { buildScope, getRootApis } from '../rootConfig'
import type { LayoutNode } from '../types'
import LayoutPreview from './LayoutPreview'

interface PreviewModalProps {
  node: LayoutNode | null
  /** 根节点：接口 / 参数 / 变量来源 */
  root: LayoutNode
  registry: LayoutRegistry
  /** 外部参数，覆盖根节点参数默认值 */
  runtimeParams?: Record<string, string>
  executor?: ApiExecutor
  onClose: () => void
}

interface Status {
  state: 'idle' | 'loading' | 'success' | 'error'
  message?: string
}

function formatResult(value: unknown): string {
  if (value === undefined || value === null) {
    return '（空）'
  }
  try {
    const text = typeof value === 'string' ? value : JSON.stringify(value)
    return text.length > 120 ? `${text.slice(0, 120)}…` : text
  } catch {
    return String(value)
  }
}

/** 接口返回值写入变量时统一转成字符串 */
function toScopeValue(value: unknown): string {
  if (value === undefined || value === null) {
    return ''
  }
  if (typeof value === 'string') {
    return value
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value)
  }
  try {
    return JSON.stringify(value)
  } catch {
    return String(value)
  }
}

/** 节点预览弹窗：只读展示节点及其子树，绑定了接口的组件可点击触发请求 */
export default function PreviewModal({
  node,
  root,
  registry,
  runtimeParams,
  executor,
  onClose,
}: PreviewModalProps) {
  const definition = node ? registry.get(node.type) : undefined
  const baseScope = useMemo(
    () => buildScope(root, runtimeParams),
    [root, runtimeParams],
  )
  // 运行时变量：接口返回值 / 输入框写回，覆盖同名的基础变量
  const [runtimeScope, setRuntimeScope] = useState<VariableScope>({})
  const scope = useMemo(
    () => ({ ...baseScope, ...runtimeScope }),
    [baseScope, runtimeScope],
  )
  const [status, setStatus] = useState<Status>({ state: 'idle' })
  /** 自动执行接口的去重标记：每个节点每次进入预览只执行一次 */
  const autoRunNodeRef = useRef<string | null>(null)

  useEffect(() => {
    setStatus({ state: 'idle' })
    setRuntimeScope({})
  }, [node])

  /** 输入框写回运行时参数，驱动插值实时更新 */
  const handleParamChange = (name: string, value: string) => {
    setRuntimeScope((current) => ({ ...current, [name]: value }))
  }

  const handleTrigger = (names: string[], scopePatch?: VariableScope) => {
    if (names.length === 0) {
      return Promise.resolve()
    }

    setStatus({
      state: 'loading',
      message: `正在调用接口：${names.join('、')}…`,
    })

    const effectiveScope = scopePatch
      ? { ...runtimeScope, ...scopePatch }
      : runtimeScope
    const apis = getRootApis(root)
    return Promise.allSettled(
      names.map((name) =>
        triggerRootApi(
          root,
          name,
          runtimeParams,
          executor,
          effectiveScope,
        ),
      ),
    ).then((results) => {
      const assignments: VariableScope = {}
      const lines = results.map((result, index) => {
        const name = names[index]
        const api = apis.find((item) => item.name === name)
        const mappings =
          api?.resultMappings?.filter(
            (mapping) => mapping.field.length > 0 && mapping.variable.length > 0,
          ) ?? []

        if (result.status === 'rejected') {
          return {
            name,
            targets: mappings.map((mapping) => mapping.variable),
            ok: false,
            message:
              result.reason instanceof Error
                ? result.reason.message
                : String(result.reason),
          }
        }

        // 未配置字段映射时保持旧行为：整个返回值赋给 resultVariable
        if (mappings.length === 0) {
          const variable = api?.resultVariable
          if (variable) {
            assignments[variable] = toScopeValue(result.value)
          }
          return {
            name,
            targets: variable ? [variable] : [],
            ok: true,
            message: formatResult(result.value),
          }
        }

        const parsed = parseApiResponse(result.value)
        const targets = mappings.map((mapping) => mapping.variable)

        // code 不是 0 / 200：不赋值，展示 msg 作为错误原因
        if (!parsed.ok) {
          return {
            name,
            targets,
            ok: false,
            message:
              parsed.msg ||
              (parsed.code === undefined
                ? '响应不是带 code 的 JSON'
                : `code=${parsed.code}`),
          }
        }

        for (const mapping of mappings) {
          assignments[mapping.variable] = toScopeValue(
            readResponseField(parsed.payload, mapping.field),
          )
        }

        return {
          name,
          targets,
          ok: true,
          message: [`code=${parsed.code}`, parsed.msg]
            .filter(Boolean)
            .join('，'),
        }
      })

      if (Object.keys(assignments).length > 0) {
        setRuntimeScope((current) => ({ ...current, ...assignments }))
      }

      const describe = (line: (typeof lines)[number]) =>
        `${line.name}${
          line.targets.length > 0 ? ` → ${line.targets.join('、')}` : ''
        }：${line.message}`

      const failed = lines.filter((line) => !line.ok)
      if (failed.length === 0) {
        setStatus({
          state: 'success',
          message: `接口调用成功：${lines.map(describe).join('；')}`,
        })
        return
      }

      const succeeded = lines.length - failed.length
      setStatus({
        state: 'error',
        message: `接口调用失败：${failed
          .map(describe)
          .join('；')}${succeeded > 0 ? `；另有 ${succeeded} 个成功` : ''}`,
      })
    })
  }

  // 进入时自动执行标记了 autoRun 的接口
  useEffect(() => {
    if (!node) {
      autoRunNodeRef.current = null
      return
    }
    if (autoRunNodeRef.current === node.id) {
      return
    }

    const names = getRootApis(root)
      .filter((api) => api.autoRun === true)
      .map((api) => api.name.trim())
      .filter((name) => name.length > 0)
    if (names.length === 0) {
      return
    }

    autoRunNodeRef.current = node.id
    void handleTrigger(names)
    // 仅在进入预览 / 根配置变化时检查；运行时参数变化不重复自动执行
  }, [node, root])

  return (
    <Modal
      open={Boolean(node)}
      onCancel={onClose}
      footer={null}
      width={760}
      title={definition ? `${definition.label} 预览` : '组件预览'}
      destroyOnHidden
    >
      {node ? (
        <>
          <LayoutPreview
            node={node}
            registry={registry}
            scope={scope}
            onTriggerApis={handleTrigger}
            onParamChange={handleParamChange}
          />

          {status.state !== 'idle' ? (
            <div
              className={`lnp-preview__status lnp-preview__status--${status.state}`}
              role="status"
            >
              {status.message}
            </div>
          ) : null}
        </>
      ) : null}
    </Modal>
  )
}
