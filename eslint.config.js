// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'android/*', 'ios/*', '.expo/*'],
  },
  {
    // eslint-config-expo 56 moved to eslint-plugin-react-hooks 7, whose
    // recommended set adds React Compiler diagnostics. They flag pre-existing
    // code (35 errors + 1 warning at the time of the SDK 56 upgrade). Kept off
    // so the dependency upgrade does not change the lint baseline; re-enable
    // them when that code is addressed in its own change.
    rules: {
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/refs': 'off',
      'react-hooks/purity': 'off',
      'react-hooks/incompatible-library': 'off',
    },
  },
  {
    files: ['__tests__/**', '__mocks__/**'],
    languageOptions: {
      globals: Object.fromEntries(
        [
          'describe', 'it', 'expect', 'jest', 'beforeAll', 'beforeEach', 'afterEach', 'afterAll',
          'require', 'module', '__dirname',
        ].map((name) => [name, 'readonly']),
      ),
    },
    // Some modules have to be loaded again, or only once something is mocked.
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
  {
    // Reanimated's own Animated can leave a view invisible on Android when the phone has
    // animations turned off; components/ui/Animated.tsx explains why.
    files: ['app/**', 'components/**', 'features/**'],
    ignores: ['components/ui/Animated.tsx'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          name: 'react-native-reanimated',
          importNames: ['default'],
          message: 'Import { Animated } from "@/components/ui" instead.',
        },
      ],
    },
  },
]);
