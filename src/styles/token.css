/**
 * ============================================================
 * 设计令牌（Design Tokens）
 * ============================================================
 * 项目中所有通用的颜色、间距、圆角、字体、阴影等值都定义在这里。
 * 业务样式请通过 var(--xxx) 引用，不要写死数值，方便统一换肤。
 *
 * 主题切换：
 *   <html data-theme="light"> 或 <html data-theme="dark">
 *   由 src/theme/theme.ts 在运行时设置。
 *
 * 新增品牌色：修改下方品牌色阶即可，语义色会自动跟随。
 */

:root {
  color-scheme: light;

  /* ---------- 品牌色阶（Brand） ---------- */
  --color-brand-50: #eff6ff;
  --color-brand-100: #dbeafe;
  --color-brand-200: #bfdbfe;
  --color-brand-500: #3b82f6;
  --color-brand-600: #2563eb;
  --color-brand-700: #1d4ed8;
  --color-brand-800: #1e40af;

  /* ---------- 语义颜色（浅色主题默认值） ---------- */
  --color-bg: #f3f5f9;
  --color-surface: #ffffff;
  --color-surface-muted: #f8fafc;
  --color-surface-hover: #eef2f7;

  --color-text: #0f172a;
  --color-text-secondary: #475569;
  --color-text-tertiary: #94a3b8;

  --color-border: #e2e8f0;
  --color-border-strong: #cbd5e1;

  --color-primary: var(--color-brand-600);
  --color-primary-hover: var(--color-brand-700);
  --color-primary-active: var(--color-brand-800);
  --color-primary-soft: var(--color-brand-50);
  --color-on-primary: #ffffff;

  --color-success: #16a34a;
  --color-success-soft: #ecfdf5;
  --color-warning: #d97706;
  --color-warning-soft: #fffbeb;
  --color-danger: #dc2626;
  --color-danger-soft: #fef2f2;

  --color-focus-ring: #93c5fd;

  --color-code-bg: #0f172a;
  --color-code-text: #e2e8f0;

  /* ---------- 装饰性渐变 ---------- */
  --gradient-hero: radial-gradient(
      1200px 420px at 8% -12%,
      var(--color-brand-100),
      transparent 62%
    ),
    radial-gradient(900px 420px at 100% 0%, #ede9fe, transparent 58%);

  /* ---------- 字体 ---------- */
  --font-sans:
    'Inter', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', system-ui,
    -apple-system, 'Segoe UI', sans-serif;
  --font-mono:
    'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Consolas,
    monospace;

  /* 字号 */
  --text-xs: 0.75rem;
  --text-sm: 0.875rem;
  --text-base: 1rem;
  --text-lg: 1.125rem;
  --text-xl: 1.25rem;
  --text-2xl: 1.5rem;
  --text-3xl: 1.875rem;
  --text-4xl: 2.25rem;

  /* 行高 */
  --leading-tight: 1.2;
  --leading-normal: 1.6;
  --leading-relaxed: 1.75;

  /* 字重 */
  --weight-regular: 400;
  --weight-medium: 500;
  --weight-semibold: 600;
  --weight-bold: 700;

  /* ---------- 间距（4px 基准） ---------- */
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 0.75rem;
  --space-4: 1rem;
  --space-5: 1.25rem;
  --space-6: 1.5rem;
  --space-8: 2rem;
  --space-10: 2.5rem;
  --space-12: 3rem;
  --space-16: 4rem;
  --space-20: 5rem;

  /* ---------- 圆角 ---------- */
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 16px;
  --radius-xl: 24px;
  --radius-full: 9999px;

  /* ---------- 阴影 ---------- */
  --shadow-sm: 0 1px 2px rgb(15 23 42 / 0.06);
  --shadow-md:
    0 4px 12px -2px rgb(15 23 42 / 0.1), 0 2px 4px -2px rgb(15 23 42 / 0.06);
  --shadow-lg: 0 12px 32px -8px rgb(15 23 42 / 0.18);

  /* ---------- 布局 ---------- */
  --container-max: 1120px;
  --header-height: 64px;

  /* ---------- 动效 ---------- */
  --duration-fast: 120ms;
  --duration-normal: 200ms;
  --duration-slow: 320ms;
  --ease-standard: cubic-bezier(0.2, 0.8, 0.2, 1);
}

/* ============================================================
 * 深色主题：只覆盖语义色，布局 / 间距等令牌保持不变
 * ============================================================ */
[data-theme='dark'] {
  color-scheme: dark;

  --color-bg: #0b1120;
  --color-surface: #111a2e;
  --color-surface-muted: #0f172a;
  --color-surface-hover: #1b2740;

  --color-text: #e2e8f0;
  --color-text-secondary: #94a3b8;
  --color-text-tertiary: #64748b;

  --color-border: #1e293b;
  --color-border-strong: #334155;

  --color-primary: #60a5fa;
  --color-primary-hover: #93c5fd;
  --color-primary-active: #bfdbfe;
  --color-primary-soft: rgb(96 165 250 / 0.14);
  --color-on-primary: #0b1120;

  --color-success: #4ade80;
  --color-success-soft: rgb(74 222 128 / 0.12);
  --color-warning: #fbbf24;
  --color-warning-soft: rgb(251 191 36 / 0.12);
  --color-danger: #f87171;
  --color-danger-soft: rgb(248 113 113 / 0.12);

  --color-focus-ring: rgb(96 165 250 / 0.55);

  --color-code-bg: #020617;
  --color-code-text: #cbd5e1;

  --gradient-hero: radial-gradient(
      1200px 420px at 8% -12%,
      rgb(37 99 235 / 0.22),
      transparent 62%
    ),
    radial-gradient(900px 420px at 100% 0%, rgb(124 58 237 / 0.16), transparent 58%);

  --shadow-sm: 0 1px 2px rgb(0 0 0 / 0.4);
  --shadow-md: 0 6px 16px -4px rgb(0 0 0 / 0.55);
  --shadow-lg: 0 16px 40px -12px rgb(0 0 0 / 0.7);
}
