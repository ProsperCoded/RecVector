import { Handle, Position, type NodeProps } from "@xyflow/react";
import type { FeatureMapping } from "../types.js";

interface FeatureNodeData {
  feature: FeatureMapping;
  [key: string]: unknown;
}

const TYPE_COLOR: Record<string, string> = {
  categorical: "#06b6d4",
  multi_categorical: "#8b5cf6",
  numeric: "#f59e0b",
  text: "#ec4899",
};

const TYPE_ICON: Record<string, string> = {
  categorical: "◈",
  multi_categorical: "◈◈",
  numeric: "#",
  text: "T",
};

export function FeatureNode({ data }: NodeProps & { data: FeatureNodeData }) {
  const { feature } = data;
  const color = TYPE_COLOR[feature.type] ?? "#06b6d4";
  const icon = TYPE_ICON[feature.type] ?? "◈";

  const sourceLabel =
    feature.source.mode === "column"
      ? feature.source.column ?? "-"
      : `${feature.source.join_table ?? "?"} → ${
          feature.source.feature_value_column ?? "?"
        }`;

  return (
    <div
      title="Right-click entity to edit features"
      style={{
        background: `linear-gradient(135deg, ${color}18 0%, ${color}0a 100%)`,
        border: `1.5px solid ${color}55`,
        borderRadius: 8,
        padding: "8px 12px",
        minWidth: 150,
        maxWidth: 200,
        boxShadow: `0 2px 10px ${color}18`,
        fontFamily: "Inter, system-ui, sans-serif",
        cursor: "default",
      }}
    >
      <Handle
        type="target"
        position={Position.Top}
        style={{
          background: color,
          border: `2px solid #0d0b08`,
          width: 8,
          height: 8,
        }}
      />

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          marginBottom: 4,
        }}
      >
        <span style={{ fontSize: 11, color, fontWeight: 800 }}>{icon}</span>
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            color,
            fontFamily: "monospace",
          }}
        >
          {feature.name || "-"}
        </span>
        <span
          style={{
            marginLeft: "auto",
            fontSize: 8,
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
            padding: "1px 5px",
            borderRadius: 3,
            background: `${color}22`,
            color,
          }}
        >
          {feature.type.replace("_", " ")}
        </span>
      </div>

      <div
        style={{
          fontSize: 10,
          color: "#94a3b8",
          fontFamily: "monospace",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {feature.source.mode === "join" && (
          <span style={{ color: "#475569", marginRight: 4 }}>join</span>
        )}
        {sourceLabel}
      </div>
    </div>
  );
}
