import { useState } from 'react';
import { useStudioStore } from '../store.js';

export function Sidebar() {
  const { tables, schema } = useStudioStore();
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const filtered = tables.filter((t) =>
    t.name.toLowerCase().includes(search.toLowerCase())
  );

  function toggle(name: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(name) ? next.delete(name) : next.add(name);
      return next;
    });
  }

  const userTable = schema?.connections.user.table;
  const entityTable = schema?.connections.entity.table;
  const interactionTables = new Set(schema?.connections.interactions.map((i) => i.table) ?? []);

  function roleTag(name: string) {
    if (name === userTable) return { label: 'User', color: 'var(--blue)' };
    if (name === entityTable) return { label: 'Entity', color: 'var(--green)' };
    if (interactionTables.has(name)) return { label: 'Interaction', color: 'var(--purple)' };
    return null;
  }

  return (
    <div style={{
      width: 240, flexShrink: 0,
      background: 'var(--surface)',
      borderRight: '1px solid var(--border)',
      display: 'flex', flexDirection: 'column',
      overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{ padding: '12px 14px 10px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>
          DB Tables {tables.length > 0 && <span style={{ color: 'var(--text-dim)' }}>({tables.length})</span>}
        </div>
        <div style={{ position: 'relative' }}>
          <input
            type="text"
            placeholder="Search tables…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '100%', padding: '6px 10px 6px 28px',
              background: 'var(--input-bg)',
              border: '1.5px solid var(--input-border)',
              borderRadius: 7, fontSize: 12,
              color: 'var(--text)', outline: 'none',
              transition: 'border-color 0.15s',
            }}
            onFocus={(e) => e.currentTarget.style.borderColor = 'var(--input-focus)'}
            onBlur={(e) => e.currentTarget.style.borderColor = 'var(--input-border)'}
          />
          <span style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)', fontSize: 12, pointerEvents: 'none' }}>⌕</span>
        </div>
      </div>

      {/* Table list */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '6px 0' }}>
        {tables.length === 0 ? (
          <div style={{ padding: '20px 14px', fontSize: 12, color: 'var(--text-dim)', lineHeight: 1.6 }}>
            No tables yet.<br />
            Click <strong style={{ color: 'var(--text-muted)' }}>↺ Introspect</strong> in the toolbar to load your DB schema.
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: '12px 14px', fontSize: 12, color: 'var(--text-dim)' }}>No tables match "{search}"</div>
        ) : (
          filtered.map((table) => {
            const role = roleTag(table.name);
            const open = expanded.has(table.name);
            return (
              <div key={table.name}>
                <div
                  onClick={() => toggle(table.name)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    padding: '7px 14px', cursor: 'pointer',
                    borderLeft: role ? `3px solid ${role.color}` : '3px solid transparent',
                    transition: 'background 0.1s',
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'var(--surface2)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                >
                  <span style={{ fontSize: 10, color: 'var(--text-dim)', width: 10, flexShrink: 0 }}>{open ? '▾' : '▸'}</span>
                  <span style={{ fontWeight: 600, fontSize: 12, color: 'var(--text)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {table.name}
                  </span>
                  {role && (
                    <span style={{
                      fontSize: 9, fontWeight: 700, padding: '1px 5px', borderRadius: 4,
                      background: `${role.color}22`, color: role.color, flexShrink: 0,
                      textTransform: 'uppercase', letterSpacing: '0.04em',
                    }}>{role.label}</span>
                  )}
                </div>
                {open && (
                  <div style={{ paddingLeft: 27, paddingBottom: 4 }}>
                    {(table.columns ?? []).map((col) => {
                      const isFk = (table.foreign_keys ?? []).some((fk) => fk.from_column === col.name);
                      return (
                        <div key={col.name} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '2px 14px 2px 0', fontSize: 11 }}>
                          {isFk && <span style={{ color: 'var(--amber)', fontSize: 10 }}>🔑</span>}
                          <span style={{ color: isFk ? 'var(--text)' : 'var(--text-muted)', fontFamily: 'monospace' }}>{col.name}</span>
                          <span style={{ color: 'var(--text-dim)', marginLeft: 'auto' }}>{col.type}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
