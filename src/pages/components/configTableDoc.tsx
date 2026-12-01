import type { ReactNode } from 'react'

import {
  ConfigTableBasicDemo,
  ConfigTableDateRangeDemo,
} from './ConfigTableDemos'

/** 属性表格的一行 */
export interface DocPropRow {
  name: string
  type: string
  defaultValue?: string
  description: string
}

/** 一组属性表格 */
export interface DocPropTable {
  title: string
  rows: DocPropRow[]
}

/** 一个使用实例：代码 + 可交互演示 */
export interface DocExample {
  key: string
  title: string
  description?: string
  code: string
  demo: ReactNode
}

/** 单个组件的文档 */
export interface ComponentDoc {
  key: string
  name: string
  category: string
  summary: string
  description: string
  features: string[]
  importCode: string
  props: DocPropTable[]
  examples: DocExample[]
}

export interface DocCategoryItem {
  key: string
  name: string
  summary: string
}

export interface DocCategory {
  title: string
  items: DocCategoryItem[]
}

const basicExampleCode = `const columns: ExtendedColumnType<Order>[] = [
  {
    title: '单号',
    dataIndex: 'orderNo',
    key: 'orderNo',
    width: 170,
    // 必显列，列设置里不能被禁用
    cannotHide: true,
    filter: { type: 'input', param: 'keyword', placeholder: '单号关键字' },
  },
  {
    title: '状态',
    dataIndex: 'status',
    key: 'status',
    width: 140,
    filter: {
      type: 'select',
      param: 'status',
      options: [
        { label: '待处理', value: 'wait' },
        { label: '已完成', value: 'done' },
      ],
    },
  },
]

const operation: Operation<Order>[] = [
  { id: 'edit', text: '编辑' },
  {
    id: 'delete',
    text: '删除',
    color: 'danger',
    confirm: { title: '确认删除该订单？', description: '删除后不可恢复' },
  },
]

<ListTable
  columns={columns}
  dataSource={dataSource}
  rowKey="id"
  // 传 cacheId 才会出现右上角的列设置入口
  cacheId="order-list"
  params={params}
  onParamsChange={setParams}
  operation={operation}
  onOperation={(id, row) => {
    if (id === 'delete') removeOrder(row.id)
  }}
/>`

const dateRangeExampleCode = `const columns: ExtendedColumnType<Order>[] = [
  { title: '单号', dataIndex: 'orderNo', key: 'orderNo', width: 170 },
  {
    title: '创建时间',
    dataIndex: 'createdAt',
    key: 'createdAt',
    width: 280,
    // 日期区间分别绑定开始 / 结束两个字段
    filter: {
      type: 'dateRange',
      param: ['startTime', 'endTime'],
      format: 'YYYY-MM-DD',
    },
  },
]

const [params, setParams] = useState({
  startTime: '2024-01-01',
  endTime: '2024-01-31',
})

<ListTable
  columns={columns}
  dataSource={dataSource}
  params={params}
  onParamsChange={(next) => {
    setParams(next)
    // 也可以在这里用 next 发起接口查询
  }}
/>`

