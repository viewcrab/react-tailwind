/** 颜色解析工具：支持 #rgb / #rrggbb / #rrggbbaa / rgb() / rgba() */

export interface RgbaColor {
  r: number
  g: number
  b: number
  /** 0 ~ 1 */
  a: number
}

const HEX_SHORT = /^#([0-9a-f]{3})$/i
const HEX_LONG = /^#([0-9a-f]{6})$/i
const HEX_ALPHA = /^#([0-9a-f]{8})$/i
const RGB_FN =
  /^rgba?\(\s*([0-9.]+%?)\s*[, ]\s*([0-9.]+%?)\s*[, ]\s*([0-9.]+%?)\s*(?:[,/]\s*([0-9.]+%?)\s*)?\)$/i

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function parseChannel(value: string): number {
  if (value.endsWith('%')) {
    return clamp((Number.parseFloat(value) / 100) * 255, 0, 255)
  }
  return clamp(Number.parseFloat(value), 0, 255)
}

function parseAlpha(value: string | undefined): number {
  if (value === undefined || value === '') {
    return 1
  }
  if (value.endsWith('%')) {
    return clamp(Number.parseFloat(value) / 100, 0, 1)
  }
  return clamp(Number.parseFloat(value), 0, 1)
}

/** 解析 CSS 颜色；无法识别时返回 null（调用方保留原始字符串即可） */
export function parseColor(value: string | undefined): RgbaColor | null {
  if (!value) {
    return null
  }
  const input = value.trim().toLowerCase()

  if (input === 'transparent') {
    return { r: 0, g: 0, b: 0, a: 0 }
  }

  const short = input.match(HEX_SHORT)
  if (short) {
    const digits = short[1].split('').map((char) => char + char)
    return {
      r: Number.parseInt(digits[0], 16),
      g: Number.parseInt(digits[1], 16),
      b: Number.parseInt(digits[2], 16),
      a: 1,
    }
  }

  const long = input.match(HEX_LONG)
  if (long) {
    return {
      r: Number.parseInt(long[1].slice(0, 2), 16),
      g: Number.parseInt(long[1].slice(2, 4), 16),
      b: Number.parseInt(long[1].slice(4, 6), 16),
      a: 1,
    }
  }

  const withAlpha = input.match(HEX_ALPHA)
  if (withAlpha) {
    return {
      r: Number.parseInt(withAlpha[1].slice(0, 2), 16),
      g: Number.parseInt(withAlpha[1].slice(2, 4), 16),
      b: Number.parseInt(withAlpha[1].slice(4, 6), 16),
      a: clamp(Number.parseInt(withAlpha[1].slice(6, 8), 16) / 255, 0, 1),
    }
  }

  const rgb = input.match(RGB_FN)
  if (rgb) {
    return {
      r: parseChannel(rgb[1]),
      g: parseChannel(rgb[2]),
      b: parseChannel(rgb[3]),
      a: parseAlpha(rgb[4]),
    }
  }

  return null
}

/** 转成 #rrggbb（用于原生取色器） */
export function toHexColor(color: RgbaColor): string {
  const toHex = (channel: number) =>
    Math.round(clamp(channel, 0, 255))
      .toString(16)
      .padStart(2, '0')
  return `#${toHex(color.r)}${toHex(color.g)}${toHex(color.b)}`
}

/** 转成 rgba(r, g, b, a)，alpha 保留两位小数 */
export function toRgbaString(color: RgbaColor): string {
  const r = Math.round(clamp(color.r, 0, 255))
  const g = Math.round(clamp(color.g, 0, 255))
  const b = Math.round(clamp(color.b, 0, 255))
  const a = Math.round(clamp(color.a, 0, 1) * 100) / 100
  return `rgba(${r}, ${g}, ${b}, ${a})`
}
