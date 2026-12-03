import { fileURLToPath, URL } from 'node:url'

import { federation } from '@module-federation/vite'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

import eslintConsole from './vite-plugins/eslintConsole.ts'

/**
 * 远程应用入口：
 * - MF_REMOTE_ENTRY 优先（部署到不同域名时使用）
 * - REMOTE_PORT 与远程应用自定义端口保持一致（如 REMOTE_PORT=5004 npm run dev:all）
 */
const REMOTE_ENTRY =
  process.env.MF_REMOTE_ENTRY ??
  `http://127.0.0.1:${process.env.REMOTE_PORT ?? '5001'}/remoteEntry.js`

const federationPlugin = federation({
  name: 'host',
  remotes: {
    remoteApp: {
      type: 'module',
      name: 'remoteApp',
      entry: REMOTE_ENTRY,
    },
  },
  shared: {
    react: { singleton: true },
    'react-dom': { singleton: true },
    'react-router-dom': { singleton: true },
  },
  // 远程模块类型由 src/types/federation.d.ts 手写声明，无需自动下载
  dts: false,
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    eslintConsole(),
    // 单元测试不需要 Module Federation，避免额外初始化
    ...(process.env.VITEST ? [] : [federationPlugin]),
  ],
  resolve: {
    alias: {
      // 使用 @ 指向 src，配置见 tsconfig.app.json 的 paths
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@shared': fileURLToPath(new URL('./shared', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    // RAG 页面默认通过 /rag-api 访问 py/app.py，避免本地开发跨域
    proxy: {
      '/rag-api': {
        target: process.env.RAG_API_TARGET ?? 'http://127.0.0.1:8000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/rag-api/, ''),
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: [
      'src/**/*.{test,spec}.{ts,tsx}',
      'shared/**/*.{test,spec}.{ts,tsx}',
    ],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}', 'shared/**/*.{ts,tsx}'],
      exclude: [
        'src/**/*.{test,spec}.{ts,tsx}',
        'src/test/**',
        'src/main.tsx',
        'src/vite-env.d.ts',
      ],
    },
  },
})
