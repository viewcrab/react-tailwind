# shared/components/list-table —— 通用列表表格

基于 Ant Design `Table` 的桌面端列表组件，目前从 `vite-react-admin` 迁移而来，**只保留桌面端实现**。

主要能力：

- 高度自适应：根据父容器高度计算表格滚动高度
- 操作列：统一配置编辑 / 删除等操作，支持二次确认、禁用、显隐、权限过滤
- 列设置：传入 `cacheId` 后，悬停右上角设置图标可拖拽排序、禁用列（可配置必显列）
<<<<<<< HEAD
- 点击 / 拖动选中统计：开启 `selectionSummary` 后点击或拖动选择数值单元格，显示平均值 / 总计 / 最大值 / 最小值
=======
- 鼠标框选：开启 `selectable` 后按住鼠标拖动即可框选单元格区域，实时显示合计 / 最大值 / 最小值
>>>>>>> c02a1d3e9bc1e6e8e8d111964912ae05d01553a0
- 行选择、展开行、行事件、虚拟滚动：直接透传 antd Table 能力
- 样式独立：组件内部引入 `list-table.css`，不依赖 SCSS 或 Tailwind 工具类

> 当前目录为 `shared/components/list-table`，下文统一使用
> `@shared/components/list-table` 引入。

---

## 1. 快速开始

```tsx
import { Tag } from 'antd'

import ListTable from '@shared/components/list-table'
import type {
  ExtendedColumnType,
  Operation,
} from '@shared/components/list-table'

interface User {
  id: number
  name: string
  status: 'active' | 'disabled'
  createdAt: string
}

const columns: ExtendedColumnType<User>[] = [
  { title: '姓名', dataIndex: 'name', key: 'name' },
  {
    title: '状态',
    dataIndex: 'status',
    key: 'status',
    render: (value: User['status']) =>
      value === 'active' ? <Tag color="green">启用</Tag> : <Tag>停用</Tag>,
  },
  { title: '创建时间', dataIndex: 'createdAt', key: 'createdAt' },
]

const operation: Operation<User>[] = [
  { id: 'edit', text: '编辑' },
  {
    id: 'delete',
    text: '删除',
    color: 'danger',
    permission: 'user:delete',
    confirm: {
      title: '确认删除该用户？',
      description: '删除后不可恢复',
    },
  },
]

export default function UserListPage() {
  // 父容器需要有明确高度，组件才能计算滚动区域
  return (
    <div style={{ height: 480 }}>
      <ListTable
        columns={columns}
        dataSource={users}
        rowKey="id"
        permissions={permissions}
        operation={operation}
        cacheId="user-list"
        onOperation={(id, row) => {
          if (id === 'delete') {
            // 调用删除接口
          }
        }}
      />
    </div>
  )
}
```

---

## 2. 组件属性

```ts
interface ListTableProps<T> {
  columns: ExtendedColumnType<T>[]
  dataSource: T[]
  onHeight?: (sum: number, allHeight: number, headerHeight: number) => void
  cacheId?: string
  operation?: Operation<T>[]
  onOperation?: (id: string, row: T, index: number) => void
  operationWidth?: number | string
  expandable?: ExpandableConfig<T>
  onRow?: (row: T, index: number) => void
  rowHeight?: number
  rowSelection?: TableRowSelection<T>
  rowKey?: string
  virtual?: boolean
  selectable?: boolean
  permissions?: string[]
  params?: Record<string, unknown>
  defaultParams?: Record<string, unknown>
  onParamsChange?: (params: Record<string, unknown>, detail: ListTableParamsChange) => void
}
```

