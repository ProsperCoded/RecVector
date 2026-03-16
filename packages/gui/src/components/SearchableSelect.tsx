import { useState, useRef, useEffect, useCallback } from "react";

export interface SelectOption {
  value: string;
  label: string;
  badge?: string; // e.g. "🔑" or "FK"
  hint?: string; // secondary text e.g. "→ users.id"
  dimmed?: boolean; // greyed out style
}

interface Props {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
}

export function SearchableSelect({
  value,
  onChange,
  options,
  placeholder = "- select -",
  disabled,
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlighted, setHighlighted] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value);

  const filtered = query
    ? options.filter(
        (o) =>
          o.label.toLowerCase().includes(query.toLowerCase()) ||
          (o.hint ?? "").toLowerCase().includes(query.toLowerCase())
      )
    : options;

  // Close on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setQuery("");
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Focus input when opened
  useEffect(() => {
    if (open) {
      setHighlighted(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  // Scroll highlighted item into view
  useEffect(() => {
    const item = listRef.current?.children[highlighted] as
      | HTMLElement
      | undefined;
    item?.scrollIntoView({ block: "nearest" });
  }, [highlighted]);

  const select = useCallback(
    (val: string) => {
      onChange(val);
      setOpen(false);
      setQuery("");
    },
    [onChange]
  );

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!open) {
      if (e.key === "Enter" || e.key === " ") setOpen(true);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlighted((h) => Math.min(h + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlighted((h) => Math.max(h - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const o = filtered[highlighted];
      if (o) select(o.value);
    } else if (e.key === "Escape") {
      setOpen(false);
      setQuery("");
    }
  }

  // Shared border style
  const borderColor = open ? "var(--input-focus)" : "var(--input-border)";

  return (
    <div
      ref={containerRef}
      style={{ position: "relative" }}
      onKeyDown={handleKeyDown}
    >
      {/* Trigger - becomes a search input when open */}
      <div
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "8px 12px",
          background: "var(--input-bg)",
          border: `1.5px solid ${borderColor}`,
          borderRadius: open ? "8px 8px 0 0" : 8,
          cursor: disabled ? "not-allowed" : "text",
          transition: "border-color 0.15s",
          boxSizing: "border-box",
        }}
        onClick={() => {
          if (!disabled && !open) setOpen(true);
        }}
      >
        {open ? (
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setHighlighted(0);
            }}
            placeholder={selected ? selected.label : "Search tables…"}
            style={{
              flex: 1,
              background: "transparent",
              border: "none",
              outline: "none",
              color: "var(--text)",
              fontSize: 13,
              minWidth: 0,
            }}
          />
        ) : (
          <span
            style={{
              flex: 1,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              fontSize: 13,
              color: selected ? "var(--text)" : "var(--text-dim)",
            }}
          >
            {selected ? (
              <>
                {selected.badge && (
                  <span style={{ marginRight: 5 }}>{selected.badge}</span>
                )}
                {selected.label}
                {selected.hint && (
                  <span
                    style={{
                      color: "var(--text-dim)",
                      marginLeft: 6,
                      fontSize: 11,
                    }}
                  >
                    {selected.hint}
                  </span>
                )}
              </>
            ) : (
              placeholder
            )}
          </span>
        )}
        <span
          style={{
            color: "var(--text-dim)",
            fontSize: 11,
            flexShrink: 0,
            transform: open ? "rotate(180deg)" : "none",
            transition: "transform 0.15s",
            pointerEvents: open ? "auto" : "none",
            cursor: "pointer",
          }}
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setOpen((o) => {
              if (o) setQuery("");
              return !o;
            });
          }}
        >
          ▾
        </span>
      </div>

      {/* Dropdown - options only, no extra search row */}
      {open && (
        <div
          style={{
            position: "absolute",
            top: "100%",
            left: 0,
            right: 0,
            zIndex: 3000,
            background: "var(--modal-bg)",
            border: "1.5px solid var(--input-focus)",
            borderTop: "1px solid var(--border)",
            borderRadius: "0 0 10px 10px",
            boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
            overflow: "hidden",
          }}
        >
          <div ref={listRef} style={{ maxHeight: 220, overflowY: "auto" }}>
            {filtered.length === 0 ? (
              <div
                style={{
                  padding: "10px 14px",
                  color: "var(--text-dim)",
                  fontSize: 12,
                }}
              >
                No results
              </div>
            ) : (
              filtered.map((opt, i) => (
                <div
                  key={opt.value}
                  onMouseDown={() => select(opt.value)}
                  onMouseEnter={() => setHighlighted(i)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "8px 14px",
                    cursor: "pointer",
                    background:
                      i === highlighted ? "var(--surface3)" : "transparent",
                    color: opt.dimmed ? "var(--text-dim)" : "var(--text)",
                    fontSize: 13,
                    transition: "background 0.1s",
                  }}
                >
                  {opt.badge && (
                    <span style={{ fontSize: 11, flexShrink: 0 }}>
                      {opt.badge}
                    </span>
                  )}
                  <span
                    style={{
                      flex: 1,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {opt.label}
                  </span>
                  {opt.hint && (
                    <span
                      style={{
                        fontSize: 11,
                        color: "var(--text-dim)",
                        flexShrink: 0,
                      }}
                    >
                      {opt.hint}
                    </span>
                  )}
                  {opt.value === value && (
                    <span
                      style={{
                        color: "var(--blue)",
                        fontSize: 11,
                        flexShrink: 0,
                      }}
                    >
                      ✓
                    </span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
