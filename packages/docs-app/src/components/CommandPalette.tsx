import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'

const ALL_ITEMS = [
  // Getting Started
  { id: 'introduction', label: 'Introduction', group: 'Getting Started', path: '/docs' },
  { id: 'installation', label: 'Installation', group: 'Getting Started', path: '/docs' },
  { id: 'quickstart', label: 'Quickstart', group: 'Getting Started', path: '/docs' },
  { id: 'configuration', label: 'Configuration', group: 'Getting Started', path: '/docs' },
  // Core Concepts
  { id: 'four-entities', label: 'Four Entities', group: 'Core Concepts', path: '/docs' },
  { id: 'schema-json', label: 'Schema JSON', group: 'Core Concepts', path: '/docs' },
  { id: 'how-it-works', label: 'How It Works', group: 'Core Concepts', path: '/docs' },
  { id: 'profile-strategies', label: 'Profile Update Strategies', group: 'Core Concepts', path: '/docs' },
  // API Reference
  { id: 'create-rec-engine', label: 'createRecEngine()', group: 'API Reference', path: '/docs', mono: true },
  { id: 'log-interaction', label: 'logInteraction()', group: 'API Reference', path: '/docs', mono: true },
  { id: 'recommend', label: 'recommend()', group: 'API Reference', path: '/docs', mono: true },
  { id: 'upsert-entity', label: 'upsertEntity()', group: 'API Reference', path: '/docs', mono: true },
  { id: 'sync-entities', label: 'syncEntities()', group: 'API Reference', path: '/docs', mono: true },
  { id: 'update-user-profile', label: 'updateUserProfile()', group: 'API Reference', path: '/docs', mono: true },
  { id: 'bootstrap-profiles', label: 'bootstrapProfiles()', group: 'API Reference', path: '/docs', mono: true },
  { id: 'destroy', label: 'destroy()', group: 'API Reference', path: '/docs', mono: true },
  // CLI
  { id: 'cli-studio', label: 'recvector studio', group: 'CLI Reference', path: '/docs', mono: true },
  { id: 'cli-bootstrap', label: 'recvector bootstrap', group: 'CLI Reference', path: '/docs', mono: true },
  { id: 'cli-reset', label: 'recvector reset', group: 'CLI Reference', path: '/docs', mono: true },
  // Advanced
  { id: 'mmr-diversity', label: 'MMR & Diversity', group: 'Advanced', path: '/docs' },
  { id: 'exploration', label: 'Exploration', group: 'Advanced', path: '/docs' },
  { id: 'embedding-models', label: 'Embedding Models', group: 'Advanced', path: '/docs' },
  { id: 'vector-db', label: 'Vector DB Adapters', group: 'Advanced', path: '/docs' },
  { id: 'error-handling', label: 'Error Handling', group: 'Advanced', path: '/docs' },
  { id: 'performance', label: 'Performance Guide', group: 'Advanced', path: '/docs' },
  // Examples
  { id: 'example-ecommerce', label: 'E-Commerce Example', group: 'Examples', path: '/docs' },
  { id: 'example-video', label: 'Video Platform Example', group: 'Examples', path: '/docs' },
  { id: 'example-nextjs', label: 'Next.js Integration', group: 'Examples', path: '/docs' },
  // Pages
  { id: '__home', label: 'Home', group: 'Pages', path: '/' },
  { id: '__docs', label: 'Documentation', group: 'Pages', path: '/docs' },
]

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
}

