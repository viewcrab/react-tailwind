import {
  Alert,
  App,
  Button,
  Card,
  Descriptions,
  Divider,
  Empty,
  Image,
  Input,
  InputNumber,
  Space,
  Tag,
  Typography,
  Upload,
} from 'antd'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { UploadProps } from 'antd'

import {
  listImages,
  reindexCaptions,
  reindexImages,
  resolveAssetUrl,
  searchImageById,
  searchImagesByImageFile,
  searchImagesByText,
  toRagErrorMessage,
  uploadImage,
} from './api'
import type { RagImageHashHit, RagImageRecord } from './api'
import { compressImage, formatBytes } from './imageCompress'
import type { CompressedImage } from './imageCompress'

interface ImagePanelProps {
  apiBase: string
}

function ImageRecord({ base, record }: { base: string; record: RagImageRecord }) {
  return (
    <div className="rag-image__record">
      <Image
        src={resolveAssetUrl(base, record.url)}
        width={240}
        alt={record.id}
      />
      <Descriptions
        size="small"
        column={1}
        items={[
          {
            key: 'id',
            label: 'id',
            children: <Tag color="blue">{record.id}</Tag>,
          },
          {
            key: 'caption',
            label: '描述',
            children: record.caption || '—',
          },
          {
            key: 'size',
            label: '尺寸',
            children:
              record.width && record.height
                ? `${record.width} × ${record.height}`
                : '-',
          },
          {
            key: 'bytes',
            label: '大小',
            children: `${formatBytes(record.size)}${
              record.original_size
                ? `（原始 ${formatBytes(record.original_size)}）`
                : ''
            }`,
          },
          {
            key: 'time',
            label: '入库时间',
            children: new Date(record.created_at * 1000).toLocaleString(
              'zh-CN',
            ),
          },
          { key: 'file', label: '文件', children: record.filename },
        ]}
      />
    </div>
  )
}

