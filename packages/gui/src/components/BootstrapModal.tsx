import { useState } from 'react';
import { Modal, Field, Divider } from './Modal.js';
import { useStudioStore } from '../store.js';
import { api, type BootstrapResult } from '../api.js';

type Step = 'config' | 'running' | 'done' | 'error';

export function BootstrapModal() {
  const { setModal } = useStudioStore();

  const [entitiesOnly, setEntitiesOnly] = useState(false);
  const [profilesOnly, setProfilesOnly] = useState(false);
  const [force, setForce] = useState(false);
  const [concurrency, setConcurrency] = useState(5);
  const [batchSize, setBatchSize] = useState(100);

  const [step, setStep] = useState<Step>('config');
  const [result, setResult] = useState<BootstrapResult | null>(null);

  function close() {
    if (step === 'running') return; // prevent close while running
    setModal(null);
  }

  async function handleRun() {
    setStep('running');
    setResult(null);
    try {
      const res = await api.bootstrap({ entitiesOnly, profilesOnly, force, concurrency, batchSize });
      setResult(res);
      setStep(res.ok ? 'done' : 'error');
    } catch (err) {
      setResult({ error: String(err) });
      setStep('error');
    }
  }

  return (
    <Modal title="Bootstrap Data" onClose={close}>
      {step === 'config' && (
        <ConfigStep
          entitiesOnly={entitiesOnly} setEntitiesOnly={setEntitiesOnly}
          profilesOnly={profilesOnly} setProfilesOnly={setProfilesOnly}
          force={force} setForce={setForce}
          concurrency={concurrency} setConcurrency={setConcurrency}
          batchSize={batchSize} setBatchSize={setBatchSize}
          onRun={handleRun}
        />
      )}
      {step === 'running' && <RunningStep />}
      {step === 'done' && <DoneStep result={result} onClose={close} />}
      {step === 'error' && <ErrorStep result={result} onBack={() => setStep('config')} onClose={close} />}
    </Modal>
  );
}

function ConfigStep({
  entitiesOnly, setEntitiesOnly,
  profilesOnly, setProfilesOnly,
  force, setForce,
  concurrency, setConcurrency,
  batchSize, setBatchSize,
  onRun,
}: {
  entitiesOnly: boolean; setEntitiesOnly: (v: boolean) => void;
  profilesOnly: boolean; setProfilesOnly: (v: boolean) => void;
  force: boolean; setForce: (v: boolean) => void;
  concurrency: number; setConcurrency: (v: number) => void;
  batchSize: number; setBatchSize: (v: number) => void;
  onRun: () => void;
}) {
  return (
    <>
      <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 18, lineHeight: 1.6 }}>
        Sync existing data into the vector DB and build user profiles from historical interactions.
        Run this once when first adopting RecVector.
      </p>

      <Field label="Scope">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <CheckRow
            id="scopeAll"
            checked={!entitiesOnly && !profilesOnly}
            onChange={() => { setEntitiesOnly(false); setProfilesOnly(false); }}
            label="Sync entities + build profiles"
          />
          <CheckRow
            id="entitiesOnly"
            checked={entitiesOnly}
            onChange={() => { setEntitiesOnly(true); setProfilesOnly(false); }}
            label="Entities only  (skip profile bootstrap)"
          />
          <CheckRow
            id="profilesOnly"
            checked={profilesOnly}
            onChange={() => { setProfilesOnly(true); setEntitiesOnly(false); }}
            label="Profiles only  (skip entity sync)"
          />
        </div>
      </Field>

      <Divider />

      <Field label="Options">
        <CheckRow
          id="force"
          checked={force}
          onChange={() => setForce(!force)}
          label="Force re-process already synced / profiled records"
        />
      </Field>

      <div style={{ display: 'flex', gap: 12, marginTop: 4 }}>
        <Field label="Concurrency">
          <NumberInput value={concurrency} onChange={setConcurrency} min={1} max={20} />
        </Field>
        <Field label="Batch size">
          <NumberInput value={batchSize} onChange={setBatchSize} min={1} max={1000} />
        </Field>
      </div>

      <Divider />

      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <GhostBtn onClick={() => useStudioStore.getState().setModal(null)}>Cancel</GhostBtn>
        <PrimaryBtn color="var(--amber)" onClick={onRun}>Run Bootstrap</PrimaryBtn>
      </div>
    </>
  );
}

function RunningStep() {
  return (
    <div style={{ textAlign: 'center', padding: '32px 0' }}>
      <Spinner />
      <div style={{ marginTop: 20, fontWeight: 600, fontSize: 15, color: 'var(--text)' }}>
        Bootstrap running…
      </div>
      <div style={{ marginTop: 8, fontSize: 13, color: 'var(--text-muted)' }}>
        This may take several minutes for large datasets.
      </div>
    </div>
  );
}

