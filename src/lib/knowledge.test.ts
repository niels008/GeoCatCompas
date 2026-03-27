import { vi, describe, it, expect } from 'vitest';

vi.mock('./qdrant', () => ({ searchSimilarTickets: vi.fn() }));
vi.mock('./odoo-direct', () => ({ getResolvedTicketMessages: vi.fn() }));
vi.mock('./backend', () => ({ backendFetch: vi.fn() }));

import { getKnowledgeContents } from './knowledge';
import { searchSimilarTickets } from './qdrant';
import { getResolvedTicketMessages } from './odoo-direct';
import { backendFetch } from './backend';

describe('getKnowledgeContents', () => {
  it('returns qdrant results when available', async () => {
    const mockBackend = backendFetch as unknown as vi.Mock;
    mockBackend.mockResolvedValue({
      ok: true,
      json: async () => ({ subject: 'sub', description: 'desc' }),
    });

    const mockSearch = searchSimilarTickets as unknown as vi.Mock;
    mockSearch.mockResolvedValue([
      { ticketId: '1', subject: 'S', description: 'D', customerName: 'Alice', score: 0.9 },
    ]);

    const res = await getKnowledgeContents({ currentTicketId: '1', limit: 5 });
    expect(res.stats.source).toBe('qdrant');
    expect(res.messages.length).toBeGreaterThan(0);
  });

  it('falls back to postgresql when qdrant empty or unavailable', async () => {
    const mockBackend = backendFetch as unknown as vi.Mock;
    mockBackend.mockResolvedValue({ ok: false });

    const mockOdoo = getResolvedTicketMessages as unknown as vi.Mock;
    mockOdoo.mockResolvedValue([
      { id: 10, subject: 's', body: 'b', author: 'Bob', date: new Date(), ticketId: '10' },
    ]);

    const res = await getKnowledgeContents({ limit: 5 });
    expect(res.stats.source).toBe('postgresql');
    expect(res.messages[0].id).toContain('odoo-msg-');
  });
});
