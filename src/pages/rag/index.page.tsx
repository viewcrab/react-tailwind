import {
  Alert,
  App,
  Button,
  Card,
  Descriptions,
  Input,
  InputNumber,
  List,
  Space,
  Statistic,
  Switch,
  Tabs,
  Tag,
  Typography,
  Upload,
} from 'antd'
import { useEffect, useMemo, useState } from 'react'
import type { UploadProps } from 'antd'

import ImagePanel from './ImagePanel'

import {
  DEFAULT_API_BASE,
  getHealth,
  searchChunks,
  toRagErrorMessage,
  uploadDocument,
} from './api'
import type { RagHealth, RagSearchResult, RagUploadResult } from './api'
import {
  DEFAULT_CHUNK_OVERLAP,
  DEFAULT_CHUNK_SIZE,
  chunkText,
} from './chunk'
import './rag-page.css'

const STORAGE_KEY = 'rag-api-base'
const SUPPORTED_EXT = ['pdf', 'docx', 'txt'] as const
const MAX_TOP_K = 50
const UPLOAD_TIP = '支持 .pdf / .docx / .txt，单文件 ≤ 50MB；旧版 .doc 请另存为 .docx'

const SAMPLE_TEXT = `RAG（Retrieval-Augmented Generation，检索增强生成）会先从知识库中检索与问题相关的文本片段，再把这些片段作为上下文交给大模型生成回答。相比直接提问，RAG 能让回答有据可依，也便于在知识更新后快速替换内容。

在当前示例中，后端 py/app.py 负责解析 PDF、Word、TXT，把文本按固定 512 个字符切分成多个片段，再用多语言向量模型把片段转成向量写入本地 Milvus Lite。前端只需要上传文件，就能在「切分预览」里看到同一套规则下的片段结果。

语义检索时，前端把问题发给 /search 接口，后端把问题转成向量并在 Milvus 中做相似度搜索，返回最相近的若干片段，包括来源文件名、片段序号和相似度分数。`.repeat(2)

function readInitialBase(): string {
  if (typeof window === 'undefined') {
    return DEFAULT_API_BASE
  }
  return window.localStorage.getItem(STORAGE_KEY) || DEFAULT_API_BASE
}

