import { Handle, Position, type NodeProps } from "@xyflow/react";
import type { FeatureMapping } from "../types.js";

interface EntityNodeData {
  table: string;
  idColumn: string;
  features: FeatureMapping[];
  [key: string]: unknown;
}

export function EntityNode({ data }: NodeProps & { data: EntityNodeData }) {
  const features = data.features ?? [];
  return (
    <div
      title="Right-click to edit"
      style={{
        background: "linear-gradient(135deg, #1a3a2a 0%, #1a2d24 100%)",
        border: "1.5px solid #22c55e",
        borderRadius: 12,
        padding: "14px 18px",
        minWidth: 200,
        boxShadow: "0 4px 20px rgba(34,197,94,0.2)",
        cursor: "context-menu",
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      <Handle
        type="target"
        position={Position.Left}
        style={{
          background: "#22c55e",
          border: "2px solid #1a3a2a",
          width: 10,
          height: 10,
        }}
      />
      <Handle
        type="source"
        id="bottom"
        position={Position.Bottom}
        style={{
          background: "#22c55e",
          border: "2px solid #1a3a2a",
          width: 8,
          height: 8,
        }}
      />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 7,
          marginBottom: 8,
        }}
      >
        <div
          style={{
            width: 24,
            height: 24,
            borderRadius: 6,
            background: "rgba(34,197,94,0.2)",
            border: "1px solid rgba(34,197,94,0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 12,
          }}
        >
          📦
        </div>
        <span
          style={{
            fontSize: 10,
            fontWeight: 700,
            color: "#86efac",
            textTransform: "uppercase",
            letterSpacing: "0.08em",
          }}
        >
          Entity
        </span>
      </div>
      <div
        style={{
          fontWeight: 700,
          fontSize: 15,
          color: "#f0fdf4",
          marginBottom: 4,
        }}
      >
        {data.table || <span style={{ color: "#64748b" }}>- not set -</span>}
      </div>
      <div
        style={{
          fontSize: 11,
          color: "#4ade80",
          display: "flex",
          alignItems: "center",
          gap: 4,
        }}
      >
        <span style={{ opacity: 0.6 }}>id:</span> {data.idColumn}
      </div>
      {features.length > 0 && (
        <div
          style={{ marginTop: 8, fontSize: 10, color: "#4ade80", opacity: 0.7 }}
        >
          {features.length} feature{features.length !== 1 ? "s" : ""} ↓
        </div>
      )}
    </div>
  );
}
