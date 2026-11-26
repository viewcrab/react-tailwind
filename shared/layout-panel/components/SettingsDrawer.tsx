import { Drawer, Typography } from 'antd'

import type { LayoutNode, LayoutNodeDefinition } from '../types'

interface SettingsDrawerProps {
  node: LayoutNode | null
  definition: LayoutNodeDefinition | undefined
  isRoot: boolean
  onChange: (id: string, patch: Record<string, unknown>) => void
  onClose: () => void
}

export default function SettingsDrawer({
  node,
  definition,
  isRoot,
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
