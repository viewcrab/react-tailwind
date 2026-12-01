import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { FlexProps, LayoutNode } from '../types'
import { flexDefinition } from './flex'

function makeNode(props: Partial<FlexProps> = {}): LayoutNode<FlexProps> {
  return {
    id: 'n',
    type: 'flex',
    props: { ...flexDefinition.defaultProps, ...props },
    children: [],
  }
}

describe('flexDefinition.style', () => {
  it('默认不设置背景 / 宽高 / 对齐', () => {
    const style = flexDefinition.style!(makeNode(), { isRoot: false })
    expect(style.backgroundColor).toBeUndefined()
    expect(style.width).toBeUndefined()
    expect(style.height).toBeUndefined()
    expect(style.alignItems).toBeUndefined()
    expect(style.justifyContent).toBeUndefined()
    expect(style.overflowX).toBeUndefined()
    expect(style.overflowY).toBeUndefined()
    expect(style.flex).toBe('1 1 0%')
  })

  it('应用背景色、宽高与两轴对齐', () => {
    const style = flexDefinition.style!(
      makeNode({
        background: '#ff0000',
        width: 200,
        height: 100,
        alignItems: 'center',
        justifyContent: 'space-between',
        overflowX: 'auto',
        overflowY: 'hidden',
      }),
      { isRoot: false, parent: makeNode({ direction: 'row' }) },
    )

    expect(style.backgroundColor).toBe('#ff0000')
    expect(style.width).toBe(200)
    expect(style.height).toBe(100)
    expect(style.minHeight).toBe(0)
    expect(style.alignItems).toBe('center')
    expect(style.justifyContent).toBe('space-between')
    expect(style.overflowX).toBe('auto')
    expect(style.overflowY).toBe('hidden')
  })

  it('宽高支持 % / rem 等单位', () => {
    const style = flexDefinition.style!(
      makeNode({
        width: 50,
        widthUnit: '%',
        height: 10,
        heightUnit: 'rem',
      }),
      { isRoot: false, parent: makeNode({ direction: 'row' }) },
    )

    expect(style.width).toBe('50%')
    expect(style.height).toBe('10rem')
    expect(style.flex).toBe('0 0 50%')
  })

  it('父级为 row 时 width 作为固定主轴尺寸', () => {
    const style = flexDefinition.style!(makeNode({ width: 120 }), {
      isRoot: false,
      parent: makeNode({ direction: 'row' }),
    })
    expect(style.flex).toBe('0 0 120px')
  })

  it('父级为 column 时 height 作为固定主轴尺寸', () => {
    const style = flexDefinition.style!(makeNode({ height: 90 }), {
      isRoot: false,
      parent: makeNode({ direction: 'column' }),
    })
    expect(style.flex).toBe('0 0 90px')
  })

  it('只设置交叉轴尺寸时仍可 flex 撑满主轴', () => {
    const style = flexDefinition.style!(makeNode({ height: 90 }), {
      isRoot: false,
      parent: makeNode({ direction: 'row' }),
    })
    expect(style.flex).toBe('1 1 0%')
    expect(style.height).toBe(90)
  })

  it('根节点不应用 flex 简写', () => {
    const style = flexDefinition.style!(makeNode({ width: 300 }), {
      isRoot: true,
    })
    expect(style.flex).toBeUndefined()
    expect(style.width).toBe(300)
  })
})

describe('flexDefinition.render', () => {
  it('渲染文字并应用颜色与字号', () => {
    const html = renderToStaticMarkup(
      <>
        {flexDefinition.render!({
          node: makeNode({ text: '你好', textColor: '#00ff00', fontSize: 20 }),
          children: null,
          isRoot: false,
        })}
      </>,
    )

    expect(html).toContain('你好')
    expect(html).toContain('color:#00ff00')
    expect(html).toContain('font-size:20px')
  })

  it('字号支持 rem 等单位', () => {
    const html = renderToStaticMarkup(
      <>
        {flexDefinition.render!({
          node: makeNode({ text: '你好', fontSize: 1.5, fontSizeUnit: 'rem' }),
          children: null,
          isRoot: false,
        })}
      </>,
    )

    expect(html).toContain('font-size:1.5rem')
  })

  it('没有文字也没有子节点时显示空态', () => {
    const html = renderToStaticMarkup(
      <>
        {flexDefinition.render!({
          node: makeNode(),
          children: null,
          isRoot: false,
        })}
      </>,
    )
    expect(html).toContain('空容器')
  })

  it('有文字时不显示空态占位', () => {
    const html = renderToStaticMarkup(
      <>
        {flexDefinition.render!({
          node: makeNode({ text: '内容' }),
          children: null,
          isRoot: false,
        })}
      </>,
    )
    expect(html).not.toContain('空容器')
  })
})

describe('flexDefinition.normalizeProps', () => {
  it('校正非法值并保留合法的新属性', () => {
    const props = flexDefinition.normalizeProps!({
      direction: 'bad',
      flex: 'x',
      gap: -1,
      background: '#123456',
      text: '文字',
      textColor: '',
      fontSize: '18',
      fontSizeUnit: 'rem',
      width: '200',
      height: 'oops',
      alignItems: 'center',
      justifyContent: 'space-between',
      overflowX: 'auto',
      overflowY: 'bad',
    })

    expect(props).toEqual({
      direction: 'column',
      flex: 1,
      gap: 8,
      background: '#123456',
      text: '文字',
      textColor: undefined,
      fontSize: 18,
      fontSizeUnit: 'rem',
      width: 200,
      height: undefined,
      alignItems: 'center',
      justifyContent: 'space-between',
      overflowX: 'auto',
      overflowY: undefined,
      onClickApis: undefined,
    })
  })

  it('兼容旧的单个 onClickApi 字段', () => {
    const props = flexDefinition.normalizeProps!({ onClickApi: 'ping' })
    expect(props.onClickApis).toEqual(['ping'])
  })

  it('保留多个 onClickApis 并过滤非法值', () => {
    const props = flexDefinition.normalizeProps!({
      onClickApis: ['a', '', 1, 'b'],
    })
    expect(props.onClickApis).toEqual(['a', 'b'])
  })
})
