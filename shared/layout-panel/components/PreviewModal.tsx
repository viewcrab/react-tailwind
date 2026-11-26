import { Modal } from 'antd'

import type { LayoutRegistry } from '../registry'
import type { LayoutNode } from '../types'
import LayoutPreview from './LayoutPreview'

interface PreviewModalProps {
  node: LayoutNode | null
  registry: LayoutRegistry
  onClose: () => void
}

/** 节点预览弹窗：以只读方式展示节点及其子树 */
export default function PreviewModal({
  node,
  registry,
  onClose,
}: PreviewModalProps) {
  const definition = node ? registry.get(node.type) : undefined

  return (
    <Modal
      open={Boolean(node)}
      onCancel={onClose}
      footer={null}
      width={760}
      title={definition ? `${definition.label} 预览` : '组件预览'}
      destroyOnHidden
    >
      {node ? <LayoutPreview node={node} registry={registry} /> : null}
    </Modal>
  )
}
