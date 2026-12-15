import React from 'react';
import { StyleSheet, View, type TextInput as RNTextInput } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { PasswordField, TextField } from '@/components/ui/TextField';
import { palette } from '@/styles/common';

const flat = (el: { props: Record<string, any> } | null) => StyleSheet.flatten(el?.props.style) ?? {};

describe('TextField', () => {
  it('shows its label and names the input after it', async () => {
    await render(<TextField label="Email" placeholder="you@example.com" />);
    expect(screen.getByText('Email')).toHaveStyle({ fontSize: 14, lineHeight: 20, color: palette.ink });
    expect(screen.getByLabelText('Email')).toHaveProp('placeholder', 'you@example.com');
  });

  it('is a 52 dp box with a 1.5 dp outline and 14 dp corners, free to grow', async () => {
    await render(<TextField label="Email" />);
    const box = flat(screen.getByLabelText('Email').parent);
    expect(box).toMatchObject({
      minHeight: 52,
      borderWidth: 1.5,
      borderColor: palette.outline,
      borderRadius: 14,
      backgroundColor: palette.white,
    });
    expect(box.height).toBeUndefined();
    expect(screen.getByLabelText('Email')).toHaveStyle({ fontSize: 16, color: palette.ink });
  });

  it('reports typing', async () => {
    const onChangeText = jest.fn();
    await render(<TextField label="Email" onChangeText={onChangeText} />);
    await fireEvent.changeText(screen.getByLabelText('Email'), 'mika@example.com');
    expect(onChangeText).toHaveBeenCalledWith('mika@example.com');
  });

  it('shows a hint under the field', async () => {
    await render(<TextField label="Password" hint="At least 8 characters" />);
    expect(screen.getByText('At least 8 characters')).toHaveStyle({ fontSize: 13, color: palette.inkMuted });
  });

  it('shows the error instead of the hint and outlines the box in red', async () => {
    await render(<TextField label="Email" hint="We never share it" error="Enter a valid email" />);
    expect(screen.getByText('Enter a valid email')).toHaveStyle({ color: palette.red });
    expect(screen.queryByText('We never share it')).toBeNull();
    expect(flat(screen.getByLabelText('Email').parent).borderColor).toBe(palette.red);
  });

  it('treats an empty error as no error', async () => {
    await render(<TextField label="Email" hint="We never share it" error="" />);
    expect(screen.getByText('We never share it')).toBeOnTheScreen();
    expect(flat(screen.getByLabelText('Email').parent).borderColor).toBe(palette.outline);
  });

  it('turns the outline green while focused and still tells the caller', async () => {
    const onFocus = jest.fn();
    const onBlur = jest.fn();
    await render(<TextField label="Email" onFocus={onFocus} onBlur={onBlur} />);
    await fireEvent(screen.getByLabelText('Email'), 'focus');
    expect(flat(screen.getByLabelText('Email').parent).borderColor).toBe(palette.green);
    expect(onFocus).toHaveBeenCalledTimes(1);
    await fireEvent(screen.getByLabelText('Email'), 'blur');
    expect(flat(screen.getByLabelText('Email').parent).borderColor).toBe(palette.outline);
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('greys the box when it is not editable', async () => {
    await render(<TextField label="Email" value="mika@example.com" editable={false} />);
    expect(flat(screen.getByLabelText('Email').parent).backgroundColor).toBe(palette.ground);
  });

  it('renders the left and right slots inside the box', async () => {
    await render(<TextField label="Search" left={<View testID="left" />} right={<View testID="right" />} />);
    expect(screen.getByTestId('left')).toBeOnTheScreen();
    expect(screen.getByTestId('right')).toBeOnTheScreen();
  });

  it('works without a visible label when the caller names it', async () => {
    await render(<TextField accessibilityLabel="Search deliveries" placeholder="Search by title or ID" />);
    expect(screen.getByLabelText('Search deliveries')).toBeOnTheScreen();
  });

  it('forwards its ref to the input', async () => {
    const ref = React.createRef<RNTextInput>();
    await render(<TextField label="Email" ref={ref} />);
    expect(typeof ref.current?.focus).toBe('function');
  });

  it('grows from the top when multiline', async () => {
    await render(<TextField label="Message" multiline />);
    expect(screen.getByLabelText('Message')).toHaveStyle({ textAlignVertical: 'top' });
    expect(flat(screen.getByLabelText('Message').parent).alignItems).toBe('flex-start');
  });
});

describe('PasswordField', () => {
  it('hides the text until the eye is pressed, and says what the eye will do', async () => {
    await render(<PasswordField label="Password" />);
    expect(screen.getByLabelText('Password')).toHaveProp('secureTextEntry', true);
    await fireEvent.press(screen.getByRole('button', { name: 'Show password' }));
    expect(screen.getByLabelText('Password')).toHaveProp('secureTextEntry', false);
    await fireEvent.press(screen.getByRole('button', { name: 'Hide password' }));
    expect(screen.getByLabelText('Password')).toHaveProp('secureTextEntry', true);
  });

  it('has a 44 dp eye button', async () => {
    await render(<PasswordField label="Password" />);
    expect(screen.getByRole('button', { name: 'Show password' })).toHaveStyle({ width: 44, height: 44 });
  });

  it('can be driven by the caller', async () => {
    const onToggleVisible = jest.fn();
    await render(<PasswordField label="Password" visible onToggleVisible={onToggleVisible} />);
    expect(screen.getByLabelText('Password')).toHaveProp('secureTextEntry', false);
    await fireEvent.press(screen.getByRole('button', { name: 'Hide password' }));
    expect(onToggleVisible).toHaveBeenCalledTimes(1);
    // Still visible: the caller owns the state and has not changed it.
    expect(screen.getByLabelText('Password')).toHaveProp('secureTextEntry', false);
  });

  it('names its eye after the field, so two password fields on one screen can be told apart', async () => {
    await render(
      <>
        <PasswordField label="Password" />
        <PasswordField label="Confirm password" />
      </>,
    );
    expect(screen.getByRole('button', { name: 'Show password' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Show confirm password' }));
    expect(screen.getByLabelText('Confirm password')).toHaveProp('secureTextEntry', false);
    expect(screen.getByRole('button', { name: 'Hide confirm password' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Password')).toHaveProp('secureTextEntry', true);
  });

  it('names the eye after the accessibility label when there is no visible label', async () => {
    await render(<PasswordField accessibilityLabel="Current password" />);
    expect(screen.getByRole('button', { name: 'Show current password' })).toBeOnTheScreen();
  });

  it('never capitalises or autocorrects a password', async () => {
    await render(<PasswordField label="Password" />);
    const input = screen.getByLabelText('Password');
    expect(input).toHaveProp('autoCapitalize', 'none');
    expect(input).toHaveProp('autoCorrect', false);
  });

  it('passes errors through like a text field', async () => {
    await render(<PasswordField label="Password" error="Min. 6 characters" />);
    expect(screen.getByText('Min. 6 characters')).toHaveStyle({ color: palette.red });
  });
});
