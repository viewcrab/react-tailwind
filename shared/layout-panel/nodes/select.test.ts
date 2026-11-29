import { describe, expect, it } from 'vitest'

import {
  normalizeOptionList,
  parseOptionsJson,
  parseSelectValues,
  resolveSelectOptions,
  selectDefinition,
  serializeSelectValues,
} from './select'

describe('selectDefinition.normalizeProps', () => {
  it('默认为静态选项并校正非法值', () => {
    const props = selectDefinition.normalizeProps!({
      binding: 'city',
      optionsSource: 'unknown',
      options: [
        { label: '北京', value: 'bj' },
        { label: '', value: 'sh' },
        { label: '缺少值' },
        'invalid',
      ],
      required: 'yes',
      width: '180',
      onChangeApis: ['search', ''],
    })

    expect(props.optionsSource).toBe('static')
    expect(props.binding).toBe('city')
    expect(props.options).toEqual([
      { label: '北京', value: 'bj' },
      { label: 'sh', value: 'sh' },
    ])
    expect(props.required).toBe(false)
    expect(props.width).toBe(180)
    expect(props.onChangeApis).toEqual(['search'])
  })

  it('绑定变量来源保留变量名', () => {
    const props = selectDefinition.normalizeProps!({
      optionsSource: 'variable',
      optionsVariable: 'cityOptions',
      required: true,
    })

    expect(props.optionsSource).toBe('variable')
    expect(props.optionsVariable).toBe('cityOptions')
    expect(props.required).toBe(true)
  })

  it('保留多选与宽高设置', () => {
    const props = selectDefinition.normalizeProps!({
      optionsSource: 'static',
      multiple: true,
      width: '200',
      height: '40',
    })

    expect(props.multiple).toBe(true)
    expect(props.width).toBe(200)
    expect(props.height).toBe(40)
  })
})

describe('多选值序列化', () => {
  it('多选使用英文逗号拼接', () => {
    expect(serializeSelectValues(['a', 'b'], true)).toBe('a,b')
  })

  it('单选只保留第一个值', () => {
    expect(serializeSelectValues(['a', 'b'], false)).toBe('a')
    expect(serializeSelectValues([], false)).toBe('')
  })

  it('多选从参数值拆分并去除空白', () => {
    expect(parseSelectValues(' a, b ,, c ', true)).toEqual(['a', 'b', 'c'])
  })

  it('单选保留原始值，不按逗号拆分', () => {
    expect(parseSelectValues('a,b', false)).toEqual(['a,b'])
    expect(parseSelectValues('', false)).toEqual([])
  })
})

describe('normalizeOptionList', () => {
  it('把数字转换为字符串并丢弃空值项', () => {
    expect(
      normalizeOptionList([
        { label: 1, value: 2 },
        { value: '' },
        null,
        { value: 'ok' },
      ]),
    ).toEqual([
      { label: '1', value: '2' },
      { label: 'ok', value: 'ok' },
    ])
  })

  it('非数组返回空数组', () => {
    expect(normalizeOptionList(undefined)).toEqual([])
    expect(normalizeOptionList({ label: 'a', value: 'b' })).toEqual([])
  })
})

describe('parseOptionsJson', () => {
  it('解析变量中的 JSON 选项', () => {
    expect(
      parseOptionsJson('[{"label":"选项一","value":"1"}]'),
    ).toEqual([{ label: '选项一', value: '1' }])
  })

  it('JSON 非法时返回空数组', () => {
    expect(parseOptionsJson('not-json')).toEqual([])
    expect(parseOptionsJson('{"a":1}')).toEqual([])
    expect(parseOptionsJson(undefined)).toEqual([])
  })
})

describe('resolveSelectOptions', () => {
  const props = {
    optionsSource: 'variable' as const,
    options: [{ label: '静态', value: 'static' }],
    optionsVariable: 'cityOptions',
  }

  it('绑定变量有效时优先使用变量数据', () => {
    const scope = {
      cityOptions: '[{"label":"上海","value":"sh"}]',
    }
    expect(resolveSelectOptions(props, scope)).toEqual([
      { label: '上海', value: 'sh' },
    ])
  })

  it('变量缺失或格式错误时回退到静态选项', () => {
    expect(resolveSelectOptions(props, {})).toEqual([
      { label: '静态', value: 'static' },
    ])
    expect(
      resolveSelectOptions(props, { cityOptions: 'bad-json' }),
    ).toEqual([{ label: '静态', value: 'static' }])
  })

  it('静态来源直接使用静态选项', () => {
    expect(
      resolveSelectOptions({ ...props, optionsSource: 'static' }),
    ).toEqual([{ label: '静态', value: 'static' }])
  })
})
