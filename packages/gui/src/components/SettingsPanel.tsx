import { useState } from "react";
import { useStudioStore } from "../store.js";
import { schemaToFlow } from "../lib/schemaToFlow.js";
import { SearchableSelect } from "./SearchableSelect.js";
import type { RecVectorSchema, GlobalFeedbackConfig } from "../types.js";

// ─── helpers ────────────────────────────────────────────────────────────────

function patch(
  schema: RecVectorSchema,
  update: Partial<RecVectorSchema>
): RecVectorSchema {
  return { ...schema, ...update };
}

function useSchema() {
  const { schema, tables, setSchema, setNodes, setEdges } = useStudioStore();

  function apply(updated: RecVectorSchema) {
    setSchema(updated);
    const { nodes, edges } = schemaToFlow(updated);
    setNodes(nodes);
    setEdges(edges);
  }

  return { schema, tables, apply };
}

// ─── Section wrapper ─────────────────────────────────────────────────────────

function Section({
  title,
  badge,
  color = "var(--blue)",
  children,
}: {
  title: string;
  badge?: string | number;
  color?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(true);
  return (
    <div style={{ borderBottom: "1px solid var(--border)" }}>
      <button
        onClick={() => setOpen((o) => !o)}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "10px 16px",
          background: "none",
          border: "none",
          cursor: "pointer",
          textAlign: "left",
        }}
      >
        <span style={{ fontSize: 10, color: "var(--text-dim)", width: 12 }}>
          {open ? "▾" : "▸"}
        </span>
        <span
          style={{
            flex: 1,
            fontSize: 11,
            fontWeight: 700,
            color: "var(--text-muted)",
            textTransform: "uppercase",
            letterSpacing: "0.07em",
          }}
        >
          {title}
        </span>
        {badge !== undefined && (
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              padding: "1px 6px",
              borderRadius: 4,
              background: `${color}22`,
              color,
            }}
          >
            {badge}
          </span>
        )}
      </button>
      {open && <div style={{ padding: "0 16px 14px" }}>{children}</div>}
    </div>
  );
}

// ─── Field primitives ────────────────────────────────────────────────────────

function SField({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div style={{ marginBottom: 12 }}>
      <label
        style={{
          display: "block",
          fontSize: 10,
          fontWeight: 600,
          color: "var(--text-muted)",
          textTransform: "uppercase",
          letterSpacing: "0.06em",
          marginBottom: 4,
        }}
      >
        {label}
      </label>
      {children}
      {hint && (
        <div
          style={{
            fontSize: 10,
            color: "var(--text-dim)",
            marginTop: 3,
            lineHeight: 1.4,
          }}
        >
          {hint}
        </div>
      )}
    </div>
  );
}

function SInput({
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  value: string | number;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <input
      type={type}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      style={{
        width: "100%",
        padding: "6px 10px",
        background: "var(--input-bg)",
        border: "1.5px solid var(--input-border)",
        borderRadius: 7,
        fontSize: 12,
        color: "var(--text)",
        outline: "none",
        transition: "border-color 0.15s",
      }}
      onFocus={(e) =>
        (e.currentTarget.style.borderColor = "var(--input-focus)")
      }
      onBlur={(e) =>
        (e.currentTarget.style.borderColor = "var(--input-border)")
      }
    />
  );
}

function WeightRow({
  label,
  value,
  onChange,
  min = 0,
  max = 1,
  step = 0.05,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <div style={{ marginBottom: 10 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginBottom: 3,
        }}
      >
        <span style={{ fontSize: 11, color: "var(--text-muted)" }}>
          {label}
        </span>
        <span style={{ fontSize: 11, fontWeight: 700, color: "var(--blue)" }}>
          {value.toFixed(2)}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        style={{ width: "100%", accentColor: "var(--blue)" }}
      />
    </div>
  );
}

function AddBtn({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      style={{
        width: "100%",
        padding: "6px",
        marginTop: 6,
        background: "transparent",
        border: "1.5px dashed var(--border-light)",
        borderRadius: 7,
        fontSize: 12,
        color: "var(--text-muted)",
        cursor: "pointer",
        transition: "border-color 0.15s, color 0.15s",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = "var(--blue)";
        e.currentTarget.style.color = "var(--blue)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = "var(--border-light)";
        e.currentTarget.style.color = "var(--text-muted)";
      }}
    >
      + {label}
    </button>
  );
}

