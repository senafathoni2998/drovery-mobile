import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Sheet, Text } from '@/components/ui';

const onClose = jest.fn();
const Form = ({ visible = true }: { visible?: boolean }) => (
  <Sheet visible={visible} onClose={onClose} title="Add address" testID="sheet">
    <Text>The form</Text>
  </Sheet>
);

beforeEach(() => onClose.mockClear());

describe('Sheet', () => {
  it('has a title and its content, and nothing while it is closed', async () => {
    const { rerender } = await render(<Form />);
    expect(screen.getByRole('header', { name: 'Add address' })).toBeOnTheScreen();
    expect(screen.getByText('The form')).toBeOnTheScreen();
    await rerender(<Form visible={false} />);
    expect(screen.queryByText('The form')).toBeNull();
  });

  it('closes with the back button of the phone, and with a tap beside it', async () => {
    await render(<Form />);
    await fireEvent(screen.getByTestId('sheet'), 'requestClose');
    expect(onClose).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
