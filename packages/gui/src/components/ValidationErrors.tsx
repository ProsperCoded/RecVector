import { useStudioStore } from '../store.js';
import type { ValidationError } from '../types.js';

export function ValidationErrors({ errors }: { errors: ValidationError[] }) {
  const { setErrors } = useStudioStore();
  if (errors.length === 0) return null;

  return (
    <div style={{
      background: 'rgba(239,68,68,0.08)',
      borderTop: '1px solid rgba(239,68,68,0.3)',
      padding: '8px 16px',
      display: 'flex', alignItems: 'flex-start', gap: 12,
    }}>
      <div style={{ flex: 1, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {errors.map((err, i) => (
          <div key={i} style={{
            display: 'flex', alignItems: 'center', gap: 5,
            background: 'rgba(239,68,68,0.12)',
            border: '1px solid rgba(239,68,68,0.25)',
            borderRadius: 5, padding: '3px 8px',
            fontSize: 11,
          }}>
            <span style={{ color: 'var(--red)', fontWeight: 600 }}>
              {err.path.join('.')}
            </span>
            <span style={{ color: '#fca5a5' }}>{err.message}</span>
          </div>
        ))}
      </div>
      <button
        onClick={() => setErrors([])}
        style={{
          background: 'none', border: 'none', color: 'var(--text-dim)',
          cursor: 'pointer', fontSize: 13, flexShrink: 0, padding: 2,
        }}
      >✕</button>
    </div>
  );
}