export const configTableDoc: ComponentDoc = {
  key: 'config-table',
  name: '配置table',
  category: '业务组件',
  summary: '表头筛选 + 操作列的通用列表表格',
  description:
    '配置table 基于 shared/components/list-table 封装：可以在表头配置 input、select、日期选择器，筛选值统一绑定到 params 对象；日期区间可以选择分别绑定开始、结束两个字段。组件本身只负责交互与展示，查询逻辑由使用方根据 params 自行实现。',
  features: [
    '表头筛选：input、select、date、dateTime、dateRange、dateTimeRange',
    '参数绑定：params 支持受控 / 非受控，onParamsChange 返回完整参数与本次变化详情',
    '日期区间：param 传 [开始, 结束] 时分别写入两个字段，也可传字符串写入数组',
    '操作列：二次确认、禁用、显隐、权限码过滤',
    '列设置：悬停右上角设置图标，可拖拽排序、禁用列；需传 cacheId 才可配置',
    '鼠标框选：开启 selectable 后按住鼠标拖动即可框选单元格，实时显示合计 / 最大 / 最小',
    '列可配置 cannotHide 设为必显列，禁用列时至少保留一列，缓存自动合并新增列',
    '高度自适应、行选择、展开行、虚拟滚动',
  ],
  importCode: `import ListTable from '@shared/components/list-table'
import type {
  ExtendedColumnType,
  ListTableFilter,
  Operation,
} from '@shared/components/list-table'`,
  props: [
    {
      title: 'ListTable 组件属性',
      rows: [
        {
          name: 'columns',
          type: 'ExtendedColumnType<T>[]',
          description: '列定义，每列 key 必填且唯一，可在列上配置 filter',
        },
        {
          name: 'dataSource',
          type: 'T[]',
          defaultValue: '[]',
          description: '表格数据',
        },
        {
          name: 'rowKey',
          type: 'string',
          defaultValue: "'id'",
          description: '行主键字段名',
        },
        {
          name: 'params',
          type: 'Record<string, unknown>',
          description: '表头筛选参数（受控）；传入后以外部对象为准',
        },
        {
          name: 'defaultParams',
          type: 'Record<string, unknown>',
          description: '非受控时的初始筛选参数',
        },
        {
          name: 'onParamsChange',
          type: '(params, detail) => void',
          description: '筛选参数变化回调，返回完整参数与本次变化详情',
        },
        {
          name: 'operation',
          type: 'Operation<T>[]',
          defaultValue: '[]',
          description: '操作列按钮配置',
        },
        {
          name: 'onOperation',
          type: '(id, row, index) => void',
          description: '操作按钮点击回调',
        },
        {
          name: 'operationWidth',
          type: 'number | string',
          defaultValue: '100',
          description: '操作列宽度，数字按 px，也可传百分比',
        },
        {
          name: 'permissions',
          type: 'string[]',
          defaultValue: '[]',
          description: '当前用户权限码，用于过滤操作按钮',
        },
        {
          name: 'rowHeight',
          type: 'number',
          defaultValue: '39',
          description: '行高，用于计算可显示行数与是否出现滚动条',
        },
        {
          name: 'onHeight',
          type: '(rows, height, headerHeight) => void',
          description: '尺寸变化回调，防抖 200ms',
        },
        {
          name: 'cacheId',
          type: 'string',
          description:
            '列排序 / 禁用配置的 localStorage key 前缀；不传时不展示列设置入口，也不能调整列',
        },
        {
          name: 'expandable / rowSelection / onRow / virtual',
          type: 'antd 透传',
          description: '展开行、行选择、行事件、虚拟滚动',
        },
        {
          name: 'selectable',
          type: 'boolean',
          defaultValue: 'false',
          description:
            '开启 Excel 式鼠标框选：按住单元格拖动选中区域，浮层显示合计 / 最大 / 最小',
        },
      ],
    },
    {
      title: '列配置（ExtendedColumnType + filter）',
      rows: [
        {
          name: 'key',
          type: 'string | number',
          description: '列唯一标识，排序 / 隐藏依赖此字段',
        },
        {
          name: 'title',
          type: 'ReactNode',
          description: '列标题；配置 filter 后控件渲染在标题下方',
        },
        {
          name: 'dataIndex',
          type: 'string',
          description: '数据字段名',
        },
        {
          name: 'width',
          type: 'number | string',
          description: '列宽；带 filter 的列建议显式设置',
        },
        {
          name: 'render',
          type: '(value, row, index) => ReactNode',
          description: '单元格渲染',
        },
        {
          name: 'cannotHide',
          type: 'boolean',
          defaultValue: 'false',
          description:
            '必显列：列设置里始终显示、开关不可操作，缓存里被禁用也会强制显示',
        },
        {
          name: 'selectable',
          type: 'boolean',
          description:
            '设为 false 时该列不参与鼠标框选与统计（表格需先开启 selectable）',
        },
        {
          name: 'filter.type',
          type: "'input' | 'select' | 'date' | 'dateTime' | 'dateRange' | 'dateTimeRange'",
          description: '表头筛选控件类型',
        },
        {
          name: 'filter.param',
          type: 'string | [string, string]',
          description:
            '绑定的参数名；区间控件传 [开始, 结束] 时分别绑定两个字段',
        },
        {
          name: 'filter.options',
          type: '{ label, value }[]',
          description: 'select 的选项',
        },
        {
          name: 'filter.format',
          type: 'string',
          description:
            '日期值格式，默认日期 YYYY-MM-DD、时间 YYYY-MM-DD HH:mm:ss',
        },
        {
          name: 'filter.placeholder / rangePlaceholder',
          type: 'string / [string, string]',
          description: '控件占位文案',
        },
        {
          name: 'filter.allowClear',
          type: 'boolean',
          defaultValue: 'true',
          description: '是否允许清空；清空时会删除对应参数',
        },
        {
          name: 'filter.width',
          type: 'number | string',
          defaultValue: '100%',
          description: '控件宽度，默认铺满表头单元格',
        },
      ],
    },
    {
      title: '操作配置（Operation）',
      rows: [
        {
          name: 'id',
          type: 'string',
          description: '操作标识，通过 onOperation(id, ...) 区分',
        },
        {
          name: 'text',
          type: 'string',
          description: '按钮文字',
        },
        {
          name: 'color',
          type: 'OperationColor',
          defaultValue: 'primary',
          description: '按钮颜色，如 primary / danger / green',
        },
        {
          name: 'disabled',
          type: '(row) => boolean',
          description: '按行禁用',
        },
        {
          name: 'visible',
          type: '(row) => boolean',
          description: '按行控制是否展示',
        },
        {
          name: 'permission',
          type: 'string | string[]',
          description: '权限码，无权限时隐藏该操作',
        },
        {
          name: 'permissionMode',
          type: "'any' | 'all'",
          defaultValue: 'any',
          description: '多权限码匹配模式',
        },
        {
          name: 'confirm',
          type: '{ title, description, okText?, cancelText? }',
          description: '配置后点击先弹出二次确认',
        },
      ],
    },
    {
      title: '筛选参数变化详情（ListTableParamsChange）',
      rows: [
        {
          name: 'param',
          type: 'string | [string, string]',
          description: '本次变化的参数名；区间绑定两个字段时为参数名数组',
        },
        {
          name: 'value',
          type: 'string | number | string[] | undefined',
          description: '本次变化后的值；区间控件为 [开始, 结束]',
        },
        {
          name: 'params',
          type: 'Record<string, unknown>',
          description: '变化后的完整参数对象',
        },
      ],
    },
    {
      title: '表头筛选控件类型',
      rows: [
        {
          name: 'input',
          type: 'Input',
          description: '文本输入，值写入 params[param]',
        },
        {
          name: 'select',
          type: 'Select',
          description: '下拉选择，选项由 filter.options 提供',
        },
        {
          name: 'date',
          type: 'DatePicker',
          description: '日期选择，默认格式 YYYY-MM-DD',
        },
        {
          name: 'dateTime',
          type: 'DatePicker（showTime）',
          description: '日期时间选择，默认格式 YYYY-MM-DD HH:mm:ss',
        },
        {
          name: 'dateRange',
          type: 'RangePicker',
          description: '日期区间，可分别绑定开始 / 结束参数',
        },
        {
          name: 'dateTimeRange',
          type: 'RangePicker（showTime）',
          description: '日期时间区间',
        },
      ],
    },
  ],
  examples: [
    {
      key: 'basic',
      title: '基础用法：表头筛选 + 操作列 + 列设置',
      description:
        '列上配置 filter 后，表头会自动出现筛选控件；输入或选择会写入 params，示例中直接在前端按 params 过滤数据。鼠标移到表格右上角可打开列设置：拖拽排序、关闭开关禁用列；示例中「单号」配置了 cannotHide，是必显列。',
      code: basicExampleCode,
      demo: <ConfigTableBasicDemo />,
    },
    {
      key: 'date-range',
      title: '日期区间：分别绑定开始 / 结束',
      description:
        'dateRange 的 param 传 [开始字段, 结束字段]，选择区间后会分别写入 params.startTime 与 params.endTime。示例默认带初始区间。',
      code: dateRangeExampleCode,
      demo: <ConfigTableDateRangeDemo />,
    },
  ],
}

export const docCategories: DocCategory[] = [
  {
    title: '基础组件',
    items: [],
  },
  {
    title: '业务组件',
    items: [
      {
        key: configTableDoc.key,
        name: configTableDoc.name,
        summary: configTableDoc.summary,
      },
    ],
  },
]

export const componentDocs: Record<string, ComponentDoc> = {
  [configTableDoc.key]: configTableDoc,
}
