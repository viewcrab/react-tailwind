import { Highlight, themes } from 'prism-react-renderer'

interface CodeBlockProps {
  code: string
  /** prism 语言，默认 tsx */
  language?: string
}

/** 带语法高亮的代码块，背景沿用站点的 code-block 样式 */
export default function CodeBlock({
  code,
  language = 'tsx',
}: CodeBlockProps) {
  return (
    <Highlight theme={themes.nightOwl} code={code.trimEnd()} language={language}>
      {({ style, tokens, getLineProps, getTokenProps }) => (
        <pre
          className="code-block components-page__code-block"
          style={{
            ...style,
            // 沿用站点 code-block 的深色代码背景
            background: 'var(--color-code-bg)',
            fontSize: 'inherit',
            lineHeight: 'inherit',
          }}
        >
          {tokens.map((line, lineIndex) => (
            <div {...getLineProps({ line })} key={lineIndex}>
              {line.map((token, tokenIndex) => (
                <span {...getTokenProps({ token })} key={tokenIndex} />
              ))}
            </div>
          ))}
        </pre>
      )}
    </Highlight>
  )
}
