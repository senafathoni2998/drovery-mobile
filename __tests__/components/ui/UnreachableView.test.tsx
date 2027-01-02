import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { announce } from '@/components/ui/announce';
import { UnreachableView } from '@/components/ui/UnreachableView';

jest.mock('@/components/ui/announce', () => ({ announce: jest.fn() }));

// React applies state at the end of each step, so a try and the wait after it need two.
const pass = (ms: number) => act(async () => { await jest.advanceTimersByTimeAsync(ms); });
const tryAgain = () => screen.getByRole('button', { name: 'Try again' });
const logOut = () => screen.getByRole('button', { name: 'Log out' });

beforeEach(() => {
  jest.useFakeTimers();
  (announce as jest.Mock).mockClear();
});
afterEach(() => jest.useRealTimers());

describe('UnreachableView', () => {
  it('says that the session is still there, also to screen readers', async () => {
    await render(<UnreachableView onRetry={jest.fn().mockResolvedValue(undefined)} onLogout={jest.fn()} />);
    expect(screen.getByText("Couldn't reach Drovery")).toBeOnTheScreen();
    expect(screen.getByText(/You're still signed in/)).toBeOnTheScreen();
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith(expect.stringMatching(/Couldn't reach Drovery.*still signed in/));
  });

  it('tries again when asked, one try at a time', async () => {
    let finish = () => {};
    const onRetry = jest.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
    await render(<UnreachableView onRetry={onRetry} onLogout={jest.fn()} />);

    await fireEvent.press(tryAgain());
    expect(tryAgain()).toBeBusy();
    // Signing out while the session may be on its way back would leave it half open.
    expect(logOut()).toBeDisabled();
    await fireEvent.press(tryAgain());
    await pass(30_000);
    expect(onRetry).toHaveBeenCalledTimes(1);

    finish();
    await pass(0);
    expect(tryAgain()).not.toBeBusy();
    expect(logOut()).toBeEnabled();
  });

  it('shows that it tried, even when the try fails at once', async () => {
    await render(<UnreachableView onRetry={jest.fn().mockResolvedValue(undefined)} onLogout={jest.fn()} />);
    await fireEvent.press(tryAgain());
    await pass(300);
    expect(tryAgain()).toBeBusy();
    await pass(300);
    expect(tryAgain()).not.toBeBusy();
  });

  it('keeps trying by itself every ten seconds, until it is gone', async () => {
    const onRetry = jest.fn().mockResolvedValue(undefined);
    const view = await render(<UnreachableView onRetry={onRetry} onLogout={jest.fn()} />);

    await pass(9_900);
    expect(onRetry).not.toHaveBeenCalled();
    await pass(100);
    expect(onRetry).toHaveBeenCalledTimes(1);
    await pass(600);
    await pass(10_000);
    expect(onRetry).toHaveBeenCalledTimes(2);

    await view.unmount();
    await pass(60_000);
    expect(onRetry).toHaveBeenCalledTimes(2);
  });

  it('reads the failure out again after a try that was asked for, not after its own', async () => {
    await render(<UnreachableView onRetry={jest.fn().mockResolvedValue(undefined)} onLogout={jest.fn()} />);
    await fireEvent.press(tryAgain());
    await pass(600);
    expect(announce).toHaveBeenCalledTimes(2);

    await pass(10_000);
    expect(tryAgain()).toBeBusy();
    await pass(600);
    expect(tryAgain()).not.toBeBusy();
    expect(announce).toHaveBeenCalledTimes(2);
  });

  it('logs out when asked, and stops trying while that is going on', async () => {
    const onRetry = jest.fn().mockResolvedValue(undefined);
    // The server is told first, and it may not answer for a while.
    let finish = () => {};
    const onLogout = jest.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
    await render(<UnreachableView onRetry={onRetry} onLogout={onLogout} />);

    await fireEvent.press(logOut());
    expect(logOut()).toBeBusy();
    expect(tryAgain()).toBeDisabled();
    await pass(30_000);
    expect(onLogout).toHaveBeenCalledTimes(1);
    expect(onRetry).not.toHaveBeenCalled();

    finish();
    await pass(0);
    expect(logOut()).not.toBeBusy();
  });
});
