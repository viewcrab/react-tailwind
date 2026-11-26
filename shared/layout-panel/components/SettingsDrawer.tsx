import { Drawer, Typography } from 'antd'

import type {
  ApiDefinition,
  LayoutNode,
  LayoutNodeDefinition,
  SchemaField,
} from '../types'

interface SettingsDrawerProps {
  node: LayoutNode | null
  definition: LayoutNodeDefinition | undefined
  isRoot: boolean
  /** 根布局定义的接口，供子组件绑定点击事件 */
  apis?: ApiDefinition[]
  /** 根布局参数，供输入框等组件绑定 */
  params?: SchemaField[]
  /** 根布局变量，供组件绑定数据源（如 select 的选项） */
  variables?: SchemaField[]
  onChange: (id: string, patch: Record<string, unknown>) => void
  onClose: () => void
}

export default function SettingsDrawer({
  node,
  definition,
  isRoot,
  apis,
  params,
  variables,
  onChange,
  onClose,
}: SettingsDrawerProps) {
  const Settings = definition?.Settings
  const open = Boolean(node && definition)

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={definition ? `${definition.label} 属性` : '组件属性'}
      placement="right"
      width="min(360px, 100vw)"
      destroyOnHidden
    >
      {node && definition ? (
        Settings ? (
          <Settings
            node={node}
            isRoot={isRoot}
            apis={apis}
            params={params}
            variables={variables}
            onChange={(patch) => {
              onChange(node.id, patch)
            }}
          />
        ) : (
          <Typography.Text type="secondary">
            该组件暂无可配置属性。
          </Typography.Text>
        )
      ) : null}
    </Drawer>
  )
}
