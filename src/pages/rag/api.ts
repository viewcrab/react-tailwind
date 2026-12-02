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

export const DEFAULT_API_BASE = '/rag-api'

function normalizeBase(base: string): string {
  const trimmed = base.trim()
  if (!trimmed) {
    return ''
  }
  return trimmed.replace(/\/+$/, '')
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
