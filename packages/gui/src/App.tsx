import { useEffect } from 'react';
import { api } from './api.js';
import { useStudioStore } from './store.js';
import { schemaToFlow } from './lib/schemaToFlow.js';
import { Toolbar } from './components/Toolbar.js';
import { Sidebar } from './components/Sidebar.js';
import { Studio } from './components/Studio.js';
import { ValidationErrors } from './components/ValidationErrors.js';
import { EditUserModal, EditEntityModal, EditInteractionModal, AddInteractionModal, EditFeaturesModal } from './components/EditModals.js';
import { SettingsPanel } from './components/SettingsPanel.js';
import { BootstrapModal } from './components/BootstrapModal.js';

export function App() {
  const { setSchema, setNodes, setEdges, errors, modal, setTables } = useStudioStore();

  useEffect(() => {
    // Auto-introspect and load schema on page load
    Promise.all([
      api.introspect().then((r) => setTables(r.tables ?? [])).catch(() => {}),
      api.getSchema().then((schema) => {
        if (!schema) return;
        setSchema(schema);
        const { nodes, edges } = schemaToFlow(schema);
        setNodes(nodes);
        setEdges(edges);
      }),
    ]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Toolbar />
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <Sidebar />
        <Studio />
      </div>
      <ValidationErrors errors={errors} />

      {modal?.type === 'editUser' && <EditUserModal />}
      {modal?.type === 'editEntity' && <EditEntityModal />}
      {modal?.type === 'editInteraction' && <EditInteractionModal interactionName={modal.interactionName} />}
      {modal?.type === 'addInteraction' && <AddInteractionModal />}
      {modal?.type === 'editFeatures' && <EditFeaturesModal />}
      {modal?.type === 'bootstrap' && <BootstrapModal />}
      <SettingsPanel />
    </div>
  );
}
