import type { ComponentType, CSSProperties, ReactNode } from 'react'

import type { OperationColor } from '../components/list-table/types'
import type { VariableScope } from './expression'

/** 节点 props 的统一擦除类型（异构树在运行时共用这一层） */
export type LayoutNodeProps = Record<string, unknown>

/** 拖拽调整尺寸的方向：仅宽 / 仅高 / 宽高 */
export type ResizeMode = 'width' | 'height' | 'both'

/** 宽高单位 */
export type SizeUnit = 'px' | '%' | 'vw' | 'vh' | 'rem' | 'em'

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

/** 运行时触发根接口（点击 / 输入变化）；返回 Promise 时调用方可等待完成 */
export type TriggerApisHandler = (
  names: string[],
  scopePatch?: VariableScope,
) => Promise<unknown> | void

/** 渲染节点时的通用上下文 */
export interface LayoutNodeContext {
  isRoot: boolean
  /** 父节点（根节点为 null / undefined），用于按父级主轴计算尺寸 */
  parent?: LayoutNode | null
  /** 根作用域（参数 + 变量），用于 {{var}} 插值 */
  scope?: VariableScope
}

/** 组件定义里 render 收到的上下文 */
export interface LayoutNodeRenderContext<P extends object>
  extends LayoutNodeContext {
  node: LayoutNode<P>
  children: ReactNode
  /** 预览渲染时为 true，可据此隐藏仅编辑器需要的提示（如空容器占位） */
  preview?: boolean
  /** 输入类组件写回根参数：name 为参数名，value 为已处理的值 */
  onParamChange?: (name: string, value: string) => void
  /** 运行时依次调用根接口；scopePatch 用于覆盖本次请求使用的参数 */
  onTriggerApis?: TriggerApisHandler
}

/** 属性表单收到的上下文 */
export interface SettingsProps<P extends object> {
  node: LayoutNode<P>
  isRoot: boolean
  onChange: (patch: Partial<P>) => void
  /** 根布局定义的 HTTP 接口，供子组件绑定点击事件 */
  apis?: ApiDefinition[]
  /** 根布局参数，供输入框等组件绑定 */
  params?: SchemaField[]
  /** 根布局变量，供组件绑定数据源（如 select 的选项） */
  variables?: SchemaField[]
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
  /** 是否允许在编辑器中拖动改变宽 / 高（写回 width / height props） */
  resizable?: ResizeMode
  /**
   * 是否由预览层统一处理 onClickApis 点击绑定（默认 true）。
   * 组件自身处理点击时（如 button）设为 false，避免重复触发。
   */
  clickBinding?: boolean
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

/** CSS overflow 值 */
export type OverflowValue =
  | 'visible'
  | 'hidden'
  | 'scroll'
  | 'auto'
  | 'clip'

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
  /** 字号 */
  fontSize?: number
  /** 字号单位，默认 px */
  fontSizeUnit?: SizeUnit
  /** 宽度 */
  width?: number
  /** 宽度单位，默认 px */
  widthUnit?: SizeUnit
  /** 高度 */
  height?: number
  /** 高度单位，默认 px */
  heightUnit?: SizeUnit
  /** 交叉轴对齐（align-items） */
  alignItems?: FlexAlign
  /** 主轴对齐（justify-content） */
  justifyContent?: FlexJustify
  /** 横向溢出（overflow-x） */
  overflowX?: OverflowValue
  /** 纵向溢出（overflow-y） */
  overflowY?: OverflowValue
  /** 点击时依次调用的根接口名称列表（在预览中生效） */
  onClickApis?: string[]
}

/* ---------- input 组件 ---------- */

export type InputType = 'text' | 'number' | 'password'

export type InputProps = {
  /** 绑定的根参数名；留空则为本地输入 */
  binding?: string
  placeholder?: string
  inputType?: InputType
  /** 宽度，不设置时撑满可用空间 */
  width?: number
  /** 宽度单位，默认 px */
  widthUnit?: SizeUnit
  /** 内容变化时依次调用的根接口名称列表（预览中生效） */
  onChangeApis?: string[]
}

/* ---------- button 组件 ---------- */

export type ButtonType = 'primary' | 'default' | 'dashed' | 'link' | 'text'

export type ButtonProps = {
  /** 按钮文字，支持 {{var}} 插值 */
  text?: string
  buttonType?: ButtonType
  /** 文字大小 */
  fontSize?: number
  /** 文字大小单位，默认 px */
  fontSizeUnit?: SizeUnit
  /** 宽度，不设置时按内容自适应 */
  width?: number
  /** 宽度单位，默认 px */
  widthUnit?: SizeUnit
  /** 高度，不设置时按内容自适应 */
  height?: number
  /** 高度单位，默认 px */
  heightUnit?: SizeUnit
  /** 点击时依次调用的根接口名称列表（预览中生效） */
  onClickApis?: string[]
}

/* ---------- select 组件 ---------- */

/** 下拉选项：与绑定变量中的 JSON 数据结构一致 */
export interface SelectOption {
  label: string
  value: string
}

export type SelectOptionsSource = 'static' | 'variable'

export type SelectProps = {
  /** 绑定的根参数名；选择后写回 */
  binding?: string
  /** 是否多选；多选时参数值用英文逗号拼接 */
  multiple?: boolean
  /** 选项来源：静态编辑 / 绑定变量 */
  optionsSource: SelectOptionsSource
  /** 静态选项：[{ label, value }] */
  options?: SelectOption[]
  /** 绑定根变量名；变量值需为 [{ label, value }] 的 JSON 字符串 */
  optionsVariable?: string
  /** 必填时不允许清除 */
  required?: boolean
  placeholder?: string
  /** 宽度，不设置时撑满可用空间 */
  width?: number
  /** 宽度单位，默认 px */
  widthUnit?: SizeUnit
  /** 高度，不设置时使用默认高度 */
  height?: number
  /** 高度单位，默认 px */
  heightUnit?: SizeUnit
  /** 内容变化时依次调用的根接口名称列表（预览中生效） */
  onChangeApis?: string[]
}

