import { useState } from "react";
import { Modal, Field, Input, SaveBtn, Divider } from "./Modal.js";
import { SearchableSelect, type SelectOption } from "./SearchableSelect.js";
import { useStudioStore } from "../store.js";
import { schemaToFlow } from "../lib/schemaToFlow.js";
import type {
  RecVectorSchema,
  InteractionConfig,
  DbTable,
  FeatureMapping,
  FeatureSource,
} from "../types.js";

// ─── helpers ────────────────────────────────────────────────────────────────

function applySchema(schema: RecVectorSchema) {
  const { setSchema, setNodes, setEdges } = useStudioStore.getState();
  setSchema(schema);
  const { nodes, edges } = schemaToFlow(schema);
  setNodes(nodes);
  setEdges(edges);
}

function close() {
  useStudioStore.getState().setModal(null);
}

function sortedCols(tableName: string, tables: DbTable[]) {
  const t = tables.find((t) => t.name === tableName);
  if (!t) return { cols: [], fkSet: new Set<string>() };
  const fkSet = new Set((t.foreign_keys ?? []).map((fk) => fk.from_column));
  const fkCols = (t.columns ?? []).filter((c) => fkSet.has(c.name));
  const rest = (t.columns ?? []).filter((c) => !fkSet.has(c.name));
  return { cols: [...fkCols, ...rest], fkSet };
}

function guessFk(
  tableName: string,
  refTable: string,
  tables: DbTable[]
): string {
  const t = tables.find((t) => t.name === tableName);
  if (!t) return "";
  const actual = (t.foreign_keys ?? []).find((fk) => fk.to_table === refTable);
  if (actual) return actual.from_column;
  const singular = refTable.replace(/s$/, "");
  const heuristic = (t.columns ?? []).find(
    (c) => c.name === `${singular}_id` || c.name === `${refTable}_id`
  );
  return heuristic?.name ?? "";
}

function guessTimestamp(tableName: string, tables: DbTable[]): string {
  const t = tables.find((t) => t.name === tableName);
  if (!t) return "";
  const candidates = [
    "created_at",
    "timestamp",
    "occurred_at",
    "event_at",
    "interacted_at",
    "time",
  ];
  for (const c of candidates) {
    if ((t.columns ?? []).some((col) => col.name === c)) return c;
  }
  return (
    (t.columns ?? []).find((c) => c.type.startsWith("timestamp"))?.name ?? ""
  );
}

function fkHintFor(
  tableName: string,
  colName: string,
  tables: DbTable[]
): string {
  const t = tables.find((t) => t.name === tableName);
  const fk = (t?.foreign_keys ?? []).find((f) => f.from_column === colName);
  return fk ? `→ ${fk.to_table}.${fk.to_column}` : "";
}

function tableOptions(tables: DbTable[]): SelectOption[] {
  return tables.map((t) => ({ value: t.name, label: t.name }));
}

function colOptions(tableName: string, tables: DbTable[]): SelectOption[] {
  const { cols, fkSet } = sortedCols(tableName, tables);
  return cols.map((c) => ({
    value: c.name,
    label: c.name,
    badge: fkSet.has(c.name) ? "🔑" : undefined,
    hint: fkHintFor(tableName, c.name, tables) || `(${c.type})`,
  }));
}

// ─── Edit User ───────────────────────────────────────────────────────────────

