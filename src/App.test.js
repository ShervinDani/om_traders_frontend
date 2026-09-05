import { render, screen } from '@testing-library/react';
import App from './App';

test('renders OM Traders landing page', () => {
  render(<App />);
  const linkElement = screen.getByText(/Powering work/i);
  expect(linkElement).toBeInTheDocument();
});
