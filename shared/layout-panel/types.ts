import type { ComponentType, CSSProperties, ReactNode } from 'react'

/** 节点 props 的统一擦除类型（异构树在运行时共用这一层） */
export type LayoutNodeProps = Record<string, unknown>

/**
 * 布局树节点。
 * - `type` 对应注册表中的组件类型（v1 为 `flex`）；
 * - `props` 由各组件定义自行解释；
 * - `children` 为异构子树，保留统一类型。
 */
export interface LayoutNode<P extends object = LayoutNodeProps> {
  id: string
  type: string
  props: P
  children: LayoutNode[]
}

/** 渲染节点时的通用上下文 */
export interface LayoutNodeContext {
  isRoot: boolean
  /** 父节点（根节点为 null / undefined），用于按父级主轴计算尺寸 */
  parent?: LayoutNode | null
}

/** 组件定义里 render 收到的上下文 */
export interface LayoutNodeRenderContext<P extends object>
  extends LayoutNodeContext {
  node: LayoutNode<P>
  children: ReactNode
  /** 预览渲染时为 true，可据此隐藏仅编辑器需要的提示（如空容器占位） */
  preview?: boolean
}

/** 属性表单收到的上下文 */
export interface SettingsProps<P extends object> {
  node: LayoutNode<P>
  isRoot: boolean
  onChange: (patch: Partial<P>) => void
}

/**
 * 布局组件定义：新增组件类型只需实现该接口并注册。
 *
 * 注意：`props` 使用 type alias（如 FlexProps）而不是 interface，
 * 这样可隐式索引为 `Record<string, unknown>`，便于注册表统一擦除类型。
 */
export interface LayoutNodeDefinition<P extends object = LayoutNodeProps> {
  /** 注册表中的唯一类型标识 */
  type: string
  /** 展示名称（抽屉标题、角标） */
  label: string
  /** 是否允许添加子节点 */
  canHaveChildren: boolean
  /** 新建节点时的默认 props */
  defaultProps: P
  /** 节点外层布局样式（flex 方向、flex-grow 等） */
  style?: (node: LayoutNode<P>, context: LayoutNodeContext) => CSSProperties
  /** 节点内部内容；容器通常在此渲染 children 与空态占位 */
  render?: (context: LayoutNodeRenderContext<P>) => ReactNode
  /** 属性设置表单 */
  Settings?: ComponentType<SettingsProps<P>>
  /** 从持久化 / 外部数据恢复时校正 props */
  normalizeProps?: (raw: Record<string, unknown>) => P
  /** 拖拽落点计算使用的方向（默认 vertical） */
  dropOrientation?: (node: LayoutNode<P>) => 'horizontal' | 'vertical'
}

/* ---------- flex 组件 ---------- */

export type FlexDirection = 'row' | 'column' | 'none'

export type FlexAlign =
  | 'flex-start'
  | 'center'
  | 'flex-end'
  | 'stretch'
  | 'baseline'

export type FlexJustify =
  | 'flex-start'
  | 'center'
  | 'flex-end'
  | 'space-between'
  | 'space-around'
  | 'space-evenly'

export type FlexProps = {
  /** row / column 启用 flex；none 表示不使用 flex（块级） */
  direction: FlexDirection
  /** 作为父容器 flex item 时的 flex-grow 值 */
  flex: number
  /** 子节点间距（px） */
  gap: number

  /* 以下属性默认都不设置（undefined = 使用浏览器默认 / 不应用） */

  /** 背景色（CSS 颜色字符串） */
  background?: string
  /** 容器内直接显示的文字 */
  text?: string
  /** 文字颜色（CSS 颜色字符串） */
  textColor?: string
  /** 字号（px） */
  fontSize?: number
  /** 宽度（px） */
  width?: number
  /** 高度（px） */
  height?: number
  /** 交叉轴对齐（align-items） */
  alignItems?: FlexAlign
  /** 主轴对齐（justify-content） */
  justifyContent?: FlexJustify
}

/* ---------- 拖拽 ---------- */

export type DropPosition = 'before' | 'after' | 'inside'

export interface DropTarget {
  id: string
  position: DropPosition
}
