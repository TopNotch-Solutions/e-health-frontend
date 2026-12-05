import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FingerprintCapture from './FingerprintCapture';

beforeEach(() => {
  global.fetch = jest.fn();
});

afterEach(() => {
  jest.resetAllMocks();
});

test('shows scanner-ready state and captures a template', async () => {
  global.fetch
    .mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { available: true, device: 'DS-K1F820-F' } }),
    })
    .mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: { template: 'YWJj', quality: 91, model: 'DS-K1F820-F' },
      }),
    });

  const onCaptured = jest.fn();
  render(<FingerprintCapture mode="capture" onCaptured={onCaptured} />);

  await screen.findByText(/scanner ready/i);

  await userEvent.click(screen.getByRole('button', { name: /scan fingerprint/i }));

  await waitFor(() => {
    expect(onCaptured).toHaveBeenCalledWith(expect.objectContaining({
      template: 'YWJj',
      quality: 91,
    }));
  });
  expect(screen.getByText(/fingerprint captured/i)).toBeInTheDocument();
});

test('autoStart hides the scan button and captures when a finger is detected', async () => {
  global.fetch.mockImplementation(async (url) => {
    if (String(url).includes('/status')) {
      return {
        ok: true,
        json: async () => ({ success: true, data: { available: true, device: 'DS-K1F820-F' } }),
      };
    }
    return {
      ok: true,
      json: async () => ({
        success: true,
        data: { template: 'YWJj', quality: 88, model: 'DS-K1F820-F' },
      }),
    };
  });

  const onCaptured = jest.fn().mockResolvedValue(undefined);
  const { unmount } = render(
    <FingerprintCapture mode="capture" autoStart onCaptured={onCaptured} />
  );

  expect(screen.queryByRole('button', { name: /scan fingerprint/i })).not.toBeInTheDocument();
  expect(
    await screen.findByText(/waiting for finger|listening for fingerprint/i)
  ).toBeInTheDocument();

  await waitFor(() => {
    expect(onCaptured).toHaveBeenCalledWith(expect.objectContaining({
      template: 'YWJj',
      quality: 88,
    }));
  });
  unmount();
});

test('explains how to start the agent when it is offline', async () => {
  global.fetch.mockRejectedValueOnce(new Error('Failed to fetch'));
  render(<FingerprintCapture mode="enroll" />);
  expect(
    await screen.findByText(/fingerprint agent is not running/i)
  ).toBeInTheDocument();
});
