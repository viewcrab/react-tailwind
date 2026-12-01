import { describe, expect, it } from 'vitest'

import { buttonDefinition } from './button'

describe('buttonDefinition.normalizeProps', () => {
  it('保留合法的宽高并忽略非法值', () => {
    const props = buttonDefinition.normalizeProps!({
      text: '提交',
      buttonType: 'default',
      fontSize: '1.25',
      fontSizeUnit: 'rem',
      width: '120',
      height: 'oops',
      onClickApis: ['submit', ''],
    })

    expect(props.text).toBe('提交')
    expect(props.buttonType).toBe('default')
    expect(props.fontSize).toBe(1.25)
    expect(props.fontSizeUnit).toBe('rem')
    expect(props.width).toBe(120)
    expect(props.height).toBeUndefined()
    expect(props.onClickApis).toEqual(['submit'])
  })
})
