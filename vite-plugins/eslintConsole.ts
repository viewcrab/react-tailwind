import path from 'node:path'

import { ESLint } from 'eslint'
import type { Plugin, ViteDevServer } from 'vite'

type LintResult = ESLint.LintResult

/**
 * 开发环境 ESLint 反馈：
 * - 启动时检查 src 下所有 TS/TSX；
 * - 文件新增 / 修改 / 删除时增量检查；
 * - 结果同时输出到终端和浏览器控制台（F12 Console）。
 *
 * 仅作用于 `vite dev`，不影响 build。
 */

const PLUGIN_NAME = 'eslint-console'
const REPORT_EVENT = 'eslint:report'
const REQUEST_EVENT = 'eslint:request'
const CLIENT_ID = 'virtual:eslint-console-client'
const RESOLVED_CLIENT_ID = `\0${CLIENT_ID}`
/** Vite dev server 中虚拟模块的 URL（\0 转义为 __x00__） */
const CLIENT_URL = `/@id/${RESOLVED_CLIENT_ID.replace('\0', '__x00__')}`
const LINT_GLOB = 'src/**/*.{ts,tsx}'

interface Diagnostic {
  file: string
  line: number
  column: number
  severity: 1 | 2
  message: string
  ruleId: string | null
}

const clientCode = `
const REPORT_EVENT = '${REPORT_EVENT}'
const REQUEST_EVENT = '${REQUEST_EVENT}'

if (import.meta.hot) {
  import.meta.hot.on(REPORT_EVENT, (payload) => {
    const diagnostics =
      payload && Array.isArray(payload.diagnostics) ? payload.diagnostics : []

    if (diagnostics.length === 0) {
      console.info(
        '%c[eslint]%c 未发现问题',
        'color:#16a34a;font-weight:bold',
        '',
      )
      return
    }

    const errors = diagnostics.filter((item) => item.severity === 2).length
    const warnings = diagnostics.length - errors

    console.groupCollapsed(
      '%c[eslint]%c ' + errors + ' 个错误，' + warnings + ' 个警告',
      'color:#dc2626;font-weight:bold',
      '',
    )

    diagnostics.forEach((item) => {
      const location = item.file + ':' + item.line + ':' + item.column
      const rule = item.ruleId ? ' (' + item.ruleId + ')' : ''
      const text = '[eslint] ' + location + ' ' + item.message + rule
      if (item.severity === 2) {
        console.error(text)
      } else {
        console.warn(text)
      }
    })

    console.groupEnd()
  })

  import.meta.hot.send(REQUEST_EVENT, {})
}
`

function toPosix(filePath: string): string {
  return filePath.split(path.sep).join('/')
}

function isLintable(file: string): boolean {
  const normalized = toPosix(file)
  if (!/\.(ts|tsx)$/.test(normalized)) {
    return false
  }
  return !/(^|\/)(node_modules|dist|dist-remote|coverage|@mf-types)\//.test(
    normalized,
  )
}

function createEslintRunner(server: ViteDevServer) {
  const root = server.config.root
  const logger = server.config.logger

  const eslint = new ESLint({
    cwd: root,
    cache: true,
    cacheLocation: path.join(root, 'node_modules/.cache/eslint-dev'),
  })

  /** 最近一次每个文件的检查结果，空结果表示已修复 */
  const resultsByFile = new Map<string, LintResult>()
  let pendingFiles = new Set<string>()
  let fullLintQueued = false
  let running = false

  const formatterPromise = eslint.loadFormatter('stylish')

  const toDisplayPath = (filePath: string) =>
    toPosix(path.relative(root, filePath))

  async function publish() {
    const results = [...resultsByFile.values()]
    const diagnostics: Diagnostic[] = []

    for (const result of results) {
      const file = toDisplayPath(result.filePath)
      for (const message of result.messages) {
        diagnostics.push({
          file,
          line: message.line ?? 0,
          column: message.column ?? 0,
          severity: message.severity === 2 ? 2 : 1,
          message: message.message,
          ruleId: message.ruleId ?? null,
        })
      }
    }

    diagnostics.sort(
      (a, b) =>
        a.file.localeCompare(b.file) || a.line - b.line || a.column - b.column,
    )

    // 终端输出
    try {
      const formatter = await formatterPromise
      const output = (await formatter.format(results)).trim()

      if (output) {
        const hasError = results.some((result) => result.errorCount > 0)
        if (hasError) {
          logger.error(output)
        } else {
          logger.warn(output)
        }
      } else {
        logger.info(`[${PLUGIN_NAME}] 未发现问题`)
      }
    } catch (error) {
      logger.error(
        `[${PLUGIN_NAME}] 格式化检查结果失败：${
          error instanceof Error ? error.message : String(error)
        }`,
      )
    }

    // 浏览器控制台（Vite 自定义 HMR 事件格式）
    server.ws.send({
      type: 'custom',
      event: REPORT_EVENT,
      data: { diagnostics },
    })
  }

  function applyResults(lintResults: LintResult[]) {
    for (const result of lintResults) {
      const key = toDisplayPath(result.filePath)
      if (result.messages.length > 0) {
        resultsByFile.set(key, result)
      } else {
        resultsByFile.delete(key)
      }
    }
  }

  async function processQueue() {
    if (running) {
      return
    }
    running = true

    try {
      while (pendingFiles.size > 0 || fullLintQueued) {
        const files = [...pendingFiles]
        pendingFiles = new Set()

        const runFull = fullLintQueued
        fullLintQueued = false

        const lintResults = await eslint.lintFiles(
          runFull ? [LINT_GLOB] : files,
        )
        applyResults(lintResults)
        await publish()
      }
    } catch (error) {
      logger.error(
        `[${PLUGIN_NAME}] ESLint 执行失败：${
          error instanceof Error ? error.message : String(error)
        }`,
      )
    } finally {
      running = false
    }
  }

  function scheduleFiles(files: string[]) {
    for (const file of files) {
      pendingFiles.add(file)
    }
    void processQueue()
  }

  function scheduleFullLint() {
    fullLintQueued = true
    void processQueue()
  }

  const onAdd = (file: string) => {
    if (isLintable(file)) {
      scheduleFiles([file])
    }
  }

  const onChange = (file: string) => {
    if (toPosix(file).endsWith('eslint.config.js')) {
      scheduleFullLint()
      return
    }
    if (isLintable(file)) {
      scheduleFiles([file])
    }
  }

  const onUnlink = (file: string) => {
    if (!isLintable(file)) {
      return
    }
    if (resultsByFile.delete(toDisplayPath(file))) {
      void publish()
    }
  }

  return {
    start() {
      server.watcher.on('add', onAdd)
      server.watcher.on('change', onChange)
      server.watcher.on('unlink', onUnlink)
      server.ws.on(REQUEST_EVENT, () => {
        void publish()
      })
      scheduleFullLint()
    },
  }
}

export default function eslintConsole(): Plugin {
  return {
    name: PLUGIN_NAME,
    apply: 'serve',
    resolveId(id) {
      if (id === CLIENT_ID) {
        return RESOLVED_CLIENT_ID
      }
    },
    load(id) {
      if (id === RESOLVED_CLIENT_ID) {
        return clientCode
      }
    },
    transformIndexHtml() {
      return [
        {
          tag: 'script',
          attrs: { type: 'module', src: CLIENT_URL },
          injectTo: 'head-prepend',
        },
      ]
    },
    configureServer(server) {
      // 单元测试也复用 Vite 配置，避免测试时额外做全量 lint
      if (process.env.VITEST) {
        return
      }
      createEslintRunner(server).start()
    },
  }
}
