import React from 'react';
import { StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { Chip, StatusChip } from '@/components/ui/Chip';
import { palette } from '@/styles/common';

const flat = (el: { props: Record<string, any> }) => StyleSheet.flatten(el.props.style) ?? {};

describe('Chip', () => {
  it.each([
    ['neutral', palette.neutral, palette.ink],
    ['active', palette.mint, palette.greenDark],
    ['success', palette.mint, palette.greenDark],
    ['warning', palette.amberSoft, palette.amberInk],
    ['danger', palette.redSoft, palette.red],
  ] as const)('tone %s uses its background and text colour', async (tone, bg, fg) => {
    await render(<Chip label="Status" tone={tone} testID="chip" />);
    expect(screen.getByTestId('chip')).toHaveStyle({ backgroundColor: bg });
    expect(screen.getByText('Status')).toHaveStyle({ color: fg, fontSize: 13 });
  });

  it('is at least 28 dp tall, grows with the font and keeps its label on one line', async () => {
    await render(<Chip label="Drone Assigned" testID="chip" />);
    const style = flat(screen.getByTestId('chip'));
    expect(style.minHeight).toBe(28);
    expect(style.height).toBeUndefined();
    expect(screen.getByText('Drone Assigned')).toHaveProp('numberOfLines', 1);
  });

  it('is neutral when no tone is given', async () => {
    await render(<Chip label="Scheduled" testID="chip" />);
    expect(screen.getByTestId('chip')).toHaveStyle({ backgroundColor: palette.neutral });
  });

  it('marks an active chip with a green dot', async () => {
    await render(<Chip label="In Transit" tone="active" testID="chip" />);
    expect(screen.getByTestId('chip-dot')).toHaveStyle({ width: 8, height: 8, backgroundColor: palette.greenGraphic });
  });

  it('has no dot in the other tones', async () => {
    await render(<Chip label="Canceled" tone="danger" testID="chip" />);
    expect(screen.queryByTestId('chip-dot')).toBeNull();
  });
});

describe('StatusChip', () => {
  it.each([
    ['PENDING', 'Pending', palette.neutral, palette.ink],
    ['SCHEDULED', 'Scheduled', palette.neutral, palette.ink],
    ['IN_TRANSIT', 'In Transit', palette.mint, palette.greenDark],
    ['AWAITING_HANDOFF', 'Awaiting Handoff', palette.mint, palette.greenDark],
    ['DELIVERED', 'Delivered', palette.mint, palette.greenDark],
    ['CANCELED', 'Canceled', palette.redSoft, palette.red],
    ['DELIVERY_FAILED', 'Delivery Failed', palette.redSoft, palette.red],
    ['RETURNING', 'Returning to Base', palette.amberSoft, palette.amberInk],
    ['RETURNED_TO_BASE', 'Returned to Base', palette.amberSoft, palette.amberInk],
  ] as const)('shows %s as "%s" in its tone', async (status, label, bg, fg) => {
    await render(<StatusChip status={status} testID="chip" />);
    expect(screen.getByTestId('chip')).toHaveStyle({ backgroundColor: bg });
    expect(screen.getByText(label)).toHaveStyle({ color: fg });
  });

  it('shows a dot only while the delivery is moving', async () => {
    await render(<StatusChip status="IN_TRANSIT" testID="chip" />);
    expect(screen.getByTestId('chip-dot')).toBeOnTheScreen();
    await render(<StatusChip status="DELIVERED" testID="done" />);
    expect(screen.queryByTestId('done-dot')).toBeNull();
  });

  it('survives a status it does not know', async () => {
    await render(<StatusChip status="SOMETHING_NEW" testID="chip" />);
    expect(screen.getByText('Unknown')).toBeOnTheScreen();
    expect(screen.getByTestId('chip')).toHaveStyle({ backgroundColor: palette.neutral });
  });
});