/** 图片上传拆分：输入 id、WASM 压缩、确认插入，按 id 查询 */
export default function ImagePanel({ apiBase }: ImagePanelProps) {
  const { message } = App.useApp()

  const [imageId, setImageId] = useState('')
  const [sourceFile, setSourceFile] = useState<File | null>(null)
  const [originalPreview, setOriginalPreview] = useState<string | null>(null)
  const [compressed, setCompressed] = useState<CompressedImage | null>(null)
  const [compressedPreview, setCompressedPreview] = useState<string | null>(
    null,
  )
  const [quality, setQuality] = useState(75)
  const [maxEdge, setMaxEdge] = useState(1600)
  const [compressing, setCompressing] = useState(false)
  const [compressError, setCompressError] = useState<string | null>(null)

  const [inserting, setInserting] = useState(false)
  const [insertError, setInsertError] = useState<string | null>(null)
  const [inserted, setInserted] = useState<RagImageRecord | null>(null)

  const [queryId, setQueryId] = useState('')
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)
  const [searchHits, setSearchHits] = useState<RagImageRecord[] | null>(null)

  const [hashSearching, setHashSearching] = useState(false)
  const [hashError, setHashError] = useState<string | null>(null)
  const [hashHits, setHashHits] = useState<RagImageHashHit[] | null>(null)

  const [textQuery, setTextQuery] = useState('')
  const [textSearching, setTextSearching] = useState(false)
  const [textError, setTextError] = useState<string | null>(null)

  const [reindexing, setReindexing] = useState(false)
  const [reindexError, setReindexError] = useState<string | null>(null)
  const [captionReindexing, setCaptionReindexing] = useState(false)
  const [captionReindexError, setCaptionReindexError] = useState<
    string | null
  >(null)

  const [recent, setRecent] = useState<RagImageRecord[]>([])
  const [recentLoading, setRecentLoading] = useState(false)
  const [recentError, setRecentError] = useState<string | null>(null)

  const originalUrlRef = useRef<string | null>(null)
  const compressedUrlRef = useRef<string | null>(null)

  const clearCompressed = () => {
    if (compressedUrlRef.current) {
      URL.revokeObjectURL(compressedUrlRef.current)
      compressedUrlRef.current = null
    }
    setCompressed(null)
    setCompressedPreview(null)
  }

  useEffect(
    () => () => {
      if (originalUrlRef.current) {
        URL.revokeObjectURL(originalUrlRef.current)
      }
      if (compressedUrlRef.current) {
        URL.revokeObjectURL(compressedUrlRef.current)
      }
    },
    [],
  )

  const loadRecent = useCallback(async () => {
    setRecentLoading(true)
    setRecentError(null)
    try {
      const data = await listImages(apiBase, 12)
      setRecent(data.items)
    } catch (error) {
      setRecent([])
      setRecentError(toRagErrorMessage(error))
    } finally {
      setRecentLoading(false)
    }
  }, [apiBase])

  useEffect(() => {
    void loadRecent()
  }, [loadRecent])

  const runCompress = async (file: File) => {
    setCompressing(true)
    setCompressError(null)
    setInserted(null)
    try {
      const result = await compressImage(file, { quality, maxEdge })
      if (compressedUrlRef.current) {
        URL.revokeObjectURL(compressedUrlRef.current)
      }
      const url = URL.createObjectURL(result.blob)
      compressedUrlRef.current = url
      setCompressed(result)
      setCompressedPreview(url)
    } catch (error) {
      clearCompressed()
      setCompressError(
        error instanceof Error
          ? `压缩失败：${error.message}`
          : '压缩失败，请重试',
      )
    } finally {
      setCompressing(false)
    }
  }

  const beforeUpload: UploadProps['beforeUpload'] = (file) => {
    if (!file.type.startsWith('image/')) {
      message.error('请选择图片文件（png / jpg / webp）')
      return Upload.LIST_IGNORE
    }

    if (originalUrlRef.current) {
      URL.revokeObjectURL(originalUrlRef.current)
    }
    const url = URL.createObjectURL(file)
    originalUrlRef.current = url
    setOriginalPreview(url)
    setSourceFile(file)
    setInsertError(null)
    void runCompress(file)
    return false
  }

  const handleInsert = async () => {
    const id = imageId.trim()
    if (!id) {
      message.warning('请先填写图片 id')
      return
    }
    if (!compressed) {
      message.warning('请先选择图片并完成压缩')
      return
    }

    setInserting(true)
    setInsertError(null)
    try {
      const record = await uploadImage(apiBase, {
        id,
        file: compressed.blob,
        filename: `${id.replace(/[^\w.-]+/g, '_') || 'image'}.webp`,
        width: compressed.width,
        height: compressed.height,
        originalSize: compressed.originalSize,
      })
      setInserted(record)
      message.success(`图片已按 id「${id}」插入知识库`)
      void loadRecent()
    } catch (error) {
      const text = toRagErrorMessage(error)
      setInsertError(text)
      message.error(text)
    } finally {
      setInserting(false)
    }
  }

  const runImageSearch = async (idInput = queryId) => {
    const id = idInput.trim()
    if (!id) {
      message.warning('请输入要查询的图片 id')
      return
    }

    setSearching(true)
    setSearchError(null)
    try {
      const result = await searchImageById(apiBase, id)
      setSearchHits(result.hits)
    } catch (error) {
      setSearchHits(null)
      setSearchError(toRagErrorMessage(error))
    } finally {
      setSearching(false)
    }
  }

  const runHashSearch = async (file: File) => {
    setHashSearching(true)
    setHashError(null)
    try {
      // 服务端用 CLIP 把图片转成向量，在 Milvus 里做相似度搜索
      const result = await searchImagesByImageFile(apiBase, file, 10)
      setHashHits(result.hits)
      if (result.hits.length === 0) {
        message.info('没有找到相近的图片')
      }
    } catch (error) {
      setHashHits(null)
      setHashError(toRagErrorMessage(error))
    } finally {
      setHashSearching(false)
    }
  }

  const handleReindex = async () => {
    setReindexing(true)
    setReindexError(null)
    try {
      const result = await reindexImages(apiBase)
      message.success(
        `图片向量重建完成：${result.indexed}/${result.total}（${result.model}）`,
      )
      if (result.failed > 0) {
        setReindexError(
          `${result.failed} 张失败：${result.errors[0] ?? '未知错误'}`,
        )
      }
    } catch (error) {
      const text = toRagErrorMessage(error)
      setReindexError(text)
      message.error(text)
    } finally {
      setReindexing(false)
    }
  }

  /** 用 Qwen2.5-VL（Ollama）重建所有图片描述 */
  const handleReindexCaptions = async () => {
    setCaptionReindexing(true)
    setCaptionReindexError(null)
    try {
      const result = await reindexCaptions(apiBase)
      if (result.indexed > 0) {
        message.success(
          `图片描述重建完成：${result.indexed}/${result.total}（${result.model}）`,
        )
        void loadRecent()
      }
      if (result.failed > 0) {
        setCaptionReindexError(
          `${result.failed} 张失败：${result.errors[0] ?? '未知错误'}`,
        )
        if (result.indexed === 0) {
          message.warning('没有生成任何描述，请检查 Ollama 是否启动')
        }
      }
    } catch (error) {
      const text = toRagErrorMessage(error)
      setCaptionReindexError(text)
      message.error(text)
    } finally {
      setCaptionReindexing(false)
    }
  }

  const beforeHashSearch: UploadProps['beforeUpload'] = (file) => {
    if (!file.type.startsWith('image/')) {
      message.error('请选择图片文件（png / jpg / webp）')
      return Upload.LIST_IGNORE
    }
    void runHashSearch(file)
    return false
  }

  /** 文字描述 → CLIP 文本向量 → Milvus 搜图 */
  const runTextSearch = async () => {
    const query = textQuery.trim()
    if (!query) {
      message.warning('请输入图片描述，如：蓝色图标、文档截图')
      return
    }

    setTextSearching(true)
    setTextError(null)
    try {
      const result = await searchImagesByText(apiBase, query, 10)
      setHashHits(result.hits)
      if (result.hits.length === 0) {
        message.info('没有找到相关图片')
      }
    } catch (error) {
      setHashHits(null)
      setTextError(toRagErrorMessage(error))
    } finally {
      setTextSearching(false)
    }
  }

  const compressionRatio =
    compressed && compressed.originalSize > 0
      ? Math.max(
          0,
          Math.round(
            (1 - compressed.blob.size / compressed.originalSize) * 100,
          ),
        )
      : 0

  return (
    <div className="rag-image">
      <div className="rag-page__grid">
        <Card title="上传图片（绑定 id）">
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            <div className="rag-image__id">
              <span>图片 id</span>
              <Input
                value={imageId}
                placeholder="上传时输入 id（如单据号），确认插入时写入知识库"
                onChange={(event) => {
                  setImageId(event.target.value)
                }}
              />
            </div>

            <Upload.Dragger
              accept="image/*"
              multiple={false}
              showUploadList={false}
              disabled={compressing}
              beforeUpload={beforeUpload}
            >
              <p className="ant-upload-text">
                {compressing ? '正在用 WASM 压缩…' : '点击或拖拽图片到此处'}
              </p>
              <p className="ant-upload-hint">
                支持 png / jpg / webp，浏览器端用 WebAssembly 压缩为 WebP
              </p>
            </Upload.Dragger>

            <Space wrap>
              <span>质量</span>
              <InputNumber
                min={5}
                max={100}
                value={quality}
                onChange={(value) => {
                  setQuality(value ?? 75)
                }}
              />
              <span>最长边</span>
              <InputNumber
                min={200}
                max={4000}
                step={100}
                value={maxEdge}
                onChange={(value) => {
                  setMaxEdge(value ?? 1600)
                }}
              />
              <Button
                size="small"
                disabled={!sourceFile || compressing}
                onClick={() => {
                  if (sourceFile) {
                    void runCompress(sourceFile)
                  }
                }}
              >
                重新压缩
              </Button>
            </Space>

            {compressError ? (
              <Alert
                type="error"
                showIcon
                message="压缩失败"
                description={compressError}
              />
            ) : null}

            {originalPreview ? (
              <div className="rag-image__compare">
                <figure className="rag-image__thumb">
                  <Image src={originalPreview} width={150} preview={false} />
                  <figcaption>原图</figcaption>
                </figure>
                <figure className="rag-image__thumb">
                  {compressedPreview ? (
                    <Image src={compressedPreview} width={150} />
                  ) : (
                    <div className="rag-image__placeholder">压缩中…</div>
                  )}
                  <figcaption>WebP</figcaption>
                </figure>
                {compressed ? (
                  <Descriptions
                    size="small"
                    column={1}
                    items={[
                      {
                        key: 'origin',
                        label: '原图',
                        children: `${compressed.originalWidth} × ${compressed.originalHeight} · ${formatBytes(compressed.originalSize)}`,
                      },
                      {
                        key: 'compressed',
                        label: '压缩后',
                        children: `${compressed.width} × ${compressed.height} · ${formatBytes(compressed.blob.size)}（减少 ${compressionRatio}%）`,
                      },
                    ]}
                  />
                ) : null}
              </div>
            ) : null}

            <Button
              type="primary"
              loading={inserting}
              disabled={!compressed || !imageId.trim()}
              onClick={handleInsert}
            >
              确认插入知识库
            </Button>

            {insertError ? (
              <Alert
                type="error"
                showIcon
                message="插入失败"
                description={insertError}
              />
            ) : null}

            {inserted ? (
              <Card size="small" title="已插入">
                <ImageRecord base={apiBase} record={inserted} />
                {inserted.caption_error ? (
                  <Alert
                    type="warning"
                    showIcon
                    message="图片描述生成失败"
                    description={`${inserted.caption_error}（图片已正常入库，可启动 Ollama 后点「重建图片描述」补齐）`}
                  />
                ) : null}
              </Card>
            ) : null}
          </Space>
        </Card>

        <Card title="按 id / 上传图片查询">
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            <Space.Compact style={{ width: '100%' }}>
              <Input
                value={queryId}
                placeholder="输入上传时绑定的图片 id"
                onChange={(event) => {
                  setQueryId(event.target.value)
                }}
                onPressEnter={() => {
                  void runImageSearch()
                }}
              />
              <Button
                type="primary"
                loading={searching}
                onClick={() => {
                  void runImageSearch()
                }}
              >
                查询
              </Button>
            </Space.Compact>

            {searchError ? (
              <Alert
                type="error"
                showIcon
                message="查询失败"
                description={searchError}
              />
            ) : null}

            {searchHits === null ? (
              <Empty description="输入 id 查询绑定的图片" />
            ) : searchHits.length === 0 ? (
              <Empty description={`未找到 id 为「${queryId.trim()}」的图片`} />
            ) : (
              searchHits.map((hit) => (
                <ImageRecord key={hit.id} base={apiBase} record={hit} />
              ))
            )}

            <Divider plain style={{ margin: 0 }}>
              文字描述搜图
            </Divider>

            <Space.Compact style={{ width: '100%' }}>
              <Input
                value={textQuery}
                placeholder="输入图片描述，如：蓝色图标、文档截图"
                onChange={(event) => {
                  setTextQuery(event.target.value)
                }}
                onPressEnter={() => {
                  void runTextSearch()
                }}
              />
              <Button
                type="primary"
                loading={textSearching}
                onClick={() => {
                  void runTextSearch()
                }}
              >
                文字搜图
              </Button>
            </Space.Compact>

            <Typography.Text type="secondary">
              文字和图片通过 CLIP 映射到同一向量空间；文字-图片余弦普遍偏低
              （不相关约 0.15，相关约 0.3），这里按 0.15~0.35 归一化。
            </Typography.Text>

            {textError ? (
              <Alert
                type="error"
                showIcon
                message="文字搜图失败"
                description={textError}
              />
            ) : null}

            <Divider plain style={{ margin: 0 }}>
              上传图片向量搜索
            </Divider>

            <Space wrap>
              <Upload
                accept="image/*"
                showUploadList={false}
                disabled={hashSearching}
                beforeUpload={beforeHashSearch}
              >
                <Button loading={hashSearching}>上传图片向量搜索</Button>
              </Upload>
              <Button loading={reindexing} onClick={handleReindex}>
                重建图片向量
              </Button>
              <Button
                loading={captionReindexing}
                onClick={() => {
                  void handleReindexCaptions()
                }}
              >
                重建图片描述
              </Button>
            </Space>

            <Typography.Text type="secondary">
              图片会转成 CLIP 向量写入 Milvus，按余弦相似度返回最相近的图片及 id；
              上传时由 Qwen2.5-VL（Ollama）生成中文描述，连同描述向量一起写入 Milvus。
              历史图片可点「重建图片向量 / 重建图片描述」补齐。
            </Typography.Text>

            {reindexError ? (
              <Alert
                type="warning"
                showIcon
                message="重建图片向量失败"
                description={reindexError}
              />
            ) : null}

            {captionReindexError ? (
              <Alert
                type="warning"
                showIcon
                message="重建图片描述失败"
                description={`${captionReindexError}（请确认 Ollama 已启动，且已 pull ${'qwen2.5vl:3b'}）`}
              />
            ) : null}

            {hashError ? (
              <Alert
                type="error"
                showIcon
                message="图片搜索失败"
                description={hashError}
              />
            ) : null}

            {hashHits === null ? null : hashHits.length === 0 ? (
              <Empty description="没有找到相近的图片" />
            ) : (
              hashHits.map((hit) => (
                <div key={hit.id} className="rag-image__hash-hit">
                  <div className="rag-image__match">
                    <Tag color="green">
                      相似度 {(hit.score * 100).toFixed(1)}%
                    </Tag>
                    {typeof hit.cosine === 'number' ? (
                      <Tag>余弦 {hit.cosine.toFixed(4)}</Tag>
                    ) : null}
                    {typeof hit.distance === 'number' ? (
                      <Tag>距离 {hit.distance}</Tag>
                    ) : null}
                  </div>
                  <ImageRecord base={apiBase} record={hit} />
                </div>
              ))
            )}
          </Space>
        </Card>
      </div>

      <Card
        title="最近入库图片"
        extra={
          <Button size="small" loading={recentLoading} onClick={loadRecent}>
            刷新
          </Button>
        }
      >
        {recentError ? (
          <Alert
            type="warning"
            showIcon
            message="图片接口不可用"
            description={`${recentError}（如果 app.py 是旧版本，请重启以加载 /images 接口）`}
          />
        ) : null}

        {recent.length === 0 ? (
          <Empty description="暂无图片" />
        ) : (
          <div className="rag-image__recent">
            {recent.map((item) => (
              <button
                type="button"
                key={item.id}
                className="rag-image__recent-item"
                onClick={() => {
                  setQueryId(item.id)
                  setSearchHits([item])
                  setSearchError(null)
                }}
              >
                <Image
                  src={resolveAssetUrl(apiBase, item.url)}
                  width={120}
                  height={90}
                  preview={false}
                  alt={item.id}
                />
                <Typography.Text ellipsis>{item.id}</Typography.Text>
              </button>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
