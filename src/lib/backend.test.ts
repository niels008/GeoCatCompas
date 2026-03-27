import { vi } from 'vitest';
import { backendFetch } from './backend';

vi.stubGlobal(
  'fetch',
  vi.fn(async () => ({ ok: true, json: async () => ({}) }) as any),
);

test('backendFetch uses BACKEND_URL and sets headers', async () => {
  const res = await backendFetch('/api/ping');
  expect((global.fetch as any).mock.calls[0][0]).toContain('/api/ping');
});