function RemoveBtn({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{
        background: "none",
        border: "none",
        cursor: "pointer",
        color: "var(--text-dim)",
        fontSize: 14,
        padding: "0 2px",
        lineHeight: 1,
        flexShrink: 0,
      }}
      onMouseEnter={(e) => (e.currentTarget.style.color = "var(--red)")}
      onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-dim)")}
      title="Remove"
    >
      ✕
    </button>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        background: "var(--surface2)",
        border: "1px solid var(--border)",
        borderRadius: 8,
        padding: "10px 12px",
        marginBottom: 8,
      }}
    >
      {children}
    </div>
  );
}

// ─── Ranking ─────────────────────────────────────────────────────────────────

function RankingSection() {
  const { schema, apply } = useSchema();
  if (!schema) return null;
  const r = schema.ranking ?? {};
  const simW = r.similarity_weight ?? 0.8;
  const popW = r.popularity_weight ?? 0.2;
  const decay = r.time_decay_factor ?? 0.95;
  const sum = simW + popW;
  const warnSum = Math.abs(sum - 1.0) > 0.05;

  function set(key: keyof typeof r, val: number) {
    apply(patch(schema, { ranking: { ...r, [key]: val } }));
  }

  return (
    <Section title="Ranking" color="var(--purple)">
      <WeightRow
        label="Similarity weight (α)"
        value={simW}
        onChange={(v) => set("similarity_weight", v)}
      />
      <WeightRow
        label="Popularity weight (β)"
        value={popW}
        onChange={(v) => set("popularity_weight", v)}
      />
      {warnSum && (
        <div
          style={{
            fontSize: 10,
            color: "var(--amber)",
            background: "rgba(245,158,11,0.1)",
            borderRadius: 5,
            padding: "4px 8px",
            marginBottom: 8,
          }}
        >
          ⚠ α + β = {sum.toFixed(2)}, should sum to ~1.0
        </div>
      )}
      <WeightRow
        label="Time decay factor"
        value={decay}
        onChange={(v) => set("time_decay_factor", v)}
        hint="Per-day decay applied to older interactions (0 = no decay, 1 = full weight forever)"
      />
      <div
        style={{
          fontSize: 10,
          color: "var(--text-dim)",
          lineHeight: 1.5,
          marginTop: 4,
        }}
      >
        Final score = α × similarity + β × log(1 + popularity)
      </div>
    </Section>
  );
}

// ─── Aggregation ──────────────────────────────────────────────────────────────

function AggregationSection() {
  const { schema, apply } = useSchema();
  if (!schema) return null;
  const agg = schema.aggregation ?? {};
  const interactions = schema.connections.interactions;

  function setAgg(key: string, val: unknown) {
    apply(patch(schema, { aggregation: { ...agg, [key]: val } }));
  }

  function setThreshold(name: string, val: string) {
    const n = parseInt(val, 10);
    const thresholds = { ...(agg.batch_thresholds ?? {}) };
    if (!val || isNaN(n)) {
      delete thresholds[name];
    } else {
      thresholds[name] = n;
    }
    setAgg("batch_thresholds", thresholds);
  }

  return (
    <Section title="Aggregation" color="var(--amber)">
      <SField
        label="Profile update strategy"
        hint={
          agg.profile_update_strategy === "incremental"
            ? "Nudges profile on every interaction. Fast (O(D)), but no time decay on hot path - schedule nightly full_recompute."
            : "Recomputes profile from last 100 interactions with time decay. Triggered by threshold or time fallback."
        }
      >
        <SearchableSelect
          value={agg.profile_update_strategy ?? "full_recompute"}
          onChange={(v) => setAgg("profile_update_strategy", v)}
          options={[
            {
              value: "full_recompute",
              label: "full_recompute",
              hint: "default - batch triggered",
            },
            {
              value: "incremental",
              label: "incremental",
              hint: "hot path - every interaction",
            },
          ]}
        />
      </SField>

      <SField
        label="Time fallback"
        hint="Trigger profile update if last update was more than N hours ago"
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <SInput
            type="number"
            value={agg.time_fallback_hours ?? 24}
            onChange={(v) => setAgg("time_fallback_hours", parseFloat(v) || 24)}
            placeholder="24"
          />
          <span
            style={{ fontSize: 11, color: "var(--text-dim)", flexShrink: 0 }}
          >
            hours
          </span>
        </div>
      </SField>

      <SField
        label="Batch thresholds per interaction"
        hint="Trigger a profile update after N interactions of this type"
      >
        {interactions.map((i) => (
          <div
            key={i.name}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              marginBottom: 6,
            }}
          >
            <span
              style={{
                fontSize: 11,
                color: "var(--text-muted)",
                flex: 1,
                fontFamily: "monospace",
              }}
            >
              {i.name}
            </span>
            <input
              type="number"
              min={1}
              value={agg.batch_thresholds?.[i.name] ?? ""}
              placeholder="10"
              onChange={(e) => setThreshold(i.name, e.target.value)}
              style={{
                width: 70,
                padding: "5px 8px",
                textAlign: "right",
                background: "var(--input-bg)",
                border: "1.5px solid var(--input-border)",
                borderRadius: 6,
                fontSize: 12,
                color: "var(--text)",
                outline: "none",
              }}
              onFocus={(e) =>
                (e.currentTarget.style.borderColor = "var(--input-focus)")
              }
              onBlur={(e) =>
                (e.currentTarget.style.borderColor = "var(--input-border)")
              }
            />
          </div>
        ))}
        {interactions.length === 0 && (
          <div style={{ fontSize: 11, color: "var(--text-dim)" }}>
            Add interactions first
          </div>
        )}
      </SField>
    </Section>
  );
}