| 属性 | 默认值 | 说明 |
| --- | --- | --- |
| `columns` | `[]` | 列定义，要求每列有稳定的 `key` |
| `dataSource` | `[]` | 表格数据 |
| `rowKey` | `'id'` | 行主键字段名 |
| `operation` | `[]` | 操作列配置，见第 4 节 |
| `onOperation` | - | 操作点击回调：`(id, row, index)` |
| `operationWidth` | `100` | 操作列宽度，数字按 px，也可传 `'15%'` 等 CSS 宽度 |
| `permissions` | `[]` | 当前用户权限码，用于过滤操作 |
| `rowHeight` | `39` | 行高（用于计算可显示行数 / 是否出现滚动条） |
| `onHeight` | - | 高度变化回调，防抖 200ms |
| `cacheId` | - | 列设置缓存前缀；不传时不展示列设置入口，也不能调整列 |
| `expandable` | - | antd `ExpandableConfig<T>` |
| `rowSelection` | - | antd `TableRowSelection<T>` |
| `onRow` | - | 行点击 / 行事件回调 |
| `virtual` | `false` | 是否启用 antd 虚拟滚动 |
| `selectable` | `false` | 是否开启 Excel 式鼠标框选与统计浮层，见第 10 节；`selectionSummary` 为兼容别名，任一为 `true` 即开启 |
| `params` | - | 表头筛选参数（受控），见第 5 节 |
| `defaultParams` | - | 非受控时的初始参数 |
| `onParamsChange` | - | 筛选参数变化回调：`(params, detail)` |

---

## 3. 列定义

`ExtendedColumnType<T>` 在 antd `TableColumnType<T>` 基础上 **要求 `key` 必填**，并扩展了 `filter`、`cannotHide` 与 `selectable`：

```ts
import type { TableColumnType } from 'antd'
import type { ListTableFilter } from '@shared/components/list-table'

export type ExtendedColumnType<T> = Omit<TableColumnType<T>, 'key'> & {
  key: string | number
  /** 表头筛选控件 */
  filter?: ListTableFilter
  /** 必显列：列设置里不能被禁用 */
  cannotHide?: boolean
  /** 不参与鼠标框选与统计（表格开启 selectable 后可用） */
  selectable?: boolean
}
```

`key` 用于 `cacheId` 的列排序 / 禁用，请保持稳定且唯一。

```tsx
const columns: ExtendedColumnType<User>[] = [
  {
    title: '姓名',
    dataIndex: 'name',
    key: 'name',
    width: 160,
  },
  {
    title: '操作人',
    key: 'operator',
    render: (_, row) => row.updatedBy,
  },
]
```

---

## 4. 操作列

```ts
interface Operation<T> {
  text: string
  id: string
  color?: OperationColor
  disabled?: (row: T) => boolean
  visible?: (row: T) => boolean
  permission?: string | string[]
  permissionMode?: 'any' | 'all'
  confirm?: ConfirmDo
}

interface ConfirmDo {
  title: string
  description: string
  okText?: string
  cancelText?: string
}
```

- `text`：按钮文字
- `id`：操作标识，通过 `onOperation(id, row, index)` 区分
- `color`：antd Button 颜色（`primary` / `danger` / `green` 等）
- `disabled`：按行禁用
- `visible`：按行控制是否显示
- `confirm`：配置后点击先弹出 `Popconfirm` 二次确认
- `permission` / `permissionMode`：权限过滤，见第 6 节

操作按钮使用 antd v6 的 `variant="link"` + `color`，在操作列内紧凑排布，默认自动换行。

---

## 5. 表头筛选

在列上配置 `filter`，表头标题下方会渲染筛选控件，控件值写入 `params` 对象的对应字段，可直接作为接口入参。

```ts
type ListTableFilterType =
  | 'input'
  | 'select'
  | 'date'
  | 'dateTime'
  | 'dateRange'
  | 'dateTimeRange'

interface ListTableFilter {
  type: ListTableFilterType
  /** 绑定的参数名；范围控件可传 [开始参数名, 结束参数名] */
  param: string | [string, string]
  options?: { label: ReactNode; value: string | number }[]
  placeholder?: string
  rangePlaceholder?: [string, string]
  allowClear?: boolean
  /** 日期值格式，默认日期 YYYY-MM-DD、时间 YYYY-MM-DD HH:mm:ss */
  format?: string
  width?: number | string
}
```

