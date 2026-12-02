/** py/app.py 暴露的 RAG 接口封装 */

export interface RagHealth {
  status: string
  db: string
  collection: string
  chunks: number
  chunk_size: number
  embedding_model: string
  embedding_dim: number | null
}

export interface RagUploadResult {
  filename: string
  file_type: string
  chars: number
  chunks: number
  replaced_old_chunks: number
  chunk_size: number
  elapsed_seconds: number
}

export interface RagSearchHit {
  score: number
  source: string
  file_type: string
  chunk_index: number
  text: string
}

export interface RagSearchResult {
  query: string
  top_k: number
  hits: RagSearchHit[]
}

export interface RagImageRecord {
  id: string
  filename: string
  /** 后端返回的相对地址，需要拼上 API base */
  url: string
  mime: string
  width: number | null
  height: number | null
  size: number
  original_size: number | null
  phash?: string | null
  /** Qwen2.5-VL 生成的中文描述 */
  caption?: string | null
  /** 描述生成失败时的原因（不影响图片入库） */
  caption_error?: string
  created_at: number
  /** 同 id 覆盖时为 true */
  replaced?: boolean
}

export interface RagImageHashHit extends RagImageRecord {
  /** 旧版 dHash 查询时的汉明距离 */
  distance?: number
  /** 原始余弦相似度（CLIP 不同图片通常有 0.5 左右基线） */
  cosine?: number
  /** 归一化后的相似度：0.5 基线映射为 0%，1.0 映射为 100% */
  score: number
}

export interface RagImageHashResult {
  hash?: string
  threshold?: number
  mode?: string
  /** 向量检索使用的最小余弦值 */
  min_cosine?: number
  /** 归一化基线（默认 0.5） */
  baseline?: number
  hits: RagImageHashHit[]
}

export interface RagImageReindexResult {
  total: number
  indexed: number
  failed: number
  errors: string[]
  collection: string
  model: string
}

export interface RagCaptionReindexResult extends RagImageReindexResult {
  ollama: string
}

export interface RagImageSearchResult {
  id: string
  hits: RagImageRecord[]
}

export interface RagImageList {
  items: RagImageRecord[]
}

export const DEFAULT_API_BASE = '/rag-api'

function normalizeBase(base: string): string {
  const trimmed = base.trim()
  if (!trimmed) {
    return ''
  }
  return trimmed.replace(/\/+$/, '')
}

/** 把后端返回的相对资源地址拼成可访问地址 */
export function resolveAssetUrl(base: string, path: string): string {
  if (/^https?:\/\//i.test(path)) {
    return path
  }
  return `${normalizeBase(base)}${path}`
}

/** 统一转换接口错误信息 */
export function toRagErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    if (
      error.name === 'TypeError' ||
      error.message === 'Failed to fetch' ||
      error.message.includes('NetworkError')
    ) {
      return '无法连接 RAG 服务：请确认已在 py 目录启动 app.py（默认 127.0.0.1:5000），并检查接口地址。'
    }
    return error.message
  }
  return '请求失败，请稍后重试'
}

interface ApiErrorBody {
  error?: string
}

async function requestJson<T>(
  base: string,
  path: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(`${normalizeBase(base)}${path}`, init)
  const data: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    const message =
      data !== null && typeof data === 'object'
        ? (data as ApiErrorBody).error
        : undefined
    throw new Error(message || `请求失败（HTTP ${response.status}）`)
  }
  return data as T
}

export function getHealth(base: string): Promise<RagHealth> {
  return requestJson<RagHealth>(base, '/health')
}

export function uploadDocument(
  base: string,
  file: File,
  replace = true,
): Promise<RagUploadResult> {
  const form = new FormData()
  form.append('file', file)
  form.append('replace', replace ? 'true' : 'false')

  return requestJson<RagUploadResult>(base, '/upload', {
    method: 'POST',
    body: form,
  })
}

export function searchChunks(
  base: string,
  query: string,
  topK: number,
): Promise<RagSearchResult> {
  return requestJson<RagSearchResult>(base, '/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, top_k: topK }),
  })
}

export interface UploadImageParams {
  id: string
  file: Blob
  filename: string
  width: number
  height: number
  originalSize: number
  /** 客户端计算的 64 位 dHash，用于上传图片搜索 */
  phash?: string
}

export function uploadImage(
  base: string,
  params: UploadImageParams,
): Promise<RagImageRecord> {
  const form = new FormData()
  form.append('id', params.id)
  form.append('file', params.file, params.filename)
  form.append('width', String(params.width))
  form.append('height', String(params.height))
  form.append('original_size', String(params.originalSize))
  if (params.phash) {
    form.append('phash', params.phash)
  }

  return requestJson<RagImageRecord>(base, '/images', {
    method: 'POST',
    body: form,
  })
}

export function searchImagesByHash(
  base: string,
  hash: string,
  threshold = 10,
): Promise<RagImageHashResult> {
  return requestJson<RagImageHashResult>(base, '/images/search-by-image', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ hash, threshold }),
  })
}

/** 上传图片，由服务端转成 CLIP 向量后在 Milvus 中检索 */
export function searchImagesByImageFile(
  base: string,
  file: File,
  topK = 10,
): Promise<RagImageHashResult> {
  const form = new FormData()
  form.append('file', file, file.name)
  form.append('top_k', String(topK))

  return requestJson<RagImageHashResult>(base, '/images/search-by-image', {
    method: 'POST',
    body: form,
  })
}

/** 文字描述 → CLIP 文本向量 → 搜索相近图片 */
export function searchImagesByText(
  base: string,
  query: string,
  topK = 10,
): Promise<RagImageHashResult> {
  return requestJson<RagImageHashResult>(base, '/images/search-by-text', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, top_k: topK }),
  })
}

/** 为所有已入库图片重建 CLIP 向量 */
export function reindexImages(
  base: string,
): Promise<RagImageReindexResult> {
  return requestJson<RagImageReindexResult>(base, '/images/reindex', {
    method: 'POST',
  })
}

/** 用 Qwen2.5-VL（Ollama）重新生成所有图片描述 */
export function reindexCaptions(
  base: string,
): Promise<RagCaptionReindexResult> {
  return requestJson<RagCaptionReindexResult>(
    base,
    '/images/reindex-captions',
    { method: 'POST' },
  )
}

export function searchImageById(
  base: string,
  id: string,
): Promise<RagImageSearchResult> {
  return requestJson<RagImageSearchResult>(base, '/images/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id }),
  })
}

export function listImages(
  base: string,
  limit = 12,
): Promise<RagImageList> {
  return requestJson<RagImageList>(base, `/images?limit=${limit}`)
}