// ─── Global Feedback ─────────────────────────────────────────────────────────

function GlobalFeedbackSection() {
  const { schema, tables, apply } = useSchema();
  if (!schema) return null;
  const feedbacks = schema.global_feedback ?? [];
  const entityTable = schema.connections.entity.table;

  // Only tables that have a FK → entity table
  const entityRelatedOpts = tables
    .filter(
      (t) =>
        t.name !== entityTable &&
        (t.foreign_keys ?? []).some((fk) => fk.to_table === entityTable)
    )
    .map((t) => ({ value: t.name, label: t.name }));

  function update(index: number, updates: Partial<GlobalFeedbackConfig>) {
    const updated = feedbacks.map((f, i) =>
      i === index ? { ...f, ...updates } : f
    );
    apply(patch(schema, { global_feedback: updated }));
  }

  function pickTable(index: number, tableName: string) {
    // Auto-derive entity_fk from the FK constraint
    const t = tables.find((t) => t.name === tableName);
    const fk = (t?.foreign_keys ?? []).find(
      (fk) => fk.to_table === entityTable
    );
    update(index, {
      table: tableName,
      name: tableName,
      entity_fk: fk?.from_column ?? "",
    });
  }

  function add() {
    apply(
      patch(schema, {
        global_feedback: [
          ...feedbacks,
          { name: "", table: "", entity_fk: "", aggregation: "count" as const },
        ],
      })
    );
  }

  function remove(index: number) {
    apply(
      patch(schema, {
        global_feedback: feedbacks.filter((_, i) => i !== index),
      })
    );
  }

  return (
    <Section
      title="Global feedback"
      badge={feedbacks.length || undefined}
      color="var(--green)"
    >
      <div
        style={{
          fontSize: 10,
          color: "var(--text-dim)",
          marginBottom: 10,
          lineHeight: 1.5,
        }}
      >
        Aggregate stats used for popularity scoring (e.g. total likes, purchase
        count). Only tables with a FK →{" "}
        <span style={{ fontFamily: "monospace", color: "var(--text-muted)" }}>
          {entityTable || "entity"}
        </span>{" "}
        are shown.
      </div>
      {entityRelatedOpts.length === 0 && (
        <div style={{ fontSize: 11, color: "var(--amber)", marginBottom: 10 }}>
          No tables found with a FK → {entityTable || "entity table"}. Add FK
          constraints in your DB then re-introspect.
        </div>
      )}
      {feedbacks.map((fb, i) => (
        <Card key={i}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 8,
            }}
          >
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: "var(--text-muted)",
                fontFamily: "monospace",
              }}
            >
              {fb.table || (
                <span
                  style={{
                    color: "var(--text-dim)",
                    fontStyle: "italic",
                    fontFamily: "inherit",
                  }}
                >
                  pick a table below
                </span>
              )}
            </span>
            {fb.table && fb.entity_fk && (
              <span
                style={{ fontSize: 10, color: "var(--green)", marginLeft: 4 }}
              >
                ✓ {fb.entity_fk}
              </span>
            )}
            <RemoveBtn onClick={() => remove(i)} />
          </div>
          <SField label="Table">
            <SearchableSelect
              value={fb.table}
              onChange={(v) => pickTable(i, v)}
              options={entityRelatedOpts}
              placeholder="Search tables…"
            />
          </SField>
          <SField label="Aggregation">
            <SearchableSelect
              value={fb.aggregation}
              onChange={(v) =>
                update(i, {
                  aggregation: v as GlobalFeedbackConfig["aggregation"],
                })
              }
              options={[
                { value: "count", label: "count", hint: "number of rows" },
                { value: "sum", label: "sum", hint: "sum of a value column" },
                {
                  value: "avg",
                  label: "avg",
                  hint: "average of a value column",
                },
              ]}
            />
          </SField>
        </Card>
      ))}
      <AddBtn onClick={add} label="Add global feedback" />
    </Section>
  );
}