/* ---------- datePicker 组件 ---------- */

export type DatePickerType =
  | 'date'
  | 'datetime'
  | 'dateRange'
  | 'datetimeRange'

export type DatePickerProps = {
  /** 选择器类型：单个日期 / 日期时间 / 日期区间 / 日期时间区间 */
  pickerType: DatePickerType
  /** 单个日期绑定的根参数名 */
  binding?: string
  /** 日期区间：开始参数名 */
  startBinding?: string
  /** 日期区间：结束参数名 */
  endBinding?: string
  /** 默认区间开始偏移（天）：-1 = 昨天，0 = 今天 */
  defaultRangeStart?: number
  /** 默认区间结束偏移（天）：1 = 明天，0 = 今天 */
  defaultRangeEnd?: number
  /** 日期区间的开始时间（HH:mm:ss），默认 00:00:00 */
  startTime?: string
  /** 日期区间的结束时间（HH:mm:ss），默认 23:59:59 */
  endTime?: string
  /** 必填时不允许清除已选日期 */
  required?: boolean
  /** 宽度，不设置时撑满可用空间 */
  width?: number
  /** 宽度单位，默认 px */
  widthUnit?: SizeUnit
  placeholder?: string
  /** 内容变化时依次调用的根接口名称列表（预览中生效） */
  onChangeApis?: string[]
}

/* ---------- listTable 组件 ---------- */

export interface ListTableColumn {
  /** 行对象中的字段路径，支持 a.b */
  key: string
  /** 列标题 */
  title: string
  /** 列宽 */
  width?: number
  /** 列宽单位，默认 px */
  widthUnit?: SizeUnit
}

/** 行选择方式：无 / 多选 checkbox / 单选 radio */
export type ListTableSelectionType = 'none' | 'checkbox' | 'radio'

export interface ListTableOperation {
  id: string
  text: string
  color?: OperationColor
  /** 二次确认标题，留空则不弹确认 */
  confirmTitle?: string
  confirmDescription?: string
  /** 点击时依次调用的根接口名称列表（预览中生效） */
  apis?: string[]
}

export type ListTableNodeProps = {
  /** 绑定根变量名；变量值需为 JSON 数组 */
  dataVariable?: string
  columns: ListTableColumn[]
  operations?: ListTableOperation[]
  /** 操作列宽度 */
  operationWidth?: number
  /** 操作列宽度单位，默认 px */
  operationWidthUnit?: SizeUnit
  /** 行选择方式 */
  selectionType?: ListTableSelectionType
  /** 选择结果写入的根参数名；多选为英文逗号拼接 */
  selectionBinding?: string
  /** 行主键字段名，默认 id */
  rowKey?: string
  /** 宽度，不设置时撑满可用空间 */
  width?: number
  /** 宽度单位，默认 px */
  widthUnit?: SizeUnit
  /** 高度 */
  height?: number
  /** 高度单位，默认 px */
  heightUnit?: SizeUnit
}

/* ---------- 根布局配置 ---------- */

/** 参数 / 变量 / 接口查询参数的一项 */
export interface SchemaField {
  key: string
  /** 默认值，支持 {{var}} 插值 */
  value?: string
}

export type ApiMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

/** 响应字段 → 根变量的映射 */
export interface ApiResultMapping {
  /** 返回 JSON 中的字段路径，支持 a.b 形式 */
  field: string
  /** 赋值给根布局中的哪个变量 */
  variable: string
}

/** 根布局上定义的 HTTP 接口 */
export interface ApiDefinition {
  id: string
  /** 方法名，子组件按名称绑定 */
  name: string
  method: ApiMethod
  /** 支持 {{var}} 插值 */
  url: string
  /** 查询参数，值支持 {{var}} 插值 */
  params: SchemaField[]
  /** 请求体 JSON（非 GET/DELETE），支持 {{var}} 插值 */
  body?: string
  /**
   * 成功（返回 JSON 的 code 为 0 或 200）后，
   * 把响应字段赋值给对应的根变量。
   */
  resultMappings?: ApiResultMapping[]
  /** 兼容旧配置：不校验 code，把整个返回值赋值给该变量 */
  resultVariable?: string
  /** 进入时自动执行（每个预览会话执行一次） */
  autoRun?: boolean
}

/** 根布局属性：只有布局与配置，没有文字 / 输入内容 */
export type RootProps = {
  direction: FlexDirection
  gap: number
  background?: string
  width?: number
  widthUnit?: SizeUnit
  height?: number
  heightUnit?: SizeUnit
  alignItems?: FlexAlign
  justifyContent?: FlexJustify
  /** 横向溢出（overflow-x） */
  overflowX?: OverflowValue
  /** 纵向溢出（overflow-y） */
  overflowY?: OverflowValue
  /** 外部参数定义（可由使用者通过 LayoutPanel.params 覆盖） */
  params: SchemaField[]
  /** 根作用域变量 */
  variables: SchemaField[]
  /** HTTP 接口定义 */
  apis: ApiDefinition[]
}

/* ---------- 拖拽 ---------- */

export type DropPosition = 'before' | 'after' | 'inside'

export interface DropTarget {
  id: string
  position: DropPosition
}
