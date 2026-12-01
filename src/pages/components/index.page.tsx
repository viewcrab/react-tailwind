import { Card, Collapse, Empty, Table, Tabs, Tag, Typography } from 'antd'
import { useState } from 'react'
import type { TableColumnsType, TabsProps } from 'antd'

import './components-page.css'
import CodeBlock from './CodeBlock'
import { componentDocs, docCategories } from './configTableDoc'
import type { ComponentDoc, DocPropRow } from './configTableDoc'

const propColumns: TableColumnsType<DocPropRow> = [
  {
    title: '属性',
    dataIndex: 'name',
    key: 'name',
    width: 180,
    render: (value: string) => <code>{value}</code>,
  },
  {
    title: '类型',
    dataIndex: 'type',
    key: 'type',
    width: 260,
    render: (value: string) => <code>{value}</code>,
  },
  {
    title: '默认值',
    dataIndex: 'defaultValue',
    key: 'defaultValue',
    width: 100,
    render: (value: string | undefined) =>
      value ? <code>{value}</code> : '-',
  },
  {
    title: '说明',
    dataIndex: 'description',
    key: 'description',
  },
]

function OverviewPanel({ doc }: { doc: ComponentDoc }) {
  return (
    <div className="components-page__stack">
      <Typography.Paragraph style={{ margin: 0 }}>
        {doc.description}
      </Typography.Paragraph>

      <ul className="components-page__features">
        {doc.features.map((feature) => (
          <li key={feature}>{feature}</li>
        ))}
      </ul>

      <Card size="small" title="引入方式">
        <CodeBlock code={doc.importCode} />
      </Card>
    </div>
  )
}

function PropsPanel({ doc }: { doc: ComponentDoc }) {
  return (
    <div className="components-page__stack">
      {doc.props.map((table) => (
        <section key={table.title} className="components-page__prop-group">
          <h3 className="components-page__prop-title">{table.title}</h3>
          <Table<DocPropRow>
            rowKey="name"
            size="small"
            bordered
            pagination={false}
            columns={propColumns}
            dataSource={table.rows}
          />
        </section>
      ))}
    </div>
  )
}

function ExamplesPanel({ doc }: { doc: ComponentDoc }) {
  return (
    <div className="components-page__stack">
      {doc.examples.map((example) => (
        <Card
          key={example.key}
          size="small"
          title={example.title}
          className="components-page__example"
        >
          {example.description ? (
            <Typography.Paragraph type="secondary">
              {example.description}
            </Typography.Paragraph>
          ) : null}

          {example.demo}

          <Collapse
            ghost
            size="small"
            className="components-page__code"
            items={[
              {
                key: 'code',
                label: (
                  <span className="components-page__code-label">查看代码</span>
                ),
                children: (
                  <div className="components-page__code-body">
                    {example.file ? (
                      <div className="components-page__code-file">
                        {example.file}
                      </div>
                    ) : null}
                    <CodeBlock code={example.code} />
                  </div>
                ),
              },
            ]}
          />
        </Card>
      ))}
    </div>
  )
}

export default function ComponentsPage() {
  const [activeKey, setActiveKey] = useState('config-table')
  const doc = componentDocs[activeKey]

  const tabItems: TabsProps['items'] = doc
    ? [
        {
          key: 'overview',
          label: '概览',
          children: <OverviewPanel doc={doc} />,
        },
        {
          key: 'props',
          label: `属性（${doc.props.length}）`,
          children: <PropsPanel doc={doc} />,
        },
        {
          key: 'examples',
          label: `使用实例（${doc.examples.length}）`,
          children: <ExamplesPanel doc={doc} />,
        },
      ]
    : []

  return (
    <div className="page container">
      <header className="components-page__header">
        <span className="badge">组件文档</span>
        <h1 className="section__title">组件展示</h1>
        <p className="section__desc">
          左侧按分类查看组件，右侧展示组件属性、配置说明与可直接交互的使用实例。
        </p>
      </header>

      <div className="components-page">
        <aside className="components-page__side" aria-label="组件分类">
          {docCategories.map((category) => (
            <div className="components-page__group" key={category.title}>
              <h2 className="components-page__group-title">
                {category.title}
              </h2>

              {category.items.length === 0 ? (
                <p className="components-page__empty">暂无组件</p>
              ) : (
                <ul className="components-page__list">
                  {category.items.map((item) => {
                    const active = item.key === activeKey
                    return (
                      <li key={item.key}>
                        <button
                          type="button"
                          className={`components-page__item${
                            active ? ' is-active' : ''
                          }`}
                          aria-current={active ? 'true' : undefined}
                          onClick={() => setActiveKey(item.key)}
                        >
                          <span className="components-page__item-name">
                            {item.name}
                          </span>
                          <span className="components-page__item-desc">
                            {item.summary}
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          ))}
        </aside>

        <main className="components-page__content">
          {doc ? (
            <>
              <div className="components-page__intro">
                <div>
                  <h2>{doc.name}</h2>
                  <p>{doc.summary}</p>
                </div>
                <Tag color="blue">{doc.category}</Tag>
              </div>
              <Tabs items={tabItems} />
            </>
          ) : (
            <Empty description="请选择左侧组件" />
          )}
        </main>
      </div>
    </div>
  )
}