export function EditUserModal() {
  const { schema, tables } = useStudioStore();
  const conn = schema?.connections.user;
  const [table, setTable] = useState(conn?.table ?? "");
  const [idCol, setIdCol] = useState(conn?.id_column ?? "id");

  const cols = colOptions(table, tables);

  function save() {
    if (!table) return;
    const base = schema ?? {
      version: "1.0.0",
      connections: {
        user: { table: "", id_column: "id" },
        entity: { table: "", id_column: "id" },
        interactions: [],
      },
    };
    applySchema({
      ...base,
      connections: { ...base.connections, user: { table, id_column: idCol } },
    });
    close();
  }

  return (
    <Modal title="Edit User Connection" onClose={close}>
      <p
        style={{
          fontSize: 12,
          color: "var(--text-muted)",
          marginBottom: 16,
          lineHeight: 1.5,
        }}
      >
        The User table contains the people who receive recommendations.
      </p>
      <Field label="Table">
        <SearchableSelect
          value={table}
          onChange={(v) => {
            setTable(v);
            setIdCol("id");
          }}
          options={tableOptions(tables)}
          placeholder="Search tables…"
        />
      </Field>
      {table && (
        <Field label="Primary key column">
          <SearchableSelect
            value={idCol}
            onChange={setIdCol}
            options={cols}
            placeholder="Search columns…"
          />
        </Field>
      )}
      <Divider />
      <SaveBtn
        onClick={save}
        disabled={!table || !idCol}
        label="Save User connection"
      />
    </Modal>
  );
}

// ─── Edit Entity ─────────────────────────────────────────────────────────────

export function EditEntityModal() {
  const { schema, tables } = useStudioStore();
  const conn = schema?.connections.entity;
  const [table, setTable] = useState(conn?.table ?? "");
  const [idCol, setIdCol] = useState(conn?.id_column ?? "id");

  const cols = colOptions(table, tables);

  function save() {
    if (!table) return;
    const base = schema ?? {
      version: "1.0.0",
      connections: {
        user: { table: "", id_column: "id" },
        entity: { table: "", id_column: "id" },
        interactions: [],
      },
    };
    applySchema({
      ...base,
      connections: { ...base.connections, entity: { table, id_column: idCol } },
    });
    close();
  }

  return (
    <Modal title="Edit Entity Connection" onClose={close}>
      <p
        style={{
          fontSize: 12,
          color: "var(--text-muted)",
          marginBottom: 16,
          lineHeight: 1.5,
        }}
      >
        The Entity table contains the items being recommended (products, videos,
        articles…).
      </p>
      <Field label="Table">
        <SearchableSelect
          value={table}
          onChange={(v) => {
            setTable(v);
            setIdCol("id");
          }}
          options={tableOptions(tables)}
          placeholder="Search tables…"
        />
      </Field>
      {table && (
        <Field label="Primary key column">
          <SearchableSelect
            value={idCol}
            onChange={setIdCol}
            options={cols}
            placeholder="Search columns…"
          />
        </Field>
      )}
      <Divider />
      <SaveBtn
        onClick={save}
        disabled={!table || !idCol}
        label="Save Entity connection"
      />
    </Modal>
  );
}

// ─── Interaction Form ─────────────────────────────────────────────────────────

