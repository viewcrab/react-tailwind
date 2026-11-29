import { InputNumber, Select, Space, Typography } from 'antd'
import type { ReactNode } from 'react'

import {
  parseColor,
  toHexColor,
  toRgbaString,
  type RgbaColor,
} from '../color'
import { toOptionalNumber } from '../normalize'
import { SIZE_UNIT_OPTIONS } from '../options'
import type { SizeUnit } from '../types'

/** 属性抽屉里的字段容器 */
export function Field({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <div className="lnp-settings__field">
      <Typography.Text strong>{title}</Typography.Text>
      {children}
    </div>
  )
}

/**
 * 把下拉弹层挂到定位过的属性字段内（.lnp-settings__field 设置了 position: relative）。
 * 避免页面存在缩放 / transform 时，body 级弹层坐标与弹层容器坐标系不一致，
 * 导致 rc-trigger 残留 -1000vw 之类的离屏定位。
 */
export function getFieldPopupContainer(triggerNode: HTMLElement): HTMLElement {
  return (
    triggerNode.closest<HTMLElement>(
      '.lnp-settings__field, .lnp-settings__root',
    ) ?? triggerNode.ownerDocument.body
  )
}

/**
 * 宽 / 高输入：数值 + 单位（px / % / vw / vh / rem / em）。
 * 单位缺省为 px，保留原有的数值语义。
 */
export function SizeInput({
  value,
  unit,
  onChange,
  placeholder = '自动',
  min = 0,
  max = 4000,
  step = 10,
}: {
  value: number | undefined
  unit: SizeUnit | undefined
  onChange: (value: number | undefined, unit: SizeUnit) => void
  placeholder?: string
  min?: number
  max?: number
  step?: number
}) {
  const currentUnit = unit ?? 'px'

  return (
    <Space.Compact className="lnp-size-input" style={{ width: '100%' }}>
      <InputNumber
        min={min}
        max={max}
        step={step}
        value={value ?? null}
        placeholder={placeholder}
        style={{ flex: 1, minWidth: 0 }}
        onChange={(next) => {
          onChange(toOptionalNumber(next), currentUnit)
        }}
      />
      <Select<SizeUnit>
        value={currentUnit}
        options={SIZE_UNIT_OPTIONS}
        popupMatchSelectWidth={false}
        style={{ width: 65, flex: 'none' }}
        getPopupContainer={getFieldPopupContainer}
        onChange={(next) => {
          onChange(value, next)
        }}
      />
    </Space.Compact>
  )
}

/**
 * 颜色输入：棋盘格预览 + 原生取色器 + 文本输入 + 透明度滑杆。
 * 支持 #rrggbb / rgba(...) 等 CSS 颜色；留空表示不设置。
 * 不使用 antd ColorPicker 弹层，保证始终可见。
 */
export function ColorField({
  value,
  onChange,
}: {
  value: string | undefined
  onChange: (value: string | undefined) => void
}) {
  const parsed = parseColor(value)
  const base: RgbaColor = parsed ?? { r: 255, g: 255, b: 255, a: 1 }
  const alphaPercent = Math.round(base.a * 100)

  const emit = (next: RgbaColor) => {
    // 不透明时保留更易读的 hex，有透明度时输出 rgba
    onChange(next.a >= 1 ? toHexColor(next) : toRgbaString(next))
  }

  return (
    <div className="lnp-settings__color">
      <div className="lnp-settings__color-row">
        <span
          className="lnp-settings__color-preview"
          title={value ?? '未设置'}
          aria-hidden="true"
        >
          <span
            className="lnp-settings__color-preview-inner"
            style={{ backgroundColor: value ?? 'transparent' }}
          />
        </span>

        <input
          type="color"
          className="lnp-settings__color-input"
          aria-label="选择颜色"
          value={toHexColor(base)}
          onChange={(event) => {
            const next = parseColor(event.target.value)
            if (next) {
              emit({ ...next, a: base.a })
            }
          }}
        />

        <input
          type="text"
          className="lnp-settings__color-text"
          aria-label="颜色值"
          title="支持 #hex / rgb() / rgba()，留空表示不设置"
          placeholder="未设置（支持 rgba）"
          value={value ?? ''}
          onChange={(event) => {
            const next = event.target.value.trim()
            onChange(next.length > 0 ? next : undefined)
          }}
        />
      </div>

      <div className="lnp-settings__color-alpha">
        <input
          type="range"
          className="lnp-settings__color-range"
          aria-label="透明度"
          min={0}
          max={100}
          step={1}
          value={alphaPercent}
          onChange={(event) => {
            emit({ ...base, a: Number(event.target.value) / 100 })
          }}
        />
        <span className="lnp-settings__color-alpha-value">
          {alphaPercent}%
        </span>
      </div>
    </div>
  )
}