export default function RagPage() {
  const { message } = App.useApp()
  const [apiBase, setApiBase] = useState(readInitialBase)
  const [apiDraft, setApiDraft] = useState(readInitialBase)
  const [healthTick, setHealthTick] = useState(0)
  const [health, setHealth] = useState<RagHealth | null>(null)
  const [healthLoading, setHealthLoading] = useState(false)
  const [healthError, setHealthError] = useState<string | null>(null)

  const [replace, setReplace] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [uploadResult, setUploadResult] = useState<RagUploadResult | null>(
    null,
  )

  const [previewText, setPreviewText] = useState('')
  const [chunkSize, setChunkSize] = useState(DEFAULT_CHUNK_SIZE)
  const [chunkOverlap, setChunkOverlap] = useState(DEFAULT_CHUNK_OVERLAP)

  const [query, setQuery] = useState('')
  const [topK, setTopK] = useState(5)
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)
  const [searchResult, setSearchResult] = useState<RagSearchResult | null>(
    null,
  )

  // 接口地址变化 / 手动刷新时检测一次知识库状态
  useEffect(() => {
    let cancelled = false
    setHealthLoading(true)
    setHealthError(null)

    getHealth(apiBase)
      .then((data) => {
        if (!cancelled) {
          setHealth(data)
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setHealth(null)
          setHealthError(toRagErrorMessage(error))
        }
      })
      .finally(() => {
        if (!cancelled) {
          setHealthLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [apiBase, healthTick])

  const chunks = useMemo(
    () => chunkText(previewText, chunkSize, chunkOverlap),
    [previewText, chunkSize, chunkOverlap],
  )

  const applyApiBase = () => {
    const next = apiDraft.trim() || DEFAULT_API_BASE
    setApiDraft(next)
    setApiBase(next)
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, next)
    }
    if (next === apiBase) {
      setHealthTick((tick) => tick + 1)
    }
  }

  const handleUpload = async (file: File) => {
    setUploading(true)
    setUploadError(null)

    try {
      const result = await uploadDocument(apiBase, file, replace)
      setUploadResult(result)
      message.success(
        `已解析 ${result.chars} 个字符，切分为 ${result.chunks} 段写入知识库`,
      )
      setHealthTick((tick) => tick + 1)
    } catch (error) {
      const text = toRagErrorMessage(error)
      setUploadError(text)
      message.error(text)
    } finally {
      setUploading(false)
    }
  }

  const beforeUpload: UploadProps['beforeUpload'] = (file) => {
    const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
    if (!(SUPPORTED_EXT as readonly string[]).includes(ext)) {
      message.error(
        ext === 'doc'
          ? '暂不支持旧版 .doc，请另存为 .docx 后上传'
          : '仅支持 .pdf / .docx / .txt',
      )
      return Upload.LIST_IGNORE
    }

    // TXT 直接把原文放进切分预览
    if (ext === 'txt') {
      void file
        .text()
        .then((text) => {
          setPreviewText(text)
        })
        .catch(() => {
          // 读取失败不影响正常上传
        })
    }

    void handleUpload(file)
    return false
  }

  const runSearch = async () => {
    const trimmed = query.trim()
    if (!trimmed) {
      message.warning('请输入要检索的问题')
      return
    }

    setSearching(true)
    setSearchError(null)

    try {
      setSearchResult(await searchChunks(apiBase, trimmed, topK))
    } catch (error) {
      setSearchResult(null)
      setSearchError(toRagErrorMessage(error))
    } finally {
      setSearching(false)
    }
  }

  const connected = health?.status === 'ok'

  return (
    <div className="page container rag-page">
      <header className="rag-page__header">
        <span className="badge">RAG · Milvus Lite</span>
        <h1 className="section__title">RAG 知识库</h1>
        <p className="section__desc">
          对应 py/app.py：上传 PDF / Word / TXT → 文本清洗 → 固定 512
          字符切分 → 向量化写入本地 Milvus Lite，支持按语义检索片段。
          图片页签支持上传时输入 id 绑定图片，浏览器端用 WebAssembly 压缩后入库；
          图片会转成 CLIP 向量写入 Milvus，可按 id 精确查询，也可上传图片或输入文字描述做相似度搜索。
        </p>
      </header>

      <Card
        size="small"
        title="接口地址"
        extra={
          <Tag color={connected ? 'green' : 'red'}>
            {connected ? '已连接' : '未连接'}
          </Tag>
        }
      >
        <div className="rag-page__api">
          <Input
            addonBefore="API"
            value={apiDraft}
            placeholder="/rag-api 或 http://127.0.0.1:5000"
            onChange={(event) => {
              setApiDraft(event.target.value)
            }}
            onPressEnter={applyApiBase}
          />
          <Button type="primary" onClick={applyApiBase}>
            应用
          </Button>
          <Button
            loading={healthLoading}
            onClick={() => {
              setHealthTick((tick) => tick + 1)
            }}
          >
            检测连接
          </Button>
        </div>

        <Typography.Text type="secondary">
          默认 `/rag-api` 由 Vite 代理到 http://127.0.0.1:5000；填完整地址时后端需要开启 CORS。
        </Typography.Text>

        {healthError ? (
          <Alert
            type="warning"
            showIcon
            message="无法连接 RAG 服务"
            description={healthError}
          />
        ) : null}
      </Card>

      <Tabs
        className="rag-page__tabs"
        items={[
          {
            key: 'docs',
            label: '文档知识库',
            children: (
              <div className="rag-page__tab">
                <div className="rag-page__stats">
        <Card size="small">
          <Statistic
            title="知识库分块"
            loading={healthLoading}
            value={health?.chunks ?? 0}
            suffix="段"
          />
        </Card>
        <Card size="small">
          <Statistic
            title="切分长度"
            value={health?.chunk_size ?? DEFAULT_CHUNK_SIZE}
            suffix="字符"
          />
        </Card>
        <Card size="small">
          <Statistic
            title="向量维度"
            value={health?.embedding_dim ?? '-'}
          />
        </Card>
        <Card size="small">
          <Statistic title="集合" value={health?.collection ?? 'documents'} />
        </Card>
      </div>

      {health ? (
        <Descriptions
          size="small"
          column={2}
          items={[
            { key: 'model', label: '向量模型', children: health.embedding_model },
            { key: 'db', label: '数据库', children: health.db },
          ]}
        />
      ) : null}

      <div className="rag-page__grid">
        <Card
          title="上传并切分文档"
          extra={
            <Space size={4}>
              <Typography.Text type="secondary">
                同名文件先删后插
              </Typography.Text>
              <Switch
                size="small"
                checked={replace}
                onChange={setReplace}
              />
            </Space>
          }
        >
          <Upload.Dragger
            accept=".pdf,.docx,.txt"
            multiple={false}
            showUploadList={false}
            disabled={uploading}
            beforeUpload={beforeUpload}
          >
            <p className="ant-upload-text">
              {uploading ? '正在上传并切分…' : '点击或拖拽文件到此处'}
            </p>
            <p className="ant-upload-hint">{UPLOAD_TIP}</p>
          </Upload.Dragger>

          {uploadError ? (
            <Alert
              type="error"
              showIcon
              message="上传失败"
              description={uploadError}
            />
          ) : null}

          {uploadResult ? (
            <Descriptions
              size="small"
              column={2}
              items={[
                { key: 'file', label: '文件名', children: uploadResult.filename },
                { key: 'type', label: '类型', children: uploadResult.file_type },
                {
                  key: 'chars',
                  label: '字符数',
                  children: uploadResult.chars,
                },
                {
                  key: 'chunks',
                  label: '切分段数',
                  children: uploadResult.chunks,
                },
                {
                  key: 'replaced',
                  label: '清理旧分块',
                  children: uploadResult.replaced_old_chunks,
                },
                {
                  key: 'elapsed',
                  label: '耗时',
                  children: `${uploadResult.elapsed_seconds}s`,
                },
              ]}
            />
          ) : null}
        </Card>

        <Card
          title="切分预览"
          extra={
            <Button
              size="small"
              onClick={() => {
                setPreviewText(SAMPLE_TEXT)
              }}
            >
              填入示例
            </Button>
          }
        >
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            <Input.TextArea
              rows={6}
              value={previewText}
              placeholder="粘贴文本，或上传 .txt 文件后自动填入；预览使用与 app.py 相同的清洗 / 切分规则"
              onChange={(event) => {
                setPreviewText(event.target.value)
              }}
            />

            <Space wrap>
              <span>每段字符</span>
              <InputNumber
                min={64}
                max={4096}
                value={chunkSize}
                onChange={(value) => {
                  setChunkSize(value ?? DEFAULT_CHUNK_SIZE)
                }}
              />
              <span>重叠</span>
              <InputNumber
                min={0}
                max={chunkSize - 1}
                value={chunkOverlap}
                onChange={(value) => {
                  setChunkOverlap(value ?? 0)
                }}
              />
              <Tag color="blue">{chunks.length} 段</Tag>
            </Space>

            <div className="rag-page__chunks">
              <List
                size="small"
                dataSource={chunks}
                locale={{ emptyText: '暂无切分结果' }}
                renderItem={(chunk, index) => (
                  <List.Item>
                    <div className="rag-chunk">
                      <div className="rag-chunk__head">
                        #{index + 1} · {chunk.length} 字符
                      </div>
                      <p className="rag-chunk__text">{chunk}</p>
                    </div>
                  </List.Item>
                )}
              />
            </div>
          </Space>
        </Card>
      </div>

      <Card title="语义检索">
        <div className="rag-page__search">
          <Input
            value={query}
            placeholder="输入问题，调用 POST /search 检索知识库"
            onChange={(event) => {
              setQuery(event.target.value)
            }}
            onPressEnter={runSearch}
          />
          <span>Top K</span>
          <InputNumber
            min={1}
            max={MAX_TOP_K}
            value={topK}
            onChange={(value) => {
              setTopK(value ?? 5)
            }}
          />
          <Button type="primary" loading={searching} onClick={runSearch}>
            检索
          </Button>
        </div>

        {searchError ? (
          <Alert
            type="error"
            showIcon
            message="检索失败"
            description={searchError}
          />
        ) : null}

        {searchResult ? (
          <Typography.Text type="secondary">
            查询「{searchResult.query}」共命中 {searchResult.hits.length} 段
          </Typography.Text>
        ) : null}

        <List
          dataSource={searchResult?.hits ?? []}
          locale={{ emptyText: '暂无检索结果' }}
          renderItem={(hit) => (
            <List.Item>
              <div className="rag-hit">
                <div className="rag-hit__head">
                  <Tag color="blue">{hit.source}</Tag>
                  <Tag>{hit.file_type}</Tag>
                  <Tag color="green">相似度 {hit.score.toFixed(4)}</Tag>
                  <span className="rag-hit__index">
                    chunk #{hit.chunk_index}
                  </span>
                </div>
                <p className="rag-hit__text">{hit.text}</p>
              </div>
            </List.Item>
          )}
        />
      </Card>
              </div>
            ),
          },
          {
            key: 'images',
            label: '图片上传拆分',
            children: <ImagePanel apiBase={apiBase} />,
          },
        ]}
      />
    </div>
  )
}