function InteractionForm({
  initial,
  onSave,
  onDelete,
  tables: dbTables,
}: {
  initial: Partial<InteractionConfig>;
  onSave: (i: InteractionConfig) => void;
  onDelete?: () => void;
  tables: DbTable[];
}) {
  const { schema } = useStudioStore();
  const userTable = schema?.connections.user.table ?? "";
  const entityTable = schema?.connections.entity.table ?? "";

  const [name, setName] = useState(initial.name ?? "");
  const [table, setTable] = useState(initial.table ?? "");
  const [userFk, setUserFk] = useState(initial.user_fk ?? "");
  const [entityFk, setEntityFk] = useState(initial.entity_fk ?? "");
  const [tsCol, setTsCol] = useState(initial.timestamp_column ?? "");
  const [weight, setWeight] = useState(initial.base_weight ?? 1.0);

  function handleTableChange(t: string) {
    setTable(t);
    // Default name to table name if not manually set
    if (!name || name === table) setName(t);
    setUserFk(guessFk(t, userTable, dbTables));
    setEntityFk(guessFk(t, entityTable, dbTables));
    setTsCol(guessTimestamp(t, dbTables));
  }

  const { fkSet } = sortedCols(table, dbTables);
  const cols = colOptions(table, dbTables);

  // FK validation
  const fks = dbTables.find((t) => t.name === table)?.foreign_keys ?? [];
  const linksToUser = !userTable || fks.some((fk) => fk.to_table === userTable);
  const linksToEntity =
    !entityTable || fks.some((fk) => fk.to_table === entityTable);
  const missingLinks: string[] = [];
  if (table && userTable && !linksToUser)
    missingLinks.push(`No FK from "${table}" → "${userTable}" (User table)`);
  if (table && entityTable && !linksToEntity)
    missingLinks.push(
      `No FK from "${table}" → "${entityTable}" (Entity table)`
    );

  const canSave =
    !!name &&
    !!table &&
    !!userFk &&
    !!entityFk &&
    !!tsCol &&
    missingLinks.length === 0;

  const weightColor =
    weight >= 0.7
      ? "var(--green)"
      : weight >= 0.4
      ? "var(--amber)"
      : "var(--red)";

  return (
    <>
      <Field label="Interaction name">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. view, like, purchase"
        />
      </Field>

      <Field label="Interaction table">
        <SearchableSelect
          value={table}
          onChange={handleTableChange}
          options={tableOptions(dbTables)}
          placeholder="Search tables…"
        />
      </Field>

      {/* FK missing warning - hard block */}
      {missingLinks.length > 0 && (
        <div
          style={{
            background: "rgba(239,68,68,0.1)",
            border: "1.5px solid rgba(239,68,68,0.35)",
            borderRadius: 8,
            padding: "12px 14px",
            marginBottom: 14,
          }}
        >
          <div
            style={{
              fontWeight: 700,
              color: "var(--red)",
              fontSize: 13,
              marginBottom: 6,
            }}
          >
            Missing foreign key relationships
          </div>
          {missingLinks.map((msg, i) => (
            <div
              key={i}
              style={{ fontSize: 12, color: "#fca5a5", marginBottom: 3 }}
            >
              • {msg}
            </div>
          ))}
          <div
            style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 8 }}
          >
            Add the FK constraints in your DB then click Introspect DB again.
          </div>
        </div>
      )}

      {table && missingLinks.length === 0 && (
        <>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 12,
              marginBottom: 14,
            }}
          >
            <Field label="User FK column">
              <SearchableSelect
                value={userFk}
                onChange={setUserFk}
                options={cols}
                placeholder="Search…"
              />
              {userFk && fkSet.has(userFk) && (
                <div
                  style={{ fontSize: 10, color: "var(--green)", marginTop: 4 }}
                >
                  ✓ confirmed FK {fkHintFor(table, userFk, dbTables)}
                </div>
              )}
            </Field>
            <Field label="Entity FK column">
              <SearchableSelect
                value={entityFk}
                onChange={setEntityFk}
                options={cols}
                placeholder="Search…"
              />
              {entityFk && fkSet.has(entityFk) && (
                <div
                  style={{ fontSize: 10, color: "var(--green)", marginTop: 4 }}
                >
                  ✓ confirmed FK {fkHintFor(table, entityFk, dbTables)}
                </div>
              )}
            </Field>
          </div>

          <Field label="Timestamp column">
            <SearchableSelect
              value={tsCol}
              onChange={setTsCol}
              options={cols}
              placeholder="Search…"
            />
          </Field>

          <Divider />

          <Field
            label={`Signal weight - ${weight.toFixed(2)}`}
            hint="How strongly this interaction influences recommendations"
          >
            <div style={{ padding: "4px 0" }}>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={weight}
                onChange={(e) => setWeight(parseFloat(e.target.value))}
                style={{ width: "100%", accentColor: weightColor }}
              />
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 11,
                  color: "var(--text-dim)",
                  marginTop: 2,
                }}
              >
                <span>0 - weak (hover, view)</span>
                <span style={{ color: weightColor, fontWeight: 600 }}>
                  {weight.toFixed(2)}
                </span>
                <span>1 - strong (purchase, like)</span>
              </div>
            </div>
          </Field>
        </>
      )}

      <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
        {onDelete && (
          <button
            onClick={onDelete}
            style={{
              flex: 1,
              padding: "9px",
              background: "rgba(239,68,68,0.1)",
              color: "var(--red)",
              border: "1.5px solid rgba(239,68,68,0.3)",
              borderRadius: 8,
              fontWeight: 600,
              fontSize: 13,
              cursor: "pointer",
              transition: "background 0.15s",
            }}
            onMouseEnter={(e) =>
              (e.currentTarget.style.background = "rgba(239,68,68,0.2)")
            }
            onMouseLeave={(e) =>
              (e.currentTarget.style.background = "rgba(239,68,68,0.1)")
            }
          >
            Delete
          </button>
        )}
        <button
          onClick={() =>
            onSave({
              name,
              table,
              user_fk: userFk,
              entity_fk: entityFk,
              timestamp_column: tsCol,
              base_weight: weight,
            })
          }
          disabled={!canSave}
          style={{
            flex: 2,
            padding: "9px",
            background: canSave ? "var(--blue)" : "var(--surface3)",
            color: canSave ? "#fff" : "var(--text-dim)",
            border: "none",
            borderRadius: 8,
            fontWeight: 700,
            fontSize: 13,
            cursor: canSave ? "pointer" : "not-allowed",
            transition: "background 0.15s",
          }}
          onMouseEnter={(e) => {
            if (canSave) e.currentTarget.style.background = "var(--blue-dark)";
          }}
          onMouseLeave={(e) => {
            if (canSave) e.currentTarget.style.background = "var(--blue)";
          }}
        >
          Save interaction
        </button>
      </div>
    </>
  );
}