```tsx
interface Order {
  id: number
  no: string
  status: 'wait' | 'done'
  createdAt: string
}

const columns: ExtendedColumnType<Order>[] = [
  {
    title: '单号',
    dataIndex: 'no',
    key: 'no',
    width: 200,
    filter: { type: 'input', param: 'keyword', placeholder: '单号关键字' },
  },
  {
    title: '状态',
    dataIndex: 'status',
    key: 'status',
    width: 160,
    filter: {
      type: 'select',
      param: 'status',
      options: [
        { label: '待处理', value: 'wait' },
        { label: '已完成', value: 'done' },
      ],
    },
  },
  {
    title: '创建时间',
    key: 'createdAt',
    width: 260,
    // 区间控件绑定开始 / 结束两个参数
    filter: { type: 'dateRange', param: ['startTime', 'endTime'] },
  },
]

function OrderList() {
  const [params, setParams] = useState<Record<string, unknown>>({})

  const search = () => {
    // params 形如：{ keyword, status, startTime, endTime }
    requestList(params)
  }

  return (
    <div style={{ height: 480 }}>
      <ListTable
        columns={columns}
        dataSource={rows}
        params={params}
        onParamsChange={setParams}
      />
    </div>
  )
}
```

说明：

- **受控 / 非受控**：传 `params` 时以外部对象为准，组件不保存内部值；不传时组件内部维护，可用 `defaultParams` 给初始值。
- `onParamsChange(params, detail)` 每次都返回**完整的参数对象**；`detail` 包含本次变化的 `param` / `value`，便于做防抖查询或重置分页。
- **范围控件绑定**：
  - `param: ['startTime', 'endTime']`：开始、结束分别写入两个字段；
  - `param: 'timeRange'`：写入 `params.timeRange = ['开始', '结束']`。
- 日期控件的值是**格式化后的字符串**，默认 `YYYY-MM-DD` / `YYYY-MM-DD HH:mm:ss`，可通过 `filter.format` 调整（如 `YYYY/MM/DD`）。
- 清空控件（清空输入 / 点 clear）会**删除**对应参数，而不是写入空字符串。
- 带有 `filter` 的列建议设置 `width`，否则筛选控件可能把列挤得很窄。
- 表头控件点击已阻止冒泡，不会触发该列的排序。
- 需要「查询 / 重置」按钮时，由使用方根据 `params` 自行实现。

---

## 6. 权限过滤

组件不再依赖项目内的 permission store，由使用方传入权限码：

```tsx
<ListTable
  permissions={['user:edit', 'user:delete']}
  operation={[
    { id: 'edit', text: '编辑', permission: 'user:edit' },
    { id: 'delete', text: '删除', permission: 'user:delete' },
    // 两个权限码任一命中即可显示
    {
      id: 'audit',
      text: '审核',
      permission: ['user:edit', 'user:audit'],
      permissionMode: 'any',
    },
    // 两个权限码都命中才显示
    {
      id: 'export',
      text: '导出',
      permission: ['user:edit', 'user:export'],
      permissionMode: 'all',
    },
  ]}
/>
```

- 不配置 `permission`：始终显示
- `permissionMode` 默认 `any`
- 无权限的操作不会渲染

---

## 7. 高度自适应与 onHeight

组件根节点是 `width: 100%; height: 100%` 的滚动容器，通过 `ResizeObserver` 监听 **父元素** 的高度：

```tsx
<div style={{ height: '100%' }}>
  <ListTable ... />
</div>
```

- 父元素必须有确定高度，否则计算出的可用高度没有意义
- 内容超出可用高度时才给 antd Table 设置 `scroll.y` 并出现纵向滚动条
- 内容不超出时使用 `list-table--auto-height` 让表格铺满高度
- `onHeight` 在尺寸变化后 **防抖 200ms** 触发：

```ts
onHeight={(rows, height, headerHeight) => {
  // rows: 当前高度大约能显示多少行
  // height: 可用滚动高度
  // headerHeight: 表头高度
}}
```

---

## 8. 列设置（排序 / 禁用）

传入 `cacheId` 后，鼠标移到表格右上角会显示设置图标，点击打开「列设置」浮层：