export default function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  const filtered = query.trim().length === 0
    ? ALL_ITEMS.slice(0, 8)
    : ALL_ITEMS.filter(i =>
        i.label.toLowerCase().includes(query.toLowerCase()) ||
        i.group.toLowerCase().includes(query.toLowerCase()) ||
        i.id.toLowerCase().includes(query.toLowerCase())
      ).slice(0, 10)

  // Group filtered results
  const grouped = filtered.reduce<Record<string, typeof ALL_ITEMS>>((acc, item) => {
    if (!acc[item.group]) acc[item.group] = []
    acc[item.group].push(item)
    return acc
  }, {})

  const flatFiltered = Object.values(grouped).flat()

  useEffect(() => {
    if (open) {
      setQuery('')
      setCursor(0)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [open])

  useEffect(() => {
    setCursor(0)
  }, [query])

  const navigate_to = useCallback((item: typeof ALL_ITEMS[0]) => {
    onClose()
    if (item.path === '/docs' && item.id && !item.id.startsWith('__')) {
      navigate('/docs')
      setTimeout(() => {
        document.getElementById(item.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 120)
    } else {
      navigate(item.path)
    }
  }, [navigate, onClose])

  const handleKey = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setCursor(c => Math.min(c + 1, flatFiltered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setCursor(c => Math.max(c - 1, 0))
    } else if (e.key === 'Enter') {
      const item = flatFiltered[cursor]
      if (item) navigate_to(item)
    } else if (e.key === 'Escape') {
      onClose()
    }
  }, [cursor, flatFiltered, navigate_to, onClose])

  // Scroll selected item into view
  useEffect(() => {
    const el = listRef.current?.querySelector(`[data-cursor="true"]`)
    el?.scrollIntoView({ block: 'nearest' })
  }, [cursor])

  if (!open) return null

  let flatIndex = 0

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.6)',
          backdropFilter: 'blur(4px)',
          zIndex: 200,
          animation: 'fadeIn 0.12s ease',
        }}
      />

      {/* Panel */}
      <div style={{
        position: 'fixed',
        top: '15%',
        left: '50%',
        transform: 'translateX(-50%)',
        width: '560px',
        maxWidth: 'calc(100vw - 32px)',
        background: 'var(--bg-2)',
        border: '1px solid var(--border-strong)',
        borderRadius: '12px',
        boxShadow: '0 24px 80px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.04)',
        zIndex: 201,
        overflow: 'hidden',
        animation: 'paletteIn 0.15s cubic-bezier(0.16, 1, 0.3, 1)',
      }}>
        {/* Input */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '16px 20px',
          borderBottom: '1px solid var(--border)',
        }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-3)" strokeWidth="2" style={{ flexShrink: 0 }}>
            <circle cx="11" cy="11" r="8"/>
            <path d="m21 21-4.35-4.35"/>
          </svg>
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Search documentation..."
            style={{
              flex: 1,
              background: 'none',
              border: 'none',
              outline: 'none',
              fontSize: '15px',
              color: 'var(--text)',
              fontFamily: 'var(--font-body)',
              letterSpacing: '-0.01em',
            }}
          />
          <kbd style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '2px',
            padding: '3px 7px',
            fontSize: '11px',
            fontFamily: 'var(--font-mono)',
            color: 'var(--text-3)',
            background: 'var(--bg-4)',
            border: '1px solid var(--border)',
            borderRadius: '4px',
            flexShrink: 0,
          }}>esc</kbd>
        </div>

        {/* Results */}
        <div
          ref={listRef}
          style={{
            maxHeight: '380px',
            overflowY: 'auto',
            padding: '8px 0',
            scrollbarWidth: 'thin',
          }}
        >
          {flatFiltered.length === 0 ? (
            <div style={{
              padding: '32px 20px',
              textAlign: 'center',
              color: 'var(--text-3)',
              fontSize: '13px',
            }}>
              No results for <span style={{ color: 'var(--text-2)' }}>"{query}"</span>
            </div>
          ) : (
            Object.entries(grouped).map(([group, items]) => (
              <div key={group}>
                <div style={{
                  padding: '8px 20px 4px',
                  fontSize: '10px',
                  fontFamily: 'var(--font-mono)',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: 'var(--text-3)',
                }}>
                  {group}
                </div>
                {items.map(item => {
                  const isActive = flatIndex++ === cursor
                  return (
                    <div
                      key={item.id}
                      data-cursor={isActive}
                      onClick={() => navigate_to(item)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '10px 20px',
                        cursor: 'pointer',
                        background: isActive ? 'var(--amber-dim)' : 'transparent',
                        borderLeft: `2px solid ${isActive ? 'var(--amber)' : 'transparent'}`,
                        transition: 'background 0.1s',
                      }}
                      onMouseEnter={() => {
                        const idx = flatFiltered.indexOf(item)
                        if (idx !== -1) setCursor(idx)
                      }}
                    >
                      <div style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '6px',
                        background: isActive ? 'rgba(245,158,11,0.15)' : 'var(--bg-4)',
                        border: `1px solid ${isActive ? 'rgba(245,158,11,0.3)' : 'var(--border)'}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}>
                        <GroupIcon group={group} active={isActive} />
                      </div>
                      <span style={{
                        fontSize: '13.5px',
                        fontFamily: item.mono ? 'var(--font-mono)' : 'var(--font-body)',
                        color: isActive ? 'var(--amber)' : 'var(--text)',
                        fontWeight: isActive ? 500 : 400,
                      }}>
                        {highlight(item.label, query)}
                      </span>
                      {isActive && (
                        <svg style={{ marginLeft: 'auto', flexShrink: 0 }} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--amber)" strokeWidth="2">
                          <path d="m9 18 6-6-6-6"/>
                        </svg>
                      )}
                    </div>
                  )
                })}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          padding: '10px 20px',
          borderTop: '1px solid var(--border)',
        }}>
          {[
            { keys: ['↑', '↓'], label: 'navigate' },
            { keys: ['↵'], label: 'select' },
            { keys: ['esc'], label: 'close' },
          ].map(({ keys, label }) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              {keys.map(k => (
                <kbd key={k} style={{
                  padding: '2px 6px',
                  fontSize: '10px',
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--text-3)',
                  background: 'var(--bg-4)',
                  border: '1px solid var(--border)',
                  borderRadius: '3px',
                }}>{k}</kbd>
              ))}
              <span style={{ fontSize: '11px', color: 'var(--text-3)', marginLeft: '2px' }}>{label}</span>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @keyframes paletteIn {
          from { opacity: 0; transform: translateX(-50%) translateY(-8px) scale(0.97); }
          to   { opacity: 1; transform: translateX(-50%) translateY(0)      scale(1); }
        }
      `}</style>
    </>
  )
}

function GroupIcon({ group, active }: { group: string; active: boolean }) {
  const color = active ? 'var(--amber)' : 'var(--text-3)'
  if (group === 'API Reference') return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2">
      <polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>
    </svg>
  )
  if (group === 'CLI Reference') return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2">
      <rect x="2" y="3" width="20" height="14" rx="2"/><path d="m8 21 8 0"/><path d="m12 17 0 4"/>
      <path d="m7 8 3 3-3 3"/>
    </svg>
  )
  if (group === 'Examples') return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2">
      <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/>
      <polyline points="14 2 14 8 20 8"/>
    </svg>
  )
  if (group === 'Pages') return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2">
      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
    </svg>
  )
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="m12 16 .01 0"/>
    </svg>
  )
}

function highlight(text: string, query: string) {
  if (!query.trim()) return <>{text}</>
  const idx = text.toLowerCase().indexOf(query.toLowerCase())
  if (idx === -1) return <>{text}</>
  return (
    <>
      {text.slice(0, idx)}
      <mark style={{ background: 'var(--amber-dim)', color: 'var(--amber)', borderRadius: '2px', padding: '0 1px' }}>
        {text.slice(idx, idx + query.length)}
      </mark>
      {text.slice(idx + query.length)}
    </>
  )
}
