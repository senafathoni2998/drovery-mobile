module.exports = {
  preset: 'jest-expo',
  setupFiles: ['./jest.setup.js'],
  // Most screens import react-native-reanimated, whose native module does not exist
  // under Jest. The library ships this resolver for tests: it makes Jest load the
  // library's web (plain JavaScript) files instead of the native ones. Without it a
  // test cannot even import a screen. Pinned by __tests__/setup/reanimated.test.tsx.
  resolver: 'react-native-reanimated/jest/resolver',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
  },
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg)',
  ],
  testPathIgnorePatterns: ['/node_modules/', '/android/', '/ios/'],
  // Component tests render React Native views. React Native loads a component's
  // code the first time it is used, so with a cold Jest cache (every CI run) the
  // first test to render a TextInput or ScrollView also pays for transforming it.
  // That took 9-11 s here, past Jest's default limit of 5 s.
  testTimeout: 30000,
  collectCoverageFrom: [
    'services/**/*.{ts,tsx}',
    'contexts/**/*.{ts,tsx}',
    'features/**/*.{ts,tsx}',
    'config/**/*.{ts,tsx}',
    '!**/*.types.ts',
    '!**/index.ts',
  ],
};