- 拖拽调整列顺序
- 关闭开关禁用（隐藏）该列，列标题会加删除线
- 重置：清空排序与禁用配置

**不传 `cacheId` 时不展示列设置入口，也不能调整列。**

```tsx
<ListTable columns={columns} dataSource={users} cacheId="user-list" />
```

列配置项：

```ts
{
  title: '姓名',
  dataIndex: 'name',
  key: 'name',
  cannotHide: true, // 必显列：不能被禁用，开关不可操作
}
```

规则：

- **至少保留一列**：只剩一列可见时，该列开关会被禁用
- **必显列**：`cannotHide: true` 的列不受缓存中的禁用配置影响，始终显示，开关禁用并标记「必显」
- **缓存合并**：列顺序 / 禁用状态保存在 localStorage，缓存里没有的新增列会默认显示，并按原顺序追加到已排序的列之后
- 操作列固定追加在最后，不参与排序和禁用
- `cacheId` 对应的两个缓存 key：

| key | 内容 | 作用 |
| --- | --- | --- |
| `${cacheId}sort` | `string[]` 列 key 数组 | 按数组顺序排列列，未列出的列保持原顺序排在后面 |
| `${cacheId}hide` | `string[]` 列 key 数组 | 禁用（隐藏）这些列 |

说明：

- 设置浮层内的调整会即时生效并写入 localStorage
- 缓存只在组件 **首次挂载时读取一次**，运行中直接改 localStorage 不会自动生效

---

## 9. 点击 / 拖动选中统计

传入 `selectionSummary` 或 `selectable` 后，可以点击或拖动选择数值单元格，选中的单元格会有高亮和描边状态，表格底部显示统计条：

- 已选数量
- 平均值
- 总计
- 最大值
- 最小值

```tsx
<ListTable columns={columns} dataSource={users} selectable />
```

说明：

- 只有 `dataIndex` 读取到的值能转成数字（数字或数字字符串）的单元格才会参与选择与统计
- 单击：逐个累加选中，再次点击同一单元格取消选中
- 拖动：从起始数值单元格拖到结束单元格，框选矩形范围内的数值单元格（会替换原有选区）
- 点击数值单元格和统计条以外的区域（表格空白、其它单元格、页面其它位置）会清空所有选中
- 列上可配置 `selectable: false`，该列不参与点击 / 拖动选中与统计
- 只有可参与统计的数值单元格会出现选中样式并禁用文字选择，其它单元格保持正常的文字选中行为
- 双击任意单元格都会选中该单元格文字（不显示焦点描边，仅文字选中效果）；双击数值单元格还会切换为普通文本可选状态，再点击其它可选单元格即恢复统计选中
- 点击统计条末尾的 × 清空所有选中项与统计结果
- 未开启 `selectionSummary` / `selectable` 时不会添加任何标记，也不影响原有交互

---

## 10. 行选择 / 展开 / 行事件 / 虚拟滚动

直接透传 antd Table 属性：

```tsx
import type { TableRowSelection } from 'antd/es/table/interface'

const rowSelection: TableRowSelection<User> = {
  selectedRowKeys,
  onChange: (keys) => setSelectedRowKeys(keys),
}

<ListTable
  columns={columns}
  dataSource={users}
  rowSelection={rowSelection}
  expandable={{
    expandedRowRender: (row) => <div>{row.description}</div>,
  }}
  onRow={(row, index) => {
    // 行事件：例如右键、双击等由外层自行绑定
  }}
  virtual
/>
```

> 启用 `virtual` 时请确保列宽明确（示例中已设置 `scroll.x = 'max-content'`），否则横向布局可能异常。

---

<<<<<<< HEAD
=======
## 10. 鼠标框选（拖拽选中 + 合计 / 最大 / 最小）

传入 `selectable` 即可开启 Excel 式鼠标框选：在任意数据单元格上**按住鼠标拖动**，选中一个矩形区域，右下角浮层实时显示选中区域的**单元格数、合计、最大值、最小值**。