export function EditInteractionModal({
  interactionName,
}: {
  interactionName: string;
}) {
  const { schema, tables } = useStudioStore();
  const existing = schema?.connections.interactions.find(
    (i) => i.name === interactionName
  );

  function save(updated: InteractionConfig) {
    if (!schema) return;
    const interactions = schema.connections.interactions.map((i) =>
      i.name === interactionName ? updated : i
    );
    applySchema({
      ...schema,
      connections: { ...schema.connections, interactions },
    });
    close();
  }

  function del() {
    if (!schema) return;
    const interactions = schema.connections.interactions.filter(
      (i) => i.name !== interactionName
    );
    applySchema({
      ...schema,
      connections: { ...schema.connections, interactions },
    });
    close();
  }

  return (
    <Modal title={`Edit Interaction · ${interactionName}`} onClose={close}>
      <InteractionForm
        initial={existing ?? {}}
        onSave={save}
        onDelete={del}
        tables={tables}
      />
    </Modal>
  );
}

export function AddInteractionModal() {
  const { schema, tables } = useStudioStore();

  function save(newInteraction: InteractionConfig) {
    if (!schema) return;
    const exists = schema.connections.interactions.some(
      (i) => i.name === newInteraction.name
    );
    if (exists) {
      alert(`An interaction named "${newInteraction.name}" already exists.`);
      return;
    }
    applySchema({
      ...schema,
      connections: {
        ...schema.connections,
        interactions: [...schema.connections.interactions, newInteraction],
      },
    });
    close();
  }

  return (
    <Modal title="Add Interaction" onClose={close}>
      <p
        style={{
          fontSize: 12,
          color: "var(--text-muted)",
          marginBottom: 16,
          lineHeight: 1.5,
        }}
      >
        An interaction is a user action on an entity (view, like, purchase…).
        The interaction table must have FKs to both the User and Entity tables.
      </p>
      <InteractionForm initial={{}} onSave={save} tables={tables} />
    </Modal>
  );
}

// ─── Edit Features ────────────────────────────────────────────────────────────

const CATEGORICAL_NAME_HINTS = new Set([
  "type",
  "status",
  "genre",
  "category",
  "kind",
  "state",
  "role",
  "tier",
  "level",
  "label",
  "tag",
  "class",
  "mode",
  "format",
]);

