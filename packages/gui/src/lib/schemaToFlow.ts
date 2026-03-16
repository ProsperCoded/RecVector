import type { Node, Edge } from "@xyflow/react";
import type { RecVectorSchema } from "../types.js";

export function schemaToFlow(schema: RecVectorSchema): {
  nodes: Node[];
  edges: Edge[];
} {
  const nodes: Node[] = [];
  const edges: Edge[] = [];

  // UserNode - left side
  nodes.push({
    id: "user",
    type: "userNode",
    position: { x: 0, y: 200 },
    data: {
      table: schema.connections.user.table,
      idColumn: schema.connections.user.id_column,
    },
  });

  // EntityNode - right side
  nodes.push({
    id: "entity",
    type: "entityNode",
    position: { x: 600, y: 200 },
    data: {
      table: schema.connections.entity.table,
      idColumn: schema.connections.entity.id_column,
      features: schema.features?.mappings ?? [],
    },
  });

  // InteractionEdge for each interaction
  for (const interaction of schema.connections.interactions) {
    edges.push({
      id: `interaction-${interaction.name}`,
      source: "user",
      target: "entity",
      type: "interactionEdge",
      label: interaction.name,
      data: { name: interaction.name, baseWeight: interaction.base_weight },
    });
  }

  // FeatureNode for each feature mapping - fanned out below entity
  const features = schema.features?.mappings ?? [];
  const totalFeatures = features.length;
  const FEATURE_W = 180;
  const FEATURE_GAP = 20;
  const totalWidth =
    totalFeatures * FEATURE_W + (totalFeatures - 1) * FEATURE_GAP;
  const startX = 600 - totalWidth / 2 + FEATURE_W / 2;

  features.forEach((feature, i) => {
    nodes.push({
      id: `feature-${i}`,
      type: "featureNode",
      position: { x: startX + i * (FEATURE_W + FEATURE_GAP), y: 440 },
      data: { feature },
    });

    edges.push({
      id: `feature-edge-${i}`,
      source: "entity",
      sourceHandle: "bottom",
      target: `feature-${i}`,
      targetHandle: null,
      type: "default",
      style: { stroke: "#06b6d4aa", strokeWidth: 1.5, strokeDasharray: "5 4" },
      animated: false,
    });
  });

  return { nodes, edges };
}
