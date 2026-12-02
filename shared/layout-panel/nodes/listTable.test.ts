import { describe, expect, it } from 'vitest'

import {
  buildListTableRowScope,
  listTableDefinition,
  parseListTableRows,
  parseListTableSelection,
  serializeListTableSelection,
} from './listTable'

describe('parseListTableRows', () => {
  it('解析对象数组并丢弃非法项', () => {
    const raw = JSON.stringify([
      { id: 1, name: '张三' },
      null,
      'invalid',
      [1, 2],
      { id: 2, name: '李四' },
    ])

    expect(parseListTableRows(raw)).toEqual([
      { id: 1, name: '张三' },
      { id: 2, name: '李四' },
    ])
  })

  it('非 JSON / 非数组返回空数组', () => {
    expect(parseListTableRows(undefined)).toEqual([])
    expect(parseListTableRows('not-json')).toEqual([])
    expect(parseListTableRows('{"a":1}')).toEqual([])
  })
})

describe('buildListTableRowScope', () => {
  it('同时提供原字段名与 row. 前缀，并跳过对象值', () => {
    expect(
      buildListTableRowScope({
        id: 1,
        name: '张三',
        active: true,
        extra: { a: 1 },
      }),
    ).toEqual({
      id: '1',
      'row.id': '1',
      name: '张三',
      'row.name': '张三',
      active: 'true',
      'row.active': 'true',
    })
  })
})

describe('行选择值序列化', () => {
  it('多选使用英文逗号拼接', () => {
    expect(serializeListTableSelection(['1', '2'], 'checkbox')).toBe('1,2')
  })

  it('单选只保留第一个值', () => {
    expect(serializeListTableSelection(['1', '2'], 'radio')).toBe('1')
    expect(serializeListTableSelection([], 'radio')).toBe('')
  })

  it('解析参数值时去除空白', () => {
    expect(parseListTableSelection(' 1, 2 ,, 3 ')).toEqual(['1', '2', '3'])
    expect(parseListTableSelection(undefined)).toEqual([])
  })
})

describe('listTableDefinition.normalizeProps', () => {
  it('校正列与操作配置', () => {
    const props = listTableDefinition.normalizeProps!({
      dataVariable: 'rows',
      columns: [
        { key: 'name', title: '姓名', width: '120', widthUnit: '%' },
        { title: '缺少字段' },
        'invalid',
      ],
      operations: [
        {
          id: 'delete',
          text: '删除',
          color: 'danger',
          confirmTitle: '确认删除？',
          confirmDescription: '不可恢复',
          apis: ['remove', ''],
        },
        { id: '', text: '' },
        { id: 'bad-color', text: '其它', color: 'unknown' },
      ],
      operationWidth: '90',
      selectionType: 'checkbox',
      selectionBinding: 'selectedIds',
      rowKey: 'id',
      height: '320',
    })

    expect(props.dataVariable).toBe('rows')
    expect(props.columns).toEqual([
      { key: 'name', title: '姓名', width: 120, widthUnit: '%' },
    ])
    expect(props.operations).toHaveLength(2)
    expect(props.operations?.[0]).toEqual({
      id: 'delete',
      text: '删除',
      color: 'danger',
      confirmTitle: '确认删除？',
      confirmDescription: '不可恢复',
      apis: ['remove'],
    })
    expect(props.operations?.[1]).toEqual({
      id: 'bad-color',
      text: '其它',
      color: undefined,
      confirmTitle: undefined,
      confirmDescription: undefined,
      apis: undefined,
    })
    expect(props.operationWidth).toBe(90)
    expect(props.selectionType).toBe('checkbox')
    expect(props.selectionBinding).toBe('selectedIds')
    expect(props.rowKey).toBe('id')
    expect(props.height).toBe(320)
  })
})