function DoneStep({ result, onClose }: { result: BootstrapResult | null; onClose: () => void }) {
  const p = result?.progress;
  return (
    <>
      <div style={{ textAlign: 'center', padding: '12px 0 20px' }}>
        <div style={{ fontSize: 40, marginBottom: 12 }}>✅</div>
        <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--green)' }}>Bootstrap complete</div>
      </div>

      {p && (
        <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
          {p.entities && (
            <StatCard label="Entities synced" value={`${p.entities.done} / ${p.entities.total}`} color="var(--green)" />
          )}
          {p.profiles && (
            <StatCard label="Profiles built" value={`${p.profiles.done} / ${p.profiles.total}`} color="var(--blue)" />
          )}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <PrimaryBtn color="var(--blue)" onClick={onClose}>Done</PrimaryBtn>
      </div>
    </>
  );
}

function ErrorStep({ result, onBack, onClose }: { result: BootstrapResult | null; onBack: () => void; onClose: () => void }) {
  return (
    <>
      <div style={{ textAlign: 'center', padding: '12px 0 20px' }}>
        <div style={{ fontSize: 40, marginBottom: 12 }}>❌</div>
        <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--red)' }}>Bootstrap failed</div>
      </div>

      {result?.error && (
        <pre style={{
          background: 'var(--input-bg)', border: '1px solid var(--input-border)',
          borderRadius: 8, padding: '12px 14px', fontSize: 12,
          color: 'var(--red)', overflowX: 'auto', marginBottom: 20,
          whiteSpace: 'pre-wrap', wordBreak: 'break-all',
        }}>
          {result.error}
        </pre>
      )}

      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <GhostBtn onClick={onBack}>← Back</GhostBtn>
        <PrimaryBtn color="var(--red)" onClick={onClose}>Close</PrimaryBtn>
      </div>
    </>
  );
}

// ── small helpers ─────────────────────────────────────────────────────────────

function CheckRow({ id, checked, onChange, label }: { id: string; checked: boolean; onChange: () => void; label: string }) {
  return (
    <label htmlFor={id} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, color: checked ? 'var(--text)' : 'var(--text-muted)' }}>
      <input id={id} type="checkbox" checked={checked} onChange={onChange}
        style={{ width: 15, height: 15, accentColor: 'var(--blue)', cursor: 'pointer' }} />
      {label}
    </label>
  );
}

function NumberInput({ value, onChange, min, max }: { value: number; onChange: (v: number) => void; min: number; max: number }) {
  return (
    <input
      type="number" value={value} min={min} max={max}
      onChange={(e) => onChange(Math.max(min, Math.min(max, Number(e.target.value))))}
      style={{
        width: '100%', padding: '8px 12px',
        background: 'var(--input-bg)', border: '1.5px solid var(--input-border)',
        borderRadius: 8, fontSize: 13, color: 'var(--text)', outline: 'none',
        transition: 'border-color 0.15s',
      }}
      onFocus={(e) => { e.currentTarget.style.borderColor = 'var(--input-focus)'; }}
      onBlur={(e) => { e.currentTarget.style.borderColor = 'var(--input-border)'; }}
    />
  );
}

function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{
      flex: 1, background: 'var(--surface2)', border: '1px solid var(--border)',
      borderRadius: 10, padding: '14px 16px',
    }}>
      <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>
        {label}
      </div>
      <div style={{ fontSize: 20, fontWeight: 700, color }}>{value}</div>
    </div>
  );
}

function Spinner() {
  return (
    <>
      <div style={{
        width: 44, height: 44, borderRadius: '50%',
        border: '3px solid var(--surface3)',
        borderTopColor: 'var(--blue)',
        margin: '0 auto',
        animation: 'spin 0.8s linear infinite',
      }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </>
  );
}

function PrimaryBtn({ children, onClick, color = 'var(--blue)' }: { children: React.ReactNode; onClick: () => void; color?: string }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '8px 18px', borderRadius: 8, border: 'none',
        background: color, color: '#fff',
        fontWeight: 700, fontSize: 13, cursor: 'pointer',
        transition: 'opacity 0.15s',
      }}
      onMouseEnter={(e) => { e.currentTarget.style.opacity = '0.85'; }}
      onMouseLeave={(e) => { e.currentTarget.style.opacity = '1'; }}
    >{children}</button>
  );
}

function GhostBtn({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '8px 18px', borderRadius: 8,
        border: '1px solid var(--border)',
        background: 'transparent',
        color: 'var(--text-muted)',
        fontWeight: 600, fontSize: 13, cursor: 'pointer',
        transition: 'background 0.15s, color 0.15s',
      }}
      onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--surface2)'; e.currentTarget.style.color = 'var(--text)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-muted)'; }}
    >{children}</button>
  );
}