// ─── Root panel ───────────────────────────────────────────────────────────────

export function SettingsPanel() {
  const { settingsOpen, setSettingsOpen, schema } = useStudioStore();

  return (
    <>
      {/* Toggle button - always visible on the right edge */}
      <button
        onClick={() => setSettingsOpen(!settingsOpen)}
        title={settingsOpen ? "Close settings" : "Open settings"}
        style={{
          position: "fixed",
          right: settingsOpen ? 320 : 0,
          top: "50%",
          transform: "translateY(-50%)",
          zIndex: 500,
          width: 28,
          height: 56,
          background: settingsOpen ? "var(--surface3)" : "var(--surface2)",
          border: "1px solid var(--border-light)",
          borderRight: settingsOpen ? "1px solid var(--border-light)" : "none",
          borderRadius: settingsOpen ? "8px 0 0 8px" : "8px 0 0 8px",
          cursor: "pointer",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 3,
          transition: "right 0.25s ease, background 0.15s",
          color: settingsOpen ? "var(--text)" : "var(--text-muted)",
          fontSize: 14,
        }}
        onMouseEnter={(e) =>
          (e.currentTarget.style.background = "var(--surface3)")
        }
        onMouseLeave={(e) =>
          (e.currentTarget.style.background = settingsOpen
            ? "var(--surface3)"
            : "var(--surface2)")
        }
      >
        {settingsOpen ? "›" : "⚙"}
      </button>

      {/* Panel */}
      <div
        style={{
          position: "fixed",
          right: 0,
          top: 52,
          bottom: 0,
          width: 320,
          background: "var(--surface)",
          borderLeft: "1px solid var(--border)",
          display: "flex",
          flexDirection: "column",
          transform: settingsOpen ? "translateX(0)" : "translateX(100%)",
          transition: "transform 0.25s ease",
          zIndex: 400,
          overflowY: "auto",
        }}
      >
        {/* Panel header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "14px 16px",
            borderBottom: "1px solid var(--border)",
            flexShrink: 0,
          }}
        >
          <div>
            <div
              style={{ fontWeight: 700, fontSize: 13, color: "var(--text)" }}
            >
              Schema Settings
            </div>
            <div
              style={{ fontSize: 10, color: "var(--text-dim)", marginTop: 1 }}
            >
              Aggregation · Ranking · Features · Feedback
            </div>
          </div>
          <button
            onClick={() => setSettingsOpen(false)}
            style={{
              background: "none",
              border: "none",
              color: "var(--text-dim)",
              cursor: "pointer",
              fontSize: 16,
              padding: 4,
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "var(--text)")}
            onMouseLeave={(e) =>
              (e.currentTarget.style.color = "var(--text-dim)")
            }
          >
            ✕
          </button>
        </div>

        {!schema ? (
          <div
            style={{
              padding: 20,
              fontSize: 12,
              color: "var(--text-dim)",
              lineHeight: 1.6,
            }}
          >
            No schema loaded. Set a User and Entity table first.
          </div>
        ) : (
          <>
            <RankingSection />
            <AggregationSection />
            <GlobalFeedbackSection />
            <div style={{ height: 24 }} />
          </>
        )}
      </div>
    </>
  );
}
