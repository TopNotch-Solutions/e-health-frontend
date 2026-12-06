import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import LoginPage from './LoginPage';

beforeEach(() => {
  global.fetch = jest.fn().mockRejectedValue(new Error('offline'));
});

afterEach(() => {
  jest.resetAllMocks();
});

test('lets staff switch to fingerprint sign-in', async () => {
  render(
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>
  );

  expect(screen.getByRole('heading', { name: /^login$/i })).toBeInTheDocument();
  expect(screen.getByLabelText(/email/i)).toBeInTheDocument();

  await userEvent.click(screen.getByRole('tab', { name: /fingerprint/i }));

  expect(screen.getByText('Hikvision DS-K1F820-F')).toBeInTheDocument();
  expect(screen.queryByLabelText(/email/i)).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /scan fingerprint/i })).not.toBeInTheDocument();
  expect(await screen.findByText(/please make sure the device is in place/i)).toBeInTheDocument();
});
