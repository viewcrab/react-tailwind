import type {
  ApiMethod,
  FlexAlign,
  FlexDirection,
  FlexJustify,
  OverflowValue,
  SizeUnit,
} from './types'

export const DIRECTION_OPTIONS: { label: string; value: FlexDirection }[] = [
  { label: '横向 row', value: 'row' },
  { label: '纵向 column', value: 'column' },
  { label: '无 none', value: 'none' },
]

export const ALIGN_OPTIONS: { label: string; value: FlexAlign }[] = [
  { label: '起始 flex-start', value: 'flex-start' },
  { label: '居中 center', value: 'center' },
  { label: '末尾 flex-end', value: 'flex-end' },
  { label: '拉伸 stretch', value: 'stretch' },
  { label: '基线 baseline', value: 'baseline' },
]

export const JUSTIFY_OPTIONS: { label: string; value: FlexJustify }[] = [
  { label: '起始 flex-start', value: 'flex-start' },
  { label: '居中 center', value: 'center' },
  { label: '末尾 flex-end', value: 'flex-end' },
  { label: '两端 space-between', value: 'space-between' },
  { label: '环绕 space-around', value: 'space-around' },
  { label: '均分 space-evenly', value: 'space-evenly' },
]

export const SIZE_UNIT_OPTIONS: { label: string; value: SizeUnit }[] = [
  { label: 'px', value: 'px' },
  { label: '%', value: '%' },
  { label: 'vw', value: 'vw' },
  { label: 'vh', value: 'vh' },
  { label: 'rem', value: 'rem' },
  { label: 'em', value: 'em' },
]

export const OVERFLOW_OPTIONS: { label: string; value: OverflowValue }[] = [
  { label: '自动 auto', value: 'auto' },
  { label: '滚动 scroll', value: 'scroll' },
  { label: '隐藏 hidden', value: 'hidden' },
  { label: '可见 visible', value: 'visible' },
  { label: '裁剪 clip', value: 'clip' },
]

export const API_METHOD_OPTIONS: { label: string; value: ApiMethod }[] = [
  { label: 'GET', value: 'GET' },
  { label: 'POST', value: 'POST' },
  { label: 'PUT', value: 'PUT' },
  { label: 'PATCH', value: 'PATCH' },
  { label: 'DELETE', value: 'DELETE' },
]
