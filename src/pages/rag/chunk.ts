/** 与 py/app.py 一致的文本清洗 / 切分规则 */

export const DEFAULT_CHUNK_SIZE = 512
export const DEFAULT_CHUNK_OVERLAP = 0

/** 逐行去首尾空格，连续空行压缩为两行，整体 trim */
export function cleanText(text: string): string {
  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  const lines = normalized.split('\n').map((line) => line.trim())
  let result = lines.join('\n')
  while (result.includes('\n\n\n')) {
    result = result.replace(/\n\n\n/g, '\n\n')
  }
  return result.trim()
}

/**
 * 固定长度切分（对应 app.py 的 chunk_text）：
 * 每段最多 size 个字符，step = size - overlap，最后一段可能不足 size。
 */
export function chunkText(
  text: string,
  size = DEFAULT_CHUNK_SIZE,
  overlap = DEFAULT_CHUNK_OVERLAP,
): string[] {
  const cleaned = cleanText(text)
  if (!cleaned) {
    return []
  }

  const maxSize = Math.max(1, Math.floor(size))
  const safeOverlap = Math.max(0, Math.min(Math.floor(overlap), maxSize - 1))
  const step = Math.max(1, maxSize - safeOverlap)
  const chunks: string[] = []

  for (let start = 0; start < cleaned.length; start += step) {
    const piece = cleaned.slice(start, start + maxSize).trim()
    if (piece) {
      chunks.push(piece)
    }
    if (start + maxSize >= cleaned.length) {
      break
    }
  }
  return chunks
}
