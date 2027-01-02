import React from 'react';
import { Linking, Share } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ShareWithReceiver } from '@/features/delivery/components/ShareWithReceiver';

const URL = 'https://drovery.example.com/api/v1/t/abc';
const openURL = jest.spyOn(Linking, 'openURL');
const share = jest.spyOn(Share, 'share');
const open = (props: Partial<React.ComponentProps<typeof ShareWithReceiver>> = {}) =>
  render(<ShareWithReceiver receiver="Siti" receiverPhone={null} shareUrl={URL} code="482913" {...props} />);
const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));
const chat = () => {
  const [address, text] = String(openURL.mock.calls[0][0]).split('?text=');
  return { address, text: decodeURIComponent(text) };
};

beforeEach(() => {
  openURL.mockReset().mockResolvedValue(true);
  share.mockReset().mockResolvedValue({ action: 'sharedAction' });
});
afterAll(() => {
  openURL.mockRestore();
  share.mockRestore();
});

describe('ShareWithReceiver', () => {
  it('writes to the receiver what they need, with the link and the code', async () => {
    await open();
    await press('Share with Siti');
    const { message } = share.mock.calls[0][0] as { message: string };
    expect(message).toContain('Siti');
    expect(message).toContain(URL);
    expect(message).toMatch(/code.*482913.*Type it on that page/);
  });

  it('does not speak of a page when there is none', async () => {
    await open({ shareUrl: null });
    await press('Share with Siti');
    const { message } = share.mock.calls[0][0] as { message: string };
    expect(message).toContain('482913');
    expect(message).not.toMatch(/page|null/);
  });

  it.each([
    ['0812 3456 7890', '6281234567890'],
    ['081234567890', '6281234567890'],
    ['+6281234567890', '6281234567890'],
    ['+4915112345678', '4915112345678'],
    ['0049 1511 2345678', '4915112345678'],
    ['6281234567890', '6281234567890'],
    ['812 3456 7890', '6281234567890'],
  ])('opens the chat with %s', async (receiverPhone, number) => {
    await open({ receiverPhone });
    await press('Send to Siti on WhatsApp');
    expect(chat().address).toBe(`https://wa.me/${number}`);
    expect(chat().text).toContain(URL);
    expect(share).not.toHaveBeenCalled();
  });

  it('has another way for who does not use WhatsApp', async () => {
    await open({ receiverPhone: '081234567890' });
    await press('Share another way');
    expect(share).toHaveBeenCalledTimes(1);
  });

  it.each(['(021) 555 1234', '5551234567'])('does not guess whose WhatsApp %s is', async (receiverPhone) => {
    await open({ receiverPhone });
    expect(screen.queryByRole('button', { name: /WhatsApp/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Share with Siti' })).toBeOnTheScreen();
  });

  it('shares in another way when the chat cannot be opened', async () => {
    openURL.mockRejectedValue(new Error('no browser'));
    await open({ receiverPhone: '081234567890' });
    await press('Send to Siti on WhatsApp');
    expect(share).toHaveBeenCalledTimes(1);
  });

  it('says nothing about a code that this phone does not know', async () => {
    await open({ code: null });
    await press('Share with Siti');
    expect((share.mock.calls[0][0] as { message: string }).message).not.toMatch(/code/i);
  });

  it('shares only the code when the server has no link', async () => {
    await open({ shareUrl: null });
    await press('Share with Siti');
    expect((share.mock.calls[0][0] as { message: string }).message).not.toMatch(/http|follow/i);
  });

  it('is not there when there is nothing to share', async () => {
    await open({ shareUrl: null, code: null });
    expect(screen.queryByRole('button')).toBeNull();
  });
});