function inferFeatureType(
  colName: string,
  colType: string
): FeatureMapping["type"] {
  const t = colType.toLowerCase();
  const n = colName.toLowerCase();
  if (t.includes("[]") || t.startsWith("array") || t.includes("json"))
    return "multi_categorical";
  if (
    t.includes("int") ||
    t.includes("numeric") ||
    t.includes("float") ||
    t.includes("decimal") ||
    t.includes("real") ||
    t.includes("double") ||
    t.includes("money") ||
    t.includes("number")
  )
    return "numeric";
  if (t.includes("bool")) return "categorical";
  // text-ish types: distinguish free text vs enum
  if (
    t.includes("text") ||
    t.includes("varchar") ||
    t.includes("char") ||
    t.includes("string")
  ) {
    for (const hint of CATEGORICAL_NAME_HINTS) {
      if (n === hint || n.endsWith(`_${hint}`) || n.startsWith(`${hint}_`))
        return "categorical";
    }
    return "text";
  }
  return "categorical";
}

function inferFeatureName(colName: string): string {
  // Strip common FK suffixes: tag_id → tag, category_id → category
  return colName.replace(/_id$/, "").replace(/^fk_/, "");
}

function colTypeFor(
  tableName: string,
  colName: string,
  tables: DbTable[]
): string {
  const t = tables.find((t) => t.name === tableName);
  return t?.columns.find((c) => c.name === colName)?.type ?? "";
}

const TYPE_COLOR: Record<string, string> = {
  categorical: "var(--blue)",
  multi_categorical: "var(--purple)",
  numeric: "var(--amber)",
  text: "#ec4899",
};

/** Tables that have a real FK pointing to entityTable */
function linkingTableOpts(
  entityTable: string,
  tables: DbTable[]
): SelectOption[] {
  return tables
    .filter(
      (t) =>
        t.name !== entityTable &&
        (t.foreign_keys ?? []).some((fk) => fk.to_table === entityTable)
    )
    .map((t) => ({ value: t.name, label: t.name }));
}

/** FK columns on a linking table that point away from the entity (i.e. to other tables) */
function featureFkOpts(
  joinTable: string,
  entityTable: string,
  tables: DbTable[]
): SelectOption[] {
  const t = tables.find((t) => t.name === joinTable);
  return (t?.foreign_keys ?? [])
    .filter((fk) => fk.to_table !== entityTable)
    .map((fk) => ({
      value: fk.from_column,
      label: fk.from_column,
      hint: `→ ${fk.to_table}.${fk.to_column}`,
      badge: "🔑",
    }));
}

