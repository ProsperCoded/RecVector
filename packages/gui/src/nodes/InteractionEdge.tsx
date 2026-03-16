import { BaseEdge, EdgeLabelRenderer, getBezierPath } from '@xyflow/react';
import type { Position } from '@xyflow/react';

interface InteractionEdgeData {
  name: string;
  baseWeight: number;
}

interface InteractionEdgeProps {
  id: string;
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
  sourcePosition: Position;
  targetPosition: Position;
  data?: InteractionEdgeData;
  selected?: boolean;
}

export function InteractionEdge({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data, selected }: InteractionEdgeProps) {
  const [edgePath, labelX, labelY] = getBezierPath({ sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition });
  const weight = data?.baseWeight ?? 0;
  const color = weight >= 0.7 ? '#22c55e' : weight >= 0.4 ? '#f59e0b' : '#ef4444';

  return (
    <>
      <BaseEdge id={id} path={edgePath} style={{
        stroke: color,
        strokeWidth: selected ? 3 : 2,
        strokeDasharray: weight < 0.4 ? '5 3' : undefined,
        filter: selected ? `drop-shadow(0 0 4px ${color})` : undefined,
      }} />
      <EdgeLabelRenderer>
        <div
          className="nodrag nopan"
          title="Right-click to edit"
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
            background: '#0d0b08',
            border: `1.5px solid ${color}`,
            borderRadius: 7,
            padding: '4px 10px',
            display: 'flex', alignItems: 'center', gap: 6,
            boxShadow: `0 2px 12px rgba(0,0,0,0.4)`,
            cursor: 'context-menu',
            fontFamily: 'Inter, system-ui, sans-serif',
          }}
        >
          <span style={{ fontSize: 12, fontWeight: 700, color: color }}>
            {data?.name ?? 'interaction'}
          </span>
          <span style={{
            fontSize: 10, fontWeight: 600, padding: '1px 5px', borderRadius: 4,
            background: `${color}22`, color: color,
          }}>
            {weight.toFixed(2)}
          </span>
        </div>
      </EdgeLabelRenderer>
    </>
  );
}
