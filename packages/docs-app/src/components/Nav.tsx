import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'

export default function Nav({ onSearch }: { onSearch?: () => void }) {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const isDocs = location.pathname.startsWith('/docs')

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', handler, { passive: true })
    return () => window.removeEventListener('scroll', handler)
  }, [])

  return (
    <nav style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      zIndex: 100,
      height: '56px',
      display: 'flex',
      alignItems: 'center',
      padding: '0 24px',
      borderBottom: scrolled ? '1px solid var(--border)' : '1px solid transparent',
      background: scrolled ? 'rgba(10,10,11,0.92)' : 'transparent',
      backdropFilter: scrolled ? 'blur(12px)' : 'none',
      transition: 'all 0.2s ease',
    }}>
      {/* Logo */}
      <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '8px', marginRight: 'auto' }}>
        <Logo />
        <span style={{
          fontFamily: 'var(--font-display)',
          fontWeight: 700,
          fontSize: '16px',
          letterSpacing: '-0.02em',
          color: 'var(--text)',
        }}>
          RecVector
        </span>
        <span style={{
          fontSize: '10px',
          fontFamily: 'var(--font-mono)',
          color: 'var(--amber)',
          background: 'var(--amber-dim)',
          border: '1px solid rgba(245,158,11,0.25)',
          borderRadius: '4px',
          padding: '1px 6px',
          letterSpacing: '0.04em',
        }}>
          v0.1.6
        </span>
      </Link>

      {/* Desktop links */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }} className="desktop-nav">
        <NavLink to="/docs" label="Docs" active={isDocs} />

        {/* Search trigger */}
        <button
          onClick={onSearch}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '6px 10px',
            background: 'var(--bg-3)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            cursor: 'pointer',
            color: 'var(--text-3)',
            fontSize: '12.5px',
            fontFamily: 'var(--font-body)',
            transition: 'border-color 0.15s, color 0.15s',
            minWidth: '160px',
          }}
          onMouseEnter={e => {
            const el = e.currentTarget as HTMLElement
            el.style.borderColor = 'var(--border-strong)'
            el.style.color = 'var(--text-2)'
          }}
          onMouseLeave={e => {
            const el = e.currentTarget as HTMLElement
            el.style.borderColor = 'var(--border)'
            el.style.color = 'var(--text-3)'
          }}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
          </svg>
          <span style={{ flex: 1 }}>Search docs…</span>
          <kbd style={{
            display: 'inline-flex',
            gap: '1px',
            alignItems: 'center',
            padding: '1px 5px',
            fontSize: '10px',
            fontFamily: 'var(--font-mono)',
            background: 'var(--bg-4)',
            border: '1px solid var(--border)',
            borderRadius: '3px',
          }}>⌘K</kbd>
        </button>
        <a
          href="https://github.com"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 12px',
            fontSize: '13px',
            color: 'var(--text-2)',
            borderRadius: 'var(--radius)',
            transition: 'color 0.15s',
          }}
          onMouseEnter={e => (e.currentTarget.style.color = 'var(--text)')}
          onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-2)')}
        >
          <GithubIcon />
          GitHub
        </a>
        <Link to="/docs" style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '7px 16px',
          fontSize: '13px',
          fontWeight: 500,
          color: '#0a0a0b',
          background: 'var(--amber)',
          borderRadius: 'var(--radius)',
          transition: 'background 0.15s, transform 0.1s',
          marginLeft: '8px',
        }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--amber-2)' }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'var(--amber)' }}
        >
          Get started
        </Link>
      </div>

      {/* Mobile burger */}
      <button
        onClick={() => setMenuOpen(o => !o)}
        style={{
          display: 'none',
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          color: 'var(--text)',
          padding: '4px',
        }}
        className="mobile-menu-btn"
        aria-label="Toggle menu"
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          {menuOpen ? (
            <>
              <line x1="4" y1="4" x2="16" y2="16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              <line x1="16" y1="4" x2="4" y2="16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </>
          ) : (
            <>
              <line x1="3" y1="6" x2="17" y2="6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              <line x1="3" y1="10" x2="17" y2="10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              <line x1="3" y1="14" x2="17" y2="14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </>
          )}
        </svg>
      </button>

      {/* Mobile dropdown */}
      {menuOpen && (
        <div style={{
          position: 'absolute',
          top: '56px',
          left: 0,
          right: 0,
          background: 'var(--bg-2)',
          borderBottom: '1px solid var(--border)',
          padding: '12px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
          animation: 'fadeIn 0.15s ease',
        }}>
          <Link to="/docs" onClick={() => setMenuOpen(false)} style={{ padding: '10px 0', color: 'var(--text-2)', fontSize: '14px' }}>Docs</Link>
          <a href="https://github.com" target="_blank" rel="noopener noreferrer" style={{ padding: '10px 0', color: 'var(--text-2)', fontSize: '14px' }}>GitHub</a>
          <Link to="/docs" onClick={() => setMenuOpen(false)} style={{
            marginTop: '8px',
            padding: '10px 16px',
            textAlign: 'center',
            background: 'var(--amber)',
            color: '#0a0a0b',
            borderRadius: 'var(--radius)',
            fontWeight: 500,
            fontSize: '14px',
          }}>Get started</Link>
        </div>
      )}

      <style>{`
        @media (max-width: 640px) {
          .desktop-nav { display: none !important; }
          .mobile-menu-btn { display: flex !important; }
        }
      `}</style>
    </nav>
  )
}

function NavLink({ to, label, active }: { to: string; label: string; active?: boolean }) {
  return (
    <Link to={to} style={{
      padding: '6px 12px',
      fontSize: '13px',
      color: active ? 'var(--text)' : 'var(--text-2)',
      borderRadius: 'var(--radius)',
      transition: 'color 0.15s',
      fontWeight: active ? 500 : 400,
    }}
      onMouseEnter={e => { if (!active) (e.currentTarget as HTMLElement).style.color = 'var(--text)' }}
      onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.color = 'var(--text-2)' }}
    >
      {label}
    </Link>
  )
}

function Logo() {
  return (
    <img src="/logo.png" alt="RecVector" width={26} height={26} style={{ display: 'block' }} />
  )
}

function GithubIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"/>
    </svg>
  )
}
