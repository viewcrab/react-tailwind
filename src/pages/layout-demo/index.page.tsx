import { Button, Card, Select } from 'antd'
import { useState } from 'react'

import {
  LayoutPanel,
  clearLayout,
  createNode,
  defaultRegistry,
  flexDefinition,
  loadLayout,
  rootDefinition,
} from '@shared/layout-panel'
import type { LayoutNode } from '@shared/layout-panel'

const STORAGE_KEY = 'layout-demo'

/** 演示用初始树：根 row，左侧 column（内含一个 row），右侧空 column */
function createDemoLayout(): LayoutNode {
  const leftTop = createNode(flexDefinition, {
    direction: 'row',
    flex: 1,
    gap: 8,
    // 使用根变量插值；点击时依次触发两个根接口
    text: '{{title}}',
    onClickApis: ['loadTodo', 'loadPost'],
  })
  const leftBottom = createNode(flexDefinition, {
    direction: 'column',
    flex: 1,
    // 接口 loadTodo 的返回值会赋值给 todo，这里展示插值结果
    text: '{{todo}}',
  })
  const left = createNode(flexDefinition, { direction: 'column', flex: 2 })
  left.children = [leftTop, leftBottom]

  const right = createNode(flexDefinition, {
    direction: 'column',
    flex: 1,
    gap: 8,
  })

  const root = createNode(rootDefinition, {
    direction: 'row',
    gap: 12,
    params: [{ key: 'userId', value: '1' }],
    variables: [
      { key: 'title', value: '示例标题' },
      { key: 'todo', value: '' },
      { key: 'post', value: '' },
    ],
    apis: [
      {
        id: 'demo-todo',
        name: 'loadTodo',
        method: 'GET',
        url: 'https://jsonplaceholder.typicode.com/todos/{{userId}}',
        params: [],
        resultVariable: 'todo',
      },
      {
        id: 'demo-post',
        name: 'loadPost',
        method: 'GET',
        url: 'https://jsonplaceholder.typicode.com/posts/{{userId}}',
        params: [],
        resultVariable: 'post',
      },
    ],
  })
  root.children = [left, right]
  return root
}

export default function LayoutDemoPage() {
  const [version, setVersion] = useState(0)
  const [initialLayout, setInitialLayout] = useState<LayoutNode>(
    () => loadLayout(STORAGE_KEY, defaultRegistry) ?? createDemoLayout(),
  )
  const [preview, setPreview] = useState<LayoutNode>(initialLayout)

  const handleReset = () => {
    clearLayout(STORAGE_KEY)
    const next = createDemoLayout()
    setInitialLayout(next)
    setPreview(next)
    setVersion((current) => current + 1)
  }

  return (
    <div className="page container">
      <span className="badge">Layout Panel</span>
      <h1 className="section__title">自定义布局面板</h1>
      <p className="section__desc">
        悬浮任意组件框，右上角会出现工具条：齿轮编辑属性，眼睛预览，加号添加子节点，
        拖动手柄可排序或移入其他容器。根布局可定义参数、变量和 HTTP 接口，
        子组件可在「交互」中绑定点击触发；文字与接口支持 {'{{变量}}'} 插值。
        布局默认保存到 localStorage，刷新后自动恢复。
      </p>
      <Select
      defaultValue="lucy"
      style={{ width: 120 }}
      options={[
        { value: 'jack', label: 'Jack' },
        { value: 'lucy', label: 'Lucy' },
        { value: 'Yiminghe', label: 'yiminghe' },
        { value: 'disabled', label: 'Disabled', disabled: true },
      ]}
    />

      <Card
        title="Flex 布局编辑器"
        extra={<Button onClick={handleReset}>重置布局</Button>}
      >
        <LayoutPanel
          key={version}
          defaultValue={initialLayout}
          storageKey={STORAGE_KEY}
          showMeta
          onChange={setPreview}
        />
      </Card>

      <details style={{ marginTop: 'var(--space-6)' }}>
        <summary style={{ cursor: 'pointer', color: 'var(--color-text-secondary)' }}>
          查看当前布局 JSON
        </summary>
        <pre
          className="code-block"
          style={{ marginTop: 'var(--space-3)', maxHeight: 360, overflow: 'auto' }}
        >
          {JSON.stringify(preview, null, 2)}
        </pre>
      </details>
    </div>
  )
}
