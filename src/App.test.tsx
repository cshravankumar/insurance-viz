import React from 'react';
import { render, screen } from '@testing-library/react';
import App from './App';

test('renders the insurance value chain dashboard', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: /insurance value chain/i })).toBeInTheDocument();
  expect(screen.getByText(/scenario controls/i)).toBeInTheDocument();
  expect(screen.getByText(/claims volatility/i)).toBeInTheDocument();
});
