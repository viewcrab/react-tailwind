import { useState, type CSSProperties } from 'react'

const cardStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
  padding: '24px',
  borderRadius: '16px',
  border: '1px solid var(--color-border, #e2e8f0)',
  background: 'var(--color-surface, #ffffff)',
  color: 'var(--color-text, #0f172a)',
  boxShadow: 'var(--shadow-sm, 0 1px 2px rgb(15 23 42 / 0.06))',
}

const badgeStyle: CSSProperties = {
  alignSelf: 'flex-start',
  padding: '4px 12px',
  borderRadius: '9999px',
  background: 'var(--color-primary-soft, #eff6ff)',
  color: 'var(--color-primary, #2563eb)',
  fontSize: '12px',
  fontWeight: 600,
}

const buttonStyle: CSSProperties = {
  alignSelf: 'flex-start',
  padding: '8px 16px',
  border: 'none',
  borderRadius: '10px',
  background: 'var(--color-primary, #2563eb)',
  color: 'var(--color-on-primary, #ffffff)',
  fontWeight: 600,
  cursor: 'pointer',
}

const mutedStyle: CSSProperties = {
  color: 'var(--color-text-secondary, #475569)',
  fontSize: '14px',
  lineHeight: 1.6,
}

/** 由 remoteApp 暴露给宿主的组件 */
export default function RemoteWidget() {
  const [count, setCount] = useState(0)

  return (
    <section style={cardStyle} data-testid="remote-widget">
      <span style={badgeStyle}>remoteApp</span>
      <h3 style={{ margin: 0, fontSize: '20px' }}>远程组件 RemoteWidget</h3>
      <p style={mutedStyle}>
        这个组件由独立的 remoteApp（端口 5001）通过 Module Federation
        暴露，宿主在运行时按需加载，并与宿主共享 React 实例。
      </p>
      <button
        type="button"
        style={buttonStyle}
        onClick={() => setCount((value) => value + 1)}
      >
        点击次数：{count}
      </button>
    </section>
  )
}