function FeatureMappingRow({
  mapping,
  index,
  entityTable,
  tables,
  onChange,
  onRemove,
}: {
  mapping: FeatureMapping;
  index: number;
  entityTable: string;
  tables: DbTable[];
  onChange: (index: number, m: FeatureMapping) => void;
  onRemove: (index: number) => void;
}) {
  const color = TYPE_COLOR[mapping.type] ?? "var(--blue)";

  function applyInfer(
    m: FeatureMapping,
    col: string,
    table: string
  ): FeatureMapping {
    const colType = colTypeFor(table, col, tables);
    return {
      ...m,
      name: inferFeatureName(col),
      type: inferFeatureType(col, colType),
    };
  }

  function switchMode(mode: "column" | "join") {
    onChange(index, {
      ...mapping,
      source: {
        mode,
        column: "",
        join_table: "",
        entity_fk: "",
        feature_fk: "",
        feature_table: "",
        feature_value_column: "",
      },
    });
  }

  function pickColumn(col: string) {
    const updated: FeatureMapping = {
      ...mapping,
      source: { mode: "column", column: col },
    };
    onChange(index, applyInfer(updated, col, entityTable));
  }

  function pickJoinTable(joinTable: string) {
    const entityFk = guessFk(joinTable, entityTable, tables);
    onChange(index, {
      ...mapping,
      source: {
        mode: "join",
        join_table: joinTable,
        entity_fk: entityFk,
        feature_fk: "",
        feature_table: "",
        feature_value_column: "",
      },
    });
  }

  function pickFeatureFk(featureFk: string) {
    // Derive feature_table from the FK constraint
    const joinTable = mapping.source.join_table ?? "";
    const t = tables.find((t) => t.name === joinTable);
    const fk = (t?.foreign_keys ?? []).find(
      (fk) => fk.from_column === featureFk
    );
    const featureTable = fk?.to_table ?? "";
    onChange(index, {
      ...mapping,
      source: {
        ...mapping.source,
        mode: "join",
        feature_fk: featureFk,
        feature_table: featureTable,
        feature_value_column: "",
      } as FeatureSource,
    });
  }

  function pickValueCol(col: string) {
    const featureTable = mapping.source.feature_table ?? "";
    const updated: FeatureMapping = {
      ...mapping,
      source: {
        ...mapping.source,
        mode: "join",
        feature_value_column: col,
      } as FeatureSource,
    };
    onChange(index, applyInfer(updated, col, featureTable));
  }

  const src = mapping.source;
  const isReady =
    src.mode === "column" ? !!src.column : !!src.feature_value_column;

  return (
    <div
      style={{
        background: "var(--surface2)",
        border: `1.5px solid ${isReady ? color + "55" : "var(--border)"}`,
        borderRadius: 10,
        padding: "12px 14px",
        marginBottom: 10,
        animation: "slideUp 0.15s ease",
        transition: "border-color 0.2s",
      }}
    >
      {/* Header: derived name + type badge + remove */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          marginBottom: 10,
        }}
      >
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: isReady ? color : "var(--text-dim)",
            fontFamily: "monospace",
            flex: 1,
          }}
        >
          {mapping.name || (
            <span style={{ color: "var(--text-dim)", fontStyle: "italic" }}>
              pick a column below
            </span>
          )}
        </span>
        {isReady && (
          <span
            style={{
              fontSize: 9,
              fontWeight: 700,
              padding: "2px 6px",
              borderRadius: 4,
              background: `${color}22`,
              color,
              textTransform: "uppercase",
              letterSpacing: "0.05em",
            }}
          >
            {mapping.type.replace("_", " ")}
          </span>
        )}
        <button
          onClick={() => onRemove(index)}
          style={{
            background: "none",
            border: "none",
            color: "var(--text-dim)",
            cursor: "pointer",
            fontSize: 14,
            padding: "0 2px",
            lineHeight: 1,
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = "var(--red)")}
          onMouseLeave={(e) =>
            (e.currentTarget.style.color = "var(--text-dim)")
          }
        >
          ✕
        </button>
      </div>

      {/* Mode tabs */}
      <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
        {(["column", "join"] as const).map((mode) => (
          <button
            key={mode}
            onClick={() => switchMode(mode)}
            style={{
              padding: "3px 10px",
              borderRadius: 5,
              fontSize: 11,
              fontWeight: 600,
              border:
                src.mode === mode
                  ? `1.5px solid ${color}`
                  : "1.5px solid var(--border)",
              background: src.mode === mode ? `${color}18` : "transparent",
              color: src.mode === mode ? color : "var(--text-dim)",
              cursor: "pointer",
              transition: "all 0.12s",
            }}
          >
            {mode === "column" ? "column" : "join"}
          </button>
        ))}
      </div>

      {src.mode === "column" ? (
        <SearchableSelect
          value={src.column ?? ""}
          onChange={pickColumn}
          options={colOptions(entityTable, tables)}
          placeholder={`Pick column from ${entityTable || "entity table"}…`}
        />
      ) : (
        <>
          {/* Step 1: linking table - filtered to tables with FK → entity */}
          <SearchableSelect
            value={src.join_table ?? ""}
            onChange={pickJoinTable}
            options={linkingTableOpts(entityTable, tables)}
            placeholder="Linking table (has FK → entity)…"
          />

          {/* Step 2: feature FK col - only FK cols pointing away from entity */}
          {src.join_table &&
            (() => {
              const opts = featureFkOpts(src.join_table, entityTable, tables);
              if (opts.length === 0)
                return (
                  <div
                    style={{
                      fontSize: 11,
                      color: "var(--amber)",
                      marginTop: 8,
                    }}
                  >
                    ⚠ No outbound FKs found on {src.join_table} (other than →{" "}
                    {entityTable})
                  </div>
                );
              return (
                <div style={{ marginTop: 8 }}>
                  <SearchableSelect
                    value={src.feature_fk ?? ""}
                    onChange={pickFeatureFk}
                    options={opts}
                    placeholder="Feature FK column…"
                  />
                  {src.feature_table && (
                    <div
                      style={{
                        fontSize: 10,
                        color: "var(--text-dim)",
                        marginTop: 4,
                      }}
                    >
                      → feature table:{" "}
                      <span
                        style={{
                          color: "var(--text-muted)",
                          fontFamily: "monospace",
                        }}
                      >
                        {src.feature_table}
                      </span>
                    </div>
                  )}
                </div>
              );
            })()}

          {/* Step 3: value column from feature table */}
          {src.feature_table && (
            <div style={{ marginTop: 8 }}>
              <SearchableSelect
                value={src.feature_value_column ?? ""}
                onChange={pickValueCol}
                options={colOptions(src.feature_table, tables)}
                placeholder={`Value column from ${src.feature_table}…`}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function EditFeaturesModal() {
  const { schema, tables } = useStudioStore();
  const entityTable = schema?.connections.entity.table ?? "";
  const existing = schema?.features?.mappings ?? [];
  const [mappings, setMappings] = useState<FeatureMapping[]>(existing);

  function addMapping() {
    setMappings((prev) => [
      ...prev,
      { name: "", type: "categorical", source: { mode: "column", column: "" } },
    ]);
  }

  function updateMapping(index: number, m: FeatureMapping) {
    setMappings((prev) => prev.map((x, i) => (i === index ? m : x)));
  }

  function removeMapping(index: number) {
    setMappings((prev) => prev.filter((_, i) => i !== index));
  }

  function save() {
    if (!schema) return;
    const features =
      mappings.length === 0
        ? undefined
        : { from_entity_table: entityTable, mappings };
    applySchema({ ...schema, features });
    close();
  }

  return (
    <Modal title={`Features · ${entityTable || "Entity"}`} onClose={close}>
      <p
        style={{
          fontSize: 12,
          color: "var(--text-muted)",
          marginBottom: 16,
          lineHeight: 1.6,
        }}
      >
        Select which columns (or join paths) to use as features when building
        entity embeddings. Each feature becomes part of the vector that drives
        similarity search.
      </p>

      {mappings.length === 0 && (
        <div
          style={{
            border: "1.5px dashed var(--border-light)",
            borderRadius: 10,
            padding: "24px",
            textAlign: "center",
            marginBottom: 14,
            color: "var(--text-dim)",
            fontSize: 12,
          }}
        >
          No features yet. Add a feature below to define what makes entities
          similar.
        </div>
      )}

      {mappings.map((m, i) => (
        <FeatureMappingRow
          key={i}
          mapping={m}
          index={i}
          entityTable={entityTable}
          tables={tables}
          onChange={updateMapping}
          onRemove={removeMapping}
        />
      ))}

      <button
        onClick={addMapping}
        style={{
          width: "100%",
          padding: "8px",
          marginBottom: 16,
          background: "transparent",
          border: "1.5px dashed var(--border-light)",
          borderRadius: 8,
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
        + Add feature mapping
      </button>

      <Divider />
      <SaveBtn
        onClick={save}
        label={`Save ${mappings.length} feature${
          mappings.length !== 1 ? "s" : ""
        }`}
      />
    </Modal>
  );
}
