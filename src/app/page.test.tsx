import { render } from '@testing-library/react';
import { vi } from 'vitest';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: () => {}, prefetch: () => {}, replace: () => {} }),
}));

import HomePage from './page';

test('renders without crashing', () => {
  render(<HomePage />);
});
