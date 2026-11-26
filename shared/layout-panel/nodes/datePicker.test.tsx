import { render, waitFor } from '@testing-library/react'
import dayjs from 'dayjs'
import { describe, expect, it, vi } from 'vitest'

import LayoutPreview from '../components/LayoutPreview'
import type { LayoutNode } from '../types'
import {
  createDefaultRange,
  datePickerDefinition,
  isDatePickerType,
  isRangeType,
  normalizeSingleDateValue,
  normalizeTimeString,
} from './datePicker'

describe('datePickerDefinition.normalizeProps', () => {
  it('非法类型回退到单个日期，并清理区间属性', () => {
    const props = datePickerDefinition.normalizeProps!({
      pickerType: 'week',
      binding: 'day',
      startBinding: 'start',
      endBinding: 'end',
      defaultRangeStart: '-1',
      defaultRangeEnd: 1,
      startTime: '08:00:00',
      required: 'true',
      width: '240',
      onChangeApis: ['search', ''],
    })

    expect(props.pickerType).toBe('date')
    expect(props.binding).toBe('day')
    expect(props.startBinding).toBeUndefined()
    expect(props.endBinding).toBeUndefined()
    expect(props.defaultRangeStart).toBeUndefined()
    expect(props.defaultRangeEnd).toBeUndefined()
    expect(props.startTime).toBeUndefined()
    expect(props.endTime).toBeUndefined()
    expect(props.required).toBe(false)
    expect(props.width).toBe(240)
    expect(props.onChangeApis).toEqual(['search'])
  })

  it('区间类型保留两个绑定与默认偏移', () => {
    const props = datePickerDefinition.normalizeProps!({
      pickerType: 'dateRange',
      binding: 'day',
      startBinding: 'start',
      endBinding: 'end',
      defaultRangeStart: '-1',
      defaultRangeEnd: '1',
      startTime: '08:00',
      endTime: '20:30:15',
      required: true,
    })

    expect(props).toMatchObject({
      pickerType: 'dateRange',
      startBinding: 'start',
      endBinding: 'end',
      defaultRangeStart: -1,
      defaultRangeEnd: 1,
      startTime: '08:00',
      endTime: '20:30:15',
      required: true,
    })
    expect(props.binding).toBeUndefined()
  })
})

describe('createDefaultRange', () => {
  it('[-1, 1] 生成昨天 00:00:00 到明天 23:59:59', () => {
    const range = createDefaultRange(-1, 1, '00:00:00', '23:59:59')
    const today = dayjs()

    expect(range).not.toBeNull()
    expect(range?.start.isSame(today.subtract(1, 'day'), 'day')).toBe(true)
    expect(range?.start.format('HH:mm:ss')).toBe('00:00:00')
    expect(range?.end.isSame(today.add(1, 'day'), 'day')).toBe(true)
    expect(range?.end.format('HH:mm:ss')).toBe('23:59:59')
  })

  it('[0, 0] 表示今天，并应用自定义时间边界', () => {
    const range = createDefaultRange(0, 0, '08:00:00', '18:30:00')
    const today = dayjs()

    expect(range?.start.isSame(today, 'day')).toBe(true)
    expect(range?.end.isSame(today, 'day')).toBe(true)
    expect(range?.start.format('HH:mm:ss')).toBe('08:00:00')
    expect(range?.end.format('HH:mm:ss')).toBe('18:30:00')
  })

  it('只设置一端时另一端按今天计算', () => {
    const range = createDefaultRange(undefined, 0, '00:00:00', '23:59:59')

    expect(range?.start.isSame(dayjs(), 'day')).toBe(true)
    expect(range?.end.isSame(dayjs(), 'day')).toBe(true)
  })

  it('未设置偏移时返回 null', () => {
    expect(
      createDefaultRange(undefined, undefined, '00:00:00', '23:59:59'),
    ).toBeNull()
  })
})

describe('normalizeSingleDateValue', () => {
  it('单个日期绑定 YYYY-MM-DD 00:00:00', () => {
    const picked = dayjs('2026-11-14 15:20:30')

    expect(
      normalizeSingleDateValue(picked, false)?.format('YYYY-MM-DD HH:mm:ss'),
    ).toBe('2026-11-14 00:00:00')
  })

  it('日期时间保留选择的时间', () => {
    const picked = dayjs('2026-11-14 15:20:30')

    expect(
      normalizeSingleDateValue(picked, true)?.format('YYYY-MM-DD HH:mm:ss'),
    ).toBe('2026-11-14 15:20:30')
  })
})

describe('normalizeTimeString', () => {
  it('补全 HH:mm 为 HH:mm:ss', () => {
    expect(normalizeTimeString('08:30', '00:00:00')).toBe('08:30:00')
  })

  it('非法时间回退到默认值', () => {
    expect(normalizeTimeString('25:00', '00:00:00')).toBe('00:00:00')
    expect(normalizeTimeString('abc', '23:59:59')).toBe('23:59:59')
    expect(normalizeTimeString(undefined, '23:59:59')).toBe('23:59:59')
  })
})

describe('类型判断', () => {
  it('识别日期与区间类型', () => {
    expect(isDatePickerType('dateRange')).toBe(true)
    expect(isDatePickerType('week')).toBe(false)
    expect(isRangeType('date')).toBe(false)
    expect(isRangeType('datetimeRange')).toBe(true)
  })
})

describe('预览中的默认区间', () => {
  it('自动把 [0, 0] 写入开始 / 结束参数', async () => {
    const onParamChange = vi.fn()
    const node: LayoutNode = {
      id: 'date-picker',
      type: 'datePicker',
      props: {
        pickerType: 'dateRange',
        startBinding: 'start',
        endBinding: 'end',
        defaultRangeStart: 0,
        defaultRangeEnd: 0,
      },
      children: [],
    }

    render(<LayoutPreview node={node} onParamChange={onParamChange} />)

    await waitFor(() => {
      expect(onParamChange).toHaveBeenCalledWith(
        'start',
        expect.stringMatching(/ 00:00:00$/),
      )
      expect(onParamChange).toHaveBeenCalledWith(
        'end',
        expect.stringMatching(/ 23:59:59$/),
      )
    })
  })
})