```tsx
interface Stock {
  id: number
  name: string
  price: number
  qty: number
  remark: string
}

const columns: ExtendedColumnType<Stock>[] = [
  { title: '名称', dataIndex: 'name', key: 'name' },
  { title: '单价', dataIndex: 'price', key: 'price' },
  { title: '数量', dataIndex: 'qty', key: 'qty' },
  // 备注列不参与框选和统计
  { title: '备注', dataIndex: 'remark', key: 'remark', selectable: false },
]

<ListTable<Stock>
  columns={columns}
  dataSource={stocks}
  rowKey="id"
  selectable // 开启鼠标框选
/>
```

说明：

- **拖拽选中**：在单元格上按住鼠标开始，拖动经过的行列会扩展成矩形选区，松开鼠标结束；选中的单元格带主色描边高亮
- **统计取值**：按单元格 `dataIndex` 的**原始值**（不是 render 结果）；`number` 与数字字符串（如 `'1,234.5'`、`'85%'`）都会参与统计；非数字值只计入单元格数，不参与合计 / 最大 / 最小
- **无数字时**：选区里没有数字值会提示「选区无数字值」
- **清除选区**：点击浮层「清除」按钮，或在表格外按下鼠标
- **单列排除**：`selectable: false` 的列不能被拖拽选中，也不计入统计；操作列默认不参与
- 框选状态只用于展示统计，与 `rowSelection`（行勾选）互相独立、互不干扰

---

>>>>>>> c02a1d3e9bc1e6e8e8d111964912ae05d01553a0
## 11. 样式与移动端

- 组件内部 `import './list-table.css'`，无需额外引入样式文件
- CSS 只包含滚动容器、自动高度、操作按钮排布，不依赖 SCSS / Tailwind
- **不包含移动端渲染**：原 `foldable` / `foldNum` 属性已移除，移动端请使用独立的移动端组件
- 自动高度依赖 antd Table 内部 DOM 结构（`.ant-table` 嵌套层级），antd 大版本升级时需要回归验证

---

## 12. 文件说明

| 文件 | 说明 |
| --- | --- |
| `ListTable.tsx` | 组件实现 |
| `types.ts` | 属性 / 列 / 操作类型 |
| `list-table.css` | 组件样式 |
| `index.ts` | 对外导出 |

```tsx
import ListTable, {
  type ExtendedColumnType,
  type ListTableFilter,
  type ListTableFilterType,
  type ListTableParamsChange,
  type ListTableProps,
  type Operation,
} from '@shared/components/list-table'
```

---

## 13. 在远程模块中使用

`modules/remote` 的 tsconfig 只包含 `shared/routePath.ts`，如需在远程应用使用本组件：

1. 在 [modules/remote/tsconfig.json](../../../modules/remote/tsconfig.json) 的 `include` 中加入对应目录：

```json
{
  "include": ["src", "../../shared/routePath.ts", "../../shared/components/list-table"]
}
```

2. 远程模块里使用 `@root` 别名引用：

```tsx
import ListTable from '@root/shared/components/list-table'
```

---

## 14. 常见问题

| 现象 | 处理 |
| --- | --- |
| 表格没有高度 / 不出现滚动条 | 确认父容器有确定高度（如 `height: 480` 或 `height: 100%`） |
| 操作按钮不显示 | 检查 `operation` 是否为空、`visible` / `permission` 是否命中 |
| 看不到列设置图标 | 确认传了 `cacheId` 且 `columns` 非空、鼠标在表格区域内悬停 |
| 列排序 / 禁用不生效 | 确认 `cacheId` 一致、列 `key` 与缓存数组中的值一致；缓存只在挂载时读取 |
| 表格高度计算偏小 / 偏大 | 检查 `rowHeight` 与实际行高是否一致，或表头是否有自定义高度 |
| 虚拟滚动异常 | 给列设置明确 `width`，并确保 `scroll.x` / `scroll.y` 正常生效 |
| 在远程应用引用失败 | 按第 13 节补充 tsconfig `include`，并使用 `@root/...` 路径 |
