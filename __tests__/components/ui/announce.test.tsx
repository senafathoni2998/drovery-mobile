import { AccessibilityInfo } from 'react-native';
import { announce } from '@/components/ui/announce';

// react-native-web has no announceForAccessibilityWithOptions, so the tests swap the
// two functions on the module for what each platform offers.
const info = AccessibilityInfo as any;
const original = {
  withOptions: info.announceForAccessibilityWithOptions,
  plain: info.announceForAccessibility,
};
function offer(withOptions: unknown, plain: unknown) {
  info.announceForAccessibilityWithOptions = withOptions;
  info.announceForAccessibility = plain;
}

afterEach(() => offer(original.withOptions, original.plain));

describe('announce', () => {
  it('queues the message with the options call when it exists', () => {
    const withOptions = jest.fn();
    const plain = jest.fn();
    offer(withOptions, plain);
    announce('Saved');
    expect(withOptions).toHaveBeenCalledWith('Saved', { queue: true });
    expect(plain).not.toHaveBeenCalled();
  });

  it('falls back to the plain call when the options call is missing, as on the web', () => {
    const plain = jest.fn();
    offer(undefined, plain);
    expect(() => announce('Saved')).not.toThrow();
    expect(plain).toHaveBeenCalledWith('Saved');
  });

  it('does nothing, and does not throw, when neither exists', () => {
    offer(undefined, undefined);
    expect(() => announce('Saved')).not.toThrow();
  });
});
