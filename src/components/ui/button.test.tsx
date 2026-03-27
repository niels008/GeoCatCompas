import { render, screen } from '@testing-library/react';
import { Button } from './button';

test('Button renders children', () => {
  render(<Button>Click</Button>);
  expect(screen.getByText('Click')).toBeInTheDocument();
});
