/**
 * 使用 @jsquash/webp（Squoosh 的 WebAssembly 编码器）在浏览器端把图片压缩成 WebP。
 * 缩放用 Canvas，最终编码由 WASM 完成。
 */
import encodeWebp, {
  init as initWebpEncoder,
} from '@jsquash/webp/encode.js'
import wasmUrl from '@jsquash/webp/codec/enc/webp_enc.wasm?url'

export interface CompressOptions {
  /** 0-100，默认 75 */
  quality?: number
  /** 最长边像素，超过则等比缩小，默认 1600 */
  maxEdge?: number
}

export interface CompressedImage {
  blob: Blob
  width: number
  height: number
  originalSize: number
  originalWidth: number
  originalHeight: number
}

let encoderReady: Promise<void> | null = null

/** 加载并初始化 WASM 编码器（只初始化一次） */
function ensureEncoder(): Promise<void> {
  if (!encoderReady) {
    encoderReady = (async () => {
      const response = await fetch(wasmUrl)
      if (!response.ok) {
        throw new Error('WASM 编码器加载失败')
      }
      const module = await WebAssembly.compile(await response.arrayBuffer())
      // encode.js 的 init 实际支持传入 WebAssembly.Module，类型声明未覆盖
      const init = initWebpEncoder as unknown as (
        module: WebAssembly.Module,
      ) => Promise<unknown>
      await init(module)
    })().catch((error: unknown) => {
      encoderReady = null
      throw error
    })
  }
  return encoderReady
}

export async function compressImage(
  file: File,
  options: CompressOptions = {},
): Promise<CompressedImage> {
  const quality = Math.min(100, Math.max(1, Math.round(options.quality ?? 75)))
  const maxEdge = Math.max(64, Math.round(options.maxEdge ?? 1600))

  const bitmap = await createImageBitmap(file)
  try {
    const scale = Math.min(
      1,
      maxEdge / Math.max(bitmap.width, bitmap.height),
    )
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) {
      throw new Error('当前浏览器不支持 Canvas，无法压缩图片')
    }
    context.drawImage(bitmap, 0, 0, width, height)
    const imageData = context.getImageData(0, 0, width, height)

    await ensureEncoder()
    const buffer = await encodeWebp(imageData, { quality })

    return {
      blob: new Blob([buffer], { type: 'image/webp' }),
      width,
      height,
      originalSize: file.size,
      originalWidth: bitmap.width,
      originalHeight: bitmap.height,
    }
  } finally {
    bitmap.close?.()
  }
}

export function formatBytes(size: number | null | undefined): string {
  if (size === null || size === undefined) {
    return '-'
  }
  if (size < 1024) {
    return `${size} B`
  }
  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`
  }
  return `${(size / 1024 / 1024).toFixed(2)} MB`
}
