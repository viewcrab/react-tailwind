import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import { defineConfig } from 'eslint/config';
import localFilenameCheck from './eslint-plugins/local-filename-check.js';
export default defineConfig([
  {
    ignores: [
      'dist',
      '**/dist-remote',
      '**/dist-ssr',
      '@mf-types',
      'coverage',
      '**/node_modules',
    ],
  },

  // 基础推荐配置直接放入数组
  js.configs.recommended,
  ...tseslint.configs.recommended,

  // 自定义配置块，languageOptions 正常书写
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.node
      },
      parserOptions: {
        // 根 tsconfig.json 使用 project references，不支持 project: './tsconfig.json'
        // projectService 会自动为每个文件匹配 tsconfig.app.json / tsconfig.node.json
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      }
    },
    rules: {
      // 你的自定义规则
      '@typescript-eslint/no-explicit-any': 'warn',
    }
  },
  // 3. 你的自定义插件配置（直接作为一个对象项放入数组）
  {
    files: ['**/*.page.tsx'],
    plugins: {
      'local-check': localFilenameCheck, // 注册插件命名空间
    },
    rules: {
      // 使用插件中的 check-filename 规则
      'local-check/check-filename': [
        'error',
        {
          // 你的自定义正则：只能以 [ 或 a-z 开头，包含小写字母、数字、. - []
          pattern: '^[a-z\\[_][a-z0-9.\\-\\[\\]_]*\\.page\\.tsx$'
        }
      ]
    }
  }
]);