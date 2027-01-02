export const useRouter = jest.fn(() => ({
  push: jest.fn(),
  back: jest.fn(),
  replace: jest.fn(),
  dismissAll: jest.fn(),
  dismissTo: jest.fn(),
}));

export const Stack = { Screen: () => null };

export const useLocalSearchParams = jest.fn(() => ({}));

export const useIsFocused = jest.fn(() => true);

export const useFocusEffect = jest.fn((cb: () => void) => {
  // no-op in tests
});
