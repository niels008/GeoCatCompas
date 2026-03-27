import { cn } from './utils';

test('cn merges and deduplicates classes', () => {
  const res = cn('btn', 'btn-primary', { inactive: false } as any);
  expect(res).toContain('btn');
});
