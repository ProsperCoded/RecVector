import { create } from 'zustand';
import type { Node, Edge } from '@xyflow/react';
import type { RecVectorSchema, ValidationError, DbTable } from './types.js';

export type ModalState =
  | { type: 'editUser' }
  | { type: 'editEntity' }
  | { type: 'editInteraction'; interactionName: string }
  | { type: 'addInteraction' }
  | { type: 'editFeatures' }
  | { type: 'bootstrap' }
  | null;

interface StudioState {
  schema: RecVectorSchema | null;
  nodes: Node[];
  edges: Edge[];
  errors: ValidationError[];
  tables: DbTable[];
  modal: ModalState;
  settingsOpen: boolean;
  setSchema: (schema: RecVectorSchema) => void;
  setNodes: (nodes: Node[]) => void;
  setEdges: (edges: Edge[]) => void;
  setErrors: (errors: ValidationError[]) => void;
  setTables: (tables: DbTable[]) => void;
  setModal: (modal: ModalState) => void;
  setSettingsOpen: (open: boolean) => void;
}

export const useStudioStore = create<StudioState>((set) => ({
  schema: null,
  nodes: [],
  edges: [],
  errors: [],
  tables: [],
  modal: null,
  settingsOpen: false,
  setSchema: (schema) => set({ schema }),
  setNodes: (nodes) => set({ nodes }),
  setEdges: (edges) => set({ edges }),
  setErrors: (errors) => set({ errors }),
  setTables: (tables) => set({ tables }),
  setModal: (modal) => set({ modal }),
  setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
}));
