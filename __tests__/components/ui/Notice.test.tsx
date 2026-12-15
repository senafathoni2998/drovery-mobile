import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { Notice } from '@/components/ui/Notice';
import { Text } from '@/components/ui/Text';
import { palette } from '@/styles/common';

describe('Notice', () => {
  it('is a mint note with ink text by default', async () => {
    await render(<Notice testID="note">Clear to fly</Notice>);
    expect(screen.getByTestId('note')).toHaveStyle({
      backgroundColor: palette.mint,
      borderRadius: 12,
      paddingVertical: 10,
      paddingHorizontal: 12,
    });
    expect(screen.getByText('Clear to fly')).toHaveStyle({ color: palette.ink, fontSize: 14, lineHeight: 20 });
  });

  it('is red on a soft red ground and announced as an alert for errors', async () => {
    await render(
      <Notice tone="error" testID="note">
        Enter both a label and an address.
      </Notice>,
    );
    expect(screen.getByTestId('note')).toHaveStyle({ backgroundColor: palette.redSoft });
    expect(screen.getByTestId('note')).toHaveProp('accessibilityRole', 'alert');
    expect(screen.getByText('Enter both a label and an address.')).toHaveStyle({ color: palette.red });
  });

  it('is amber for warnings', async () => {
    await render(
      <Notice tone="warning" testID="note">
        Verify your email to keep sending packages.
      </Notice>,
    );
    expect(screen.getByTestId('note')).toHaveStyle({ backgroundColor: palette.amberSoft });
    expect(screen.getByText('Verify your email to keep sending packages.')).toHaveStyle({ color: palette.amberInk });
  });

  it('is plain grey for neutral remarks', async () => {
    await render(
      <Notice tone="neutral" testID="note">
        After several incorrect tries this delivery is locked.
      </Notice>,
    );
    expect(screen.getByTestId('note')).toHaveStyle({ backgroundColor: palette.ground });
    expect(screen.getByText('After several incorrect tries this delivery is locked.')).toHaveStyle({
      color: palette.inkMuted,
    });
  });

  it('accepts rich children and lays them out as they are', async () => {
    await render(
      <Notice testID="note">
        <Text>Clear to fly</Text>
        <Text>2.29 km direct flight</Text>
      </Notice>,
    );
    expect(screen.getByText('Clear to fly')).toBeOnTheScreen();
    expect(screen.getByText('2.29 km direct flight')).toBeOnTheScreen();
  });
});
