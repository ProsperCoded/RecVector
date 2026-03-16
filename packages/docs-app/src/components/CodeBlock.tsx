import { useState } from 'react'

interface CodeBlockProps {
  code: string
  lang?: string
  filename?: string
  highlights?: number[]
}

const COLLAPSE_THRESHOLD = 16  // lines before collapsing
const COLLAPSED_LINES = 12      // lines shown when collapsed

export default function CodeBlock({ code, lang = 'typescript', filename, highlights = [] }: CodeBlockProps) {
  const [copied, setCopied] = useState(false)
  const [expanded, setExpanded] = useState(false)

  const copy = async () => {
    await navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const lines = code.trim().split('\n')
  const collapsible = lines.length > COLLAPSE_THRESHOLD
  const visibleLines = collapsible && !expanded ? lines.slice(0, COLLAPSED_LINES) : lines

  return (
    <div style={{
      position: 'relative',
      background: 'var(--bg-2)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius-lg)',
      overflow: 'hidden',
      fontSize: '13px',
      marginBottom: '28px',
    }}>
      {/* Header bar */}
      {filename && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 16px',
          borderBottom: '1px solid var(--border)',
          background: 'var(--bg-3)',
        }}>
          <span style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '12px',
            color: 'var(--text-3)',
            letterSpacing: '0.02em',
          }}>{filename}</span>
          <span style={{
            fontSize: '11px',
            color: 'var(--text-3)',
            fontFamily: 'var(--font-mono)',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
          }}>{lang}</span>
        </div>
      )}

      {/* Copy button */}
      <button
        onClick={copy}
        style={{
          position: 'absolute',
          top: filename ? '44px' : '12px',
          right: '12px',
          background: copied ? 'var(--amber-dim)' : 'var(--bg-4)',
          border: `1px solid ${copied ? 'rgba(245,158,11,0.3)' : 'var(--border)'}`,
          borderRadius: '5px',
          color: copied ? 'var(--amber)' : 'var(--text-3)',
          padding: '4px 10px',
          fontSize: '11px',
          fontFamily: 'var(--font-mono)',
          cursor: 'pointer',
          transition: 'all 0.15s',
          letterSpacing: '0.04em',
          zIndex: 2,
        }}
        onMouseEnter={e => { if (!copied) (e.currentTarget as HTMLElement).style.color = 'var(--text-2)' }}
        onMouseLeave={e => { if (!copied) (e.currentTarget as HTMLElement).style.color = 'var(--text-3)' }}
      >
        {copied ? '✓ copied' : 'copy'}
      </button>

      {/* Code */}
      <div style={{ overflowX: 'auto' }}>
        <pre style={{
          padding: '20px 0',
          margin: 0,
          lineHeight: '1.65',
          fontFamily: 'var(--font-mono)',
        }}>
          {visibleLines.map((line, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                padding: '0 20px',
                background: highlights.includes(i + 1)
                  ? 'rgba(245,158,11,0.07)'
                  : 'transparent',
                borderLeft: highlights.includes(i + 1)
                  ? '2px solid var(--amber)'
                  : '2px solid transparent',
                minWidth: 'max-content',
              }}
            >
              <span style={{
                userSelect: 'none',
                color: 'var(--text-3)',
                marginRight: '24px',
                minWidth: '20px',
                textAlign: 'right',
                fontSize: '12px',
                paddingTop: '1px',
              }}>{i + 1}</span>
              <span style={{ color: 'var(--text)', whiteSpace: 'pre' }}>
                <TokenizedLine line={line} lang={lang} />
              </span>
            </div>
          ))}
        </pre>
      </div>

      {/* Expand / collapse footer */}
      {collapsible && (
        <button
          onClick={() => setExpanded(e => !e)}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            width: '100%',
            padding: '9px 0',
            background: expanded ? 'var(--bg-3)' : 'linear-gradient(to bottom, transparent, var(--bg-3))',
            border: 'none',
            borderTop: '1px solid var(--border)',
            color: 'var(--text-3)',
            fontSize: '11px',
            fontFamily: 'var(--font-mono)',
            letterSpacing: '0.06em',
            cursor: 'pointer',
            transition: 'color 0.15s, background 0.15s',
            marginTop: expanded ? 0 : '-32px',
            position: 'relative',
            zIndex: 1,
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-2)' }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-3)' }}
        >
          <span style={{
            display: 'inline-block',
            transform: expanded ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.2s',
            fontSize: '9px',
          }}>▼</span>
          {expanded
            ? `collapse`
            : `show ${lines.length - COLLAPSED_LINES} more lines`}
        </button>
      )}
    </div>
  )
}

