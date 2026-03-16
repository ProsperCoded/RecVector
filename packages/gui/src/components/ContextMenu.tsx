import { useEffect, useRef } from 'react';

export interface MenuItem {
  label: string;
  onClick: () => void;
  danger?: boolean;
  icon?: string;
}

export function ContextMenu({ x, y, items, onClose }: {
  x: number; y: number; items: MenuItem[]; onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    }
    // Use capture phase so we catch clicks even when React Flow stops propagation
    document.addEventListener('mousedown', handler, true);
    document.addEventListener('click', handler, true);
    return () => {
      document.removeEventListener('mousedown', handler, true);
      document.removeEventListener('click', handler, true);
    };
  }, [onClose]);

  return (
    <div ref={ref} style={{
      position: 'fixed', left: x, top: y,
      background: 'var(--surface)',
      border: '1px solid var(--border-light)',
      borderRadius: 10,
      boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
      padding: '4px 0', zIndex: 2000, minWidth: 190,
      animation: 'ctxSlideIn 0.12s cubic-bezier(0.16,1,0.3,1)',
    }}>
      <style>{`@keyframes ctxSlideIn { from { opacity:0; transform:scale(0.94) translateY(-6px) } to { opacity:1; transform:scale(1) translateY(0) } }`}</style>
      {items.map((item, i) => (
        <div
          key={i}
          onClick={() => { item.onClick(); onClose(); }}
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '8px 14px',
            fontSize: 13, fontWeight: 500,
            color: item.danger ? 'var(--red)' : 'var(--text)',
            cursor: 'pointer',
            transition: 'background 0.1s',
          }}
          onMouseEnter={(e) => e.currentTarget.style.background = item.danger ? 'rgba(239,68,68,0.1)' : 'var(--surface2)'}
          onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
        >
          {item.label}
        </div>
      ))}
    </div>
  );
}
