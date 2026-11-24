import { fileURLToPath, URL } from 'node:url'

import { federation } from '@module-federation/vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

const DEFAULT_REMOTE_PORT = 5001

function parsePort(value: string | undefined): number | undefined {
  if (!value) {
    return undefined
  }
  const port = Number(value)
  return Number.isInteger(port) && port > 0 && port <= 65535 ? port : undefined
}

/** 读取 CLI 参数：--port 5002 或 --port=5002 */
function readCliPort(): number | undefined {
  const args = process.argv
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index]
    if (arg === '--port') {
      const port = parsePort(args[index + 1])
      if (port) {
        return port
      }
    }
    if (arg.startsWith('--port=')) {
      const port = parsePort(arg.slice('--port='.length))
      if (port) {
        return port
      }
    }
  }
  return undefined
}

/**
 * 端口优先级：CLI 参数 > npm 参数（npm_config_port）> REMOTE_PORT 环境变量 > 默认 5001。
 * 同时用于 dev / preview 的端口和 Module Federation 的 origin。
 */
const REMOTE_PORT =
  readCliPort() ??
  parsePort(process.env.npm_config_port) ??
  parsePort(process.env.REMOTE_PORT) ??
  DEFAULT_REMOTE_PORT

/**
 * 远程应用（remoteApp）的独立 Vite 配置。
 *
 *   npm run dev:remote                        # 默认 http://127.0.0.1:5001
 *   npm run dev:remote -- --port 5002         # 指定端口
 *   npm run dev:remote --port 5002            # 指定端口（npm 参数）
 *   REMOTE_PORT=5002 npm run dev:remote       # 通过环境变量
 *   npm run build:remote                      # 产物输出到 dist-remote/
 *   npm run preview:remote [-- --port 5002]   # 预览构建产物
 *
 * 远程端口变化时，宿主需要通过 MF_REMOTE_ENTRY 指向新的 remoteEntry 地址。
 */
export default defineConfig({
  root: 'modules/remote',
  plugins: [
    react(),
    tailwindcss(),
    federation({
      name: 'remoteApp',
      filename: 'remoteEntry.js',
      exposes: {
        './RemoteWidget': './src/RemoteWidget.tsx',
        './RemoteRoutes': './src/RemoteRoutes.tsx',
      },
      shared: {
        react: { singleton: true },
        'react-dom': { singleton: true },
        // 嵌入宿主时需要与宿主共用同一个 Router 上下文
        'react-router-dom': { singleton: true },
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./modules/remote/src', import.meta.url)),
      '@parent': fileURLToPath(new URL('./src', import.meta.url)),
      '@root': fileURLToPath(new URL('./', import.meta.url)),
    },
  },
  // 与宿主共用根目录的 node_modules/.vite 会导致 MF 虚拟模块缓存互相污染
  cacheDir: 'node_modules/.vite',
  server: {
    host: '127.0.0.1',
    port: REMOTE_PORT,
    strictPort: true,
    origin: `http://127.0.0.1:${REMOTE_PORT}`,
    cors: true,
  },
  preview: {
    host: '127.0.0.1',
    port: REMOTE_PORT,
    strictPort: true,
  },
  build: {
    target: 'chrome89',
    outDir: './dist-remote',
    emptyOutDir: true,
  },
})