/* Simple tokenizer for syntax highlighting */
function TokenizedLine({ line, lang }: { line: string; lang: string }) {
  if (lang === 'bash' || lang === 'shell') {
    const parts = line.split(/(\s+)/)
    return (
      <>
        {parts.map((p, i) => {
          if (i === 0 && (p === '$' || p === '#')) return <span key={i} style={{ color: 'var(--text-3)' }}>{p}</span>
          if (/^(npx|pnpm|npm|node|recvector)$/.test(p)) return <span key={i} style={{ color: 'var(--green)' }}>{p}</span>
          if (p.startsWith('--')) return <span key={i} style={{ color: 'var(--amber)' }}>{p}</span>
          if (p.startsWith('#')) return <span key={i} style={{ color: 'var(--text-3)', fontStyle: 'italic' }}>{p}</span>
          return <span key={i}>{p}</span>
        })}
      </>
    )
  }

  if (lang === 'json') {
    return <JsonLine line={line} />
  }

  return <TsLine line={line} />
}

function JsonLine({ line }: { line: string }) {
  const keyMatch = line.match(/^(\s*)"([^"]+)"(\s*:\s*)(.*)$/)
  if (keyMatch) {
    return (
      <>
        <span>{keyMatch[1]}</span>
        <span style={{ color: 'var(--blue)' }}>"{keyMatch[2]}"</span>
        <span style={{ color: 'var(--text-2)' }}>{keyMatch[3]}</span>
        <JsonValue val={keyMatch[4]} />
      </>
    )
  }
  return <span style={{ color: 'var(--text-2)' }}>{line}</span>
}

function JsonValue({ val }: { val: string }) {
  const trimmed = val.trim()
  if (trimmed.startsWith('"')) return <span style={{ color: 'var(--green)' }}>{val}</span>
  if (/^(true|false|null)/.test(trimmed)) return <span style={{ color: 'var(--purple)' }}>{val}</span>
  if (/^[\d.-]/.test(trimmed)) return <span style={{ color: 'var(--amber)' }}>{val}</span>
  return <span style={{ color: 'var(--text-2)' }}>{val}</span>
}

function TsLine({ line }: { line: string }) {
  // Comments
  if (line.trim().startsWith('//')) {
    return <span style={{ color: 'var(--text-3)', fontStyle: 'italic' }}>{line}</span>
  }

  // Tokenize by splitting on meaningful boundaries
  const tokens: Array<{ text: string; color: string }> = []
  let remaining = line

  const patterns: Array<{ re: RegExp; color: string }> = [
    { re: /^(\/\/.*)/, color: 'var(--text-3)' },
    { re: /^('(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`|"(?:[^"\\]|\\.)*")/, color: 'var(--green)' },
    { re: /^(import|export|from|const|let|var|async|await|return|function|interface|type|class|extends|default|new|if|else|for|while|try|catch|throw|in|of|true|false|null|undefined|void)\b/, color: 'var(--purple)' },
    { re: /^(createRecEngine|logInteraction|recommend|upsertEntity|syncEntities|updateUserProfile|bootstrapProfiles|destroy|defineConfig)\b/, color: 'var(--amber)' },
    { re: /^\b\d+(\.\d+)?\b/, color: 'var(--blue)' },
    { re: /^[a-zA-Z_$][a-zA-Z0-9_$]*/, color: 'var(--text)' },
    { re: /^./, color: 'var(--text-2)' },
  ]

  while (remaining.length > 0) {
    let matched = false
    for (const { re, color } of patterns) {
      const m = remaining.match(re)
      if (m) {
        tokens.push({ text: m[0], color })
        remaining = remaining.slice(m[0].length)
        matched = true
        break
      }
    }
    if (!matched) {
      tokens.push({ text: remaining[0], color: 'var(--text-2)' })
      remaining = remaining.slice(1)
    }
  }

  return (
    <>
      {tokens.map((t, i) => (
        <span key={i} style={{ color: t.color }}>{t.text}</span>
      ))}
    </>
  )
}
