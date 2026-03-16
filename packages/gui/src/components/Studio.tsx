import { useCallback, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  type NodeChange,
  type EdgeChange,
  type NodeTypes,
  type EdgeTypes,
  type Node,
  type Edge,
  applyNodeChanges,
  applyEdgeChanges,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { useStudioStore } from "../store.js";
import { UserNode } from "../nodes/UserNode.js";
import { EntityNode } from "../nodes/EntityNode.js";
import { FeatureNode } from "../nodes/FeatureNode.js";
import { InteractionEdge } from "../nodes/InteractionEdge.js";
import { ContextMenu, type MenuItem } from "./ContextMenu.js";
import { schemaToFlow } from "../lib/schemaToFlow.js";

const nodeTypes: NodeTypes = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  userNode: UserNode as any,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  entityNode: EntityNode as any,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  featureNode: FeatureNode as any,
};

const edgeTypes: EdgeTypes = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  interactionEdge: InteractionEdge as any,
};

interface CtxMenu {
  x: number;
  y: number;
  items: MenuItem[];
}

function StepBtn({
  children,
  color,
  done,
  onClick,
}: {
  children: React.ReactNode;
  color: string;
  done: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: "7px 14px",
        borderRadius: 8,
        fontSize: 12,
        fontWeight: 600,
        cursor: "pointer",
        border: done ? "none" : `1.5px dashed ${color}`,
        background: done ? color : "transparent",
        color: done ? "#fff" : color,
        transition: "background 0.15s, color 0.15s",
      }}
      onMouseEnter={(e) => {
        if (!done) {
          e.currentTarget.style.background = color;
          e.currentTarget.style.color = "#fff";
          e.currentTarget.style.borderStyle = "solid";
        }
      }}
      onMouseLeave={(e) => {
        if (!done) {
          e.currentTarget.style.background = "transparent";
          e.currentTarget.style.color = color;
          e.currentTarget.style.borderStyle = "dashed";
        }
      }}
    >
      {children}
    </button>
  );
}

export function Studio() {
  const { schema, nodes, edges, setNodes, setEdges, setModal } =
    useStudioStore();
  const hasUser = !!schema?.connections?.user;
  const hasEntity = !!schema?.connections?.entity;
  const isEmpty = !hasUser && !hasEntity;
  const [ctxMenu, setCtxMenu] = useState<CtxMenu | null>(null);

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => setNodes(applyNodeChanges(changes, nodes)),
    [nodes, setNodes]
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => setEdges(applyEdgeChanges(changes, edges)),
    [edges, setEdges]
  );

  const onNodeContextMenu = useCallback(
    (e: React.MouseEvent, node: Node) => {
      e.preventDefault();
      e.stopPropagation();
      const items: MenuItem[] =
        node.type === "userNode"
          ? [
              {
                label: "✏️  Edit User table",
                onClick: () => setModal({ type: "editUser" }),
              },
            ]
          : node.type === "entityNode"
          ? [
              {
                label: "✏️  Edit Entity table",
                onClick: () => setModal({ type: "editEntity" }),
              },
              {
                label: "◈  Edit Features",
                onClick: () => setModal({ type: "editFeatures" }),
              },
            ]
          : [];
      if (items.length) setCtxMenu({ x: e.clientX, y: e.clientY, items });
    },
    [setModal]
  );

  const onEdgeContextMenu = useCallback(
    (e: React.MouseEvent, edge: Edge) => {
      e.preventDefault();
      e.stopPropagation();
      const interactionName =
        (edge.data as { name?: string } | undefined)?.name ?? edge.id;
      setCtxMenu({
        x: e.clientX,
        y: e.clientY,
        items: [
          {
            label: "✏️  Edit interaction",
            onClick: () =>
              setModal({ type: "editInteraction", interactionName }),
          },
          {
            label: "🗑  Delete interaction",
            danger: true,
            onClick: () => {
              const {
                schema,
                setSchema,
                setNodes: sn,
                setEdges: se,
              } = useStudioStore.getState();
              if (!schema) return;
              const interactions = schema.connections.interactions.filter(
                (i) => i.name !== interactionName
              );
              const updated = {
                ...schema,
                connections: { ...schema.connections, interactions },
              };
              setSchema(updated);
              const { nodes: n, edges: ed } = schemaToFlow(updated);
              sn(n);
              se(ed);
            },
          },
        ],
      });
    },
    [setModal]
  );

  const onPaneContextMenu = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      setCtxMenu({
        x: e.clientX,
        y: e.clientY,
        items: [
          {
            label: "＋ Add interaction",
            onClick: () => setModal({ type: "addInteraction" }),
          },
          {
            label: "✏️  Edit User table",
            onClick: () => setModal({ type: "editUser" }),
          },
          {
            label: "✏️  Edit Entity table",
            onClick: () => setModal({ type: "editEntity" }),
          },
        ],
      });
    },
    [setModal]
  );

  return (
    <div style={{ flex: 1, height: "100%", position: "relative" }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodeContextMenu={onNodeContextMenu}
        onEdgeContextMenu={onEdgeContextMenu}
        onPaneContextMenu={onPaneContextMenu}
        fitView
      >
        <Background />
        <Controls />
      </ReactFlow>

      {/* Empty-state overlay - shown when neither user nor entity is configured */}
      {isEmpty && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 24,
              padding: "40px 48px",
              borderRadius: 16,
              background: "rgba(15,17,24,0.82)",
              backdropFilter: "blur(6px)",
              border: "1px solid var(--border)",
            }}
          >
            <div style={{ fontSize: 32, opacity: 0.4 }}>◈</div>
            <div style={{ textAlign: "center" }}>
              <div
                style={{
                  fontSize: 15,
                  fontWeight: 600,
                  color: "var(--text)",
                  marginBottom: 6,
                }}
              >
                Map your database tables to get started
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: "var(--text-muted)",
                  lineHeight: 1.6,
                }}
              >
                Use the toolbar buttons to select your User and Entity tables,
                <br />
                then add Interactions to connect them.
              </div>
            </div>
            <div style={{ display: "flex", gap: 10, pointerEvents: "auto" }}>
              <StepBtn
                color="var(--blue)"
                done={hasUser}
                onClick={() => setModal({ type: "editUser" })}
              >
                {hasUser ? "✓ User set" : "1 · Select User table"}
              </StepBtn>
              <StepBtn
                color="var(--green)"
                done={hasEntity}
                onClick={() => setModal({ type: "editEntity" })}
              >
                {hasEntity ? "✓ Entity set" : "2 · Select Entity table"}
              </StepBtn>
              <StepBtn
                color="var(--purple)"
                done={false}
                onClick={() => setModal({ type: "addInteraction" })}
              >
                3 · Add Interaction
              </StepBtn>
            </div>
          </div>
        </div>
      )}

      {ctxMenu && (
        <ContextMenu
          x={ctxMenu.x}
          y={ctxMenu.y}
          items={ctxMenu.items}
          onClose={() => setCtxMenu(null)}
        />
      )}
    </div>
  );
}
