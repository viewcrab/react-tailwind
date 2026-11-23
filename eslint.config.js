import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import { defineConfig } from 'eslint/config';
import checkFile from 'eslint-plugin-check-file';
export default defineConfig([
  { ignores: ['dist', 'coverage', 'node_modules'] },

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
        // 如果需要类型检查规则，可以在这里配置
        project: './tsconfig.json',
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
    // 精准匹配所有的 .page.tsx 文件
    files: ['**/*.page.tsx'],
    plugins: {
      'check-file': checkFile,
    },
    rules: {
      'check-file/filename-naming-convention': [
        'error',
        {
          // 正则解释：
          // ^[a-z0-9]  : 必须以 小写字母 或 数字 开头
          // [a-z0-9-]* : 中间可以包含 小写字母、数字 或 短横线
          // [a-z0-9]$  : 必须以 小写字母 或 数字 结尾（防止以短横线结尾）
          '**/*.page.tsx': '^[a-z0-9][a-z0-9.\\[\\]-]*[a-z0-9]$'
        }
      ]
    }
  }
]);