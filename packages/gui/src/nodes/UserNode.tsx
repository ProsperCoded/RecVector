import { Handle, Position, type NodeProps } from "@xyflow/react";

interface UserNodeData {
  table: string;
  idColumn: string;
  [key: string]: unknown;
}

export function UserNode({ data }: NodeProps & { data: UserNodeData }) {
  return (
    <div
      title="Right-click to edit"
      style={{
        background: "linear-gradient(135deg, #3b1f0a 0%, #2a1a0e 100%)",
        border: "1.5px solid #ea6c00",
        borderRadius: 12,
        padding: "14px 18px",
        minWidth: 180,
        boxShadow: "0 4px 20px rgba(234,108,0,0.2)",
        cursor: "context-menu",
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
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
            background: "rgba(234,108,0,0.2)",
            border: "1px solid rgba(234,108,0,0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 12,
          }}
        >
          👤
        </div>
        <span
          style={{
            fontSize: 10,
            fontWeight: 700,
            color: "#f59e0b",
            textTransform: "uppercase",
            letterSpacing: "0.08em",
          }}
        >
          User
        </span>
      </div>
      <div
        style={{
          fontWeight: 700,
          fontSize: 15,
          color: "#eff6ff",
          marginBottom: 4,
        }}
      >
        {data.table || <span style={{ color: "#64748b" }}>- not set -</span>}
      </div>
      <div
        style={{
          fontSize: 11,
          color: "#f59e0b",
          display: "flex",
          alignItems: "center",
          gap: 4,
        }}
      >
        <span style={{ opacity: 0.6 }}>id:</span> {data.idColumn}
      </div>
      <Handle
        type="source"
        position={Position.Right}
        style={{
          background: "#ea6c00",
          border: "2px solid #3b1f0a",
          width: 10,
          height: 10,
        }}
      />
    </div>
  );
}
