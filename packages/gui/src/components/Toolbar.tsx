import { useStudioStore } from '../store.js';
import { api } from '../api.js';
import logoUrl from '../../assets/logo.png';
import { schemaToFlow } from '../lib/schemaToFlow.js';

export function Toolbar() {
  const { schema, setErrors, setTables, setSchema, setNodes, setEdges, setModal, settingsOpen, setSettingsOpen } = useStudioStore();

  async function handleSave() {
    if (!schema) return;
    await api.saveSchema(schema);
  }

  async function handleValidate() {
    if (!schema) return;
    const result = await api.validate(schema);
    setErrors(result.errors ?? []);
    if (result.valid) {
      // brief visual feedback without alert
    }
  }

  async function handleIntrospect() {
    const result = await api.introspect();
    setTables(result.tables ?? []);
  }

  async function handleReloadSchema() {
    const s = await api.getSchema();
    if (!s) return;
    setSchema(s);
    const { nodes, edges } = schemaToFlow(s);
    setNodes(nodes);
    setEdges(edges);
  }

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 6,
      padding: '0 16px', height: 52,
      background: 'var(--surface)',
      borderBottom: '1px solid var(--border)',
      flexShrink: 0,
    }}>
      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginRight: 12 }}>
        <img src={logoUrl} alt="RecVector" width={26} height={26} style={{ display: 'block' }} />
        <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)', letterSpacing: '-0.01em' }}>
          RecVector <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>Studio</span>
        </span>
      </div>

      <Sep />

      <ToolBtn color="var(--purple)" onClick={() => setModal({ type: 'addInteraction' })}>
        + Interaction
      </ToolBtn>
      {schema?.connections?.user ? (
        <ToolBtn color="var(--blue)" onClick={() => setModal({ type: 'editUser' })}>
          ✎ User
        </ToolBtn>
      ) : (
        <ToolBtn color="var(--blue)" pulse onClick={() => setModal({ type: 'editUser' })}>
          ＋ Select User
        </ToolBtn>
      )}
      {schema?.connections?.entity ? (
        <ToolBtn color="var(--green)" onClick={() => setModal({ type: 'editEntity' })}>
          ✎ Entity
        </ToolBtn>
      ) : (
        <ToolBtn color="var(--green)" pulse onClick={() => setModal({ type: 'editEntity' })}>
          ＋ Select Entity
        </ToolBtn>
      )}

      <Sep />

      <ToolBtn color="#d97706" onClick={() => setModal({ type: 'bootstrap' })}>
        ⚡ Bootstrap
      </ToolBtn>

      <div style={{ flex: 1 }} />

      <ToolBtn color="var(--text-dim)" ghost onClick={handleIntrospect}>
        ↺ Introspect
      </ToolBtn>
      <ToolBtn color="var(--text-dim)" ghost onClick={handleReloadSchema}>
        ⟳ Reload
      </ToolBtn>

      <Sep />

      <ToolBtn color="var(--blue)" ghost onClick={handleValidate} disabled={!schema}>
        Validate
      </ToolBtn>
      <ToolBtn color="var(--green)" onClick={handleSave} disabled={!schema}>
        Save
      </ToolBtn>

      <Sep />

      <button
        onClick={() => setSettingsOpen(!settingsOpen)}
        title="Schema settings"
        style={{
          width: 32, height: 32, borderRadius: 7, border: settingsOpen ? '1.5px solid var(--blue)' : '1px solid var(--border)',
          background: settingsOpen ? 'rgba(99,102,241,0.12)' : 'transparent',
          color: settingsOpen ? 'var(--blue)' : 'var(--text-muted)',
          cursor: 'pointer', fontSize: 15, display: 'flex', alignItems: 'center', justifyContent: 'center',
          transition: 'all 0.15s',
          flexShrink: 0,
        }}
        onMouseEnter={(e) => { e.currentTarget.style.background = settingsOpen ? 'rgba(99,102,241,0.2)' : 'var(--surface2)'; e.currentTarget.style.color = 'var(--text)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = settingsOpen ? 'rgba(99,102,241,0.12)' : 'transparent'; e.currentTarget.style.color = settingsOpen ? 'var(--blue)' : 'var(--text-muted)'; }}
      >⚙</button>
    </div>
  );
}

function Sep() {
  return <div style={{ width: 1, height: 20, background: 'var(--border)', margin: '0 4px' }} />;
}

function ToolBtn({ children, color, ghost, pulse, onClick, disabled }: {
  children: React.ReactNode;
  color: string;
  ghost?: boolean;
  /** Draws a ring animation to signal the button needs attention (e.g. not yet configured) */
  pulse?: boolean;
  onClick?: () => void;
  disabled?: boolean;
}) {
  const base: React.CSSProperties = {
    padding: '5px 12px', borderRadius: 7, fontSize: 12, fontWeight: 600,
    cursor: disabled ? 'not-allowed' : 'pointer',
    border: ghost ? `1px solid var(--border)` : pulse ? `1.5px dashed ${color}` : 'none',
    background: ghost ? 'transparent' : pulse ? 'transparent' : color,
    color: ghost ? (disabled ? 'var(--text-dim)' : 'var(--text-muted)') : pulse ? color : (disabled ? 'var(--text-dim)' : '#fff'),
    opacity: disabled ? 0.5 : 1,
    transition: 'background 0.15s, color 0.15s, opacity 0.15s',
    whiteSpace: 'nowrap',
  };
  return (
    <button
      style={base}
      onClick={disabled ? undefined : onClick}
      onMouseEnter={(e) => {
        if (disabled) return;
        if (ghost) { e.currentTarget.style.background = 'var(--surface2)'; e.currentTarget.style.color = 'var(--text)'; }
        else if (pulse) { e.currentTarget.style.background = color; e.currentTarget.style.color = '#fff'; e.currentTarget.style.borderStyle = 'solid'; }
        else e.currentTarget.style.opacity = '0.85';
      }}
      onMouseLeave={(e) => {
        if (disabled) return;
        if (ghost) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-muted)'; }
        else if (pulse) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = color; e.currentTarget.style.borderStyle = 'dashed'; }
        else e.currentTarget.style.opacity = '1';
      }}
    >{children}</button>
  );
}
