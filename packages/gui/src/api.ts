import type { RecVectorSchema, IntrospectResult, ValidationError } from './types.js';

export interface ValidateResponse {
  valid: boolean;
  errors?: ValidationError[];
}

export const api = {
  getSchema: (): Promise<RecVectorSchema | null> =>
    fetch('/schema').then((r) => r.json() as Promise<RecVectorSchema | null>),

  saveSchema: (schema: RecVectorSchema): Promise<Response> =>
    fetch('/schema', {
      method: 'POST',
      body: JSON.stringify(schema),
      headers: { 'Content-Type': 'application/json' },
    }),

  validate: (schema: unknown): Promise<ValidateResponse> =>
    fetch('/validate', {
      method: 'POST',
      body: JSON.stringify(schema),
      headers: { 'Content-Type': 'application/json' },
    }).then((r) => r.json() as Promise<ValidateResponse>),

  introspect: (): Promise<IntrospectResult> =>
    fetch('/introspect', { method: 'POST' }).then((r) => r.json() as Promise<IntrospectResult>),

  bootstrap: (params: BootstrapParams): Promise<BootstrapResult> =>
    fetch('/bootstrap', {
      method: 'POST',
      body: JSON.stringify(params),
      headers: { 'Content-Type': 'application/json' },
    }).then((r) => r.json() as Promise<BootstrapResult>),
};

export interface BootstrapParams {
  entitiesOnly?: boolean;
  profilesOnly?: boolean;
  force?: boolean;
  concurrency?: number;
  batchSize?: number;
}

export interface BootstrapResult {
  ok?: boolean;
  error?: string;
  progress?: {
    entities?: { done: number; total: number };
    profiles?: { done: number; total: number };
  };
}
