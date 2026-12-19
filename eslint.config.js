// ESLint flat config, after the studio's shared config (zepira-apps packages/config/eslint.config.base.js).
// Boundaries (studio LEARNINGS L-F3): src/domain is pure TypeScript; only src/data/firestore/ imports Firebase.
// Checks ESLint can't express live in scripts/rules.mjs (npm run rules).
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

/** Firebase JS SDK. An anchored regex, not a gitignore-style group (studio LEARNINGS L-B20). */
const firebasePatterns = [
  {
    regex: '^(firebase|@firebase|firebase-admin|@react-native-google-signin)(/.*)?$',
    message: 'Use the repository from src/data/backend; only src/data/firestore/ imports Firebase (LEARNINGS L-F3).',
  },
];

/** Where Firebase may be imported: the adapter, the emulator tests and the scripts. */
const firebaseFolders = ['src/data/firestore/**', 'firebase/**', 'scripts/**'];

module.exports = defineConfig([
  expoConfig,
  { ignores: ['dist/*', 'coverage/*', '.expo/*', 'public/*', 'expo-env.d.ts', 'node_modules/*'] },
  // An HTML rule: in React Native <Text> an apostrophe or quote renders as written.
  { rules: { 'react/no-unescaped-entities': 'off' } },
  {
    files: ['**/*.{ts,tsx,js,mjs}'],
    ignores: firebaseFolders,
    rules: { 'no-restricted-imports': ['error', { patterns: firebasePatterns }] },
  },
  {
    // zod schemas share a name with their inferred type (`export const X = z.object(…); export type X = z.infer<…>`).
    files: ['src/domain/schema.ts', 'src/domain/answers.ts', 'src/domain/gardenMap.ts', 'src/domain/plantings.ts', 'src/domain/today.ts', 'src/domain/journal.ts', 'src/domain/harvests.ts'],
    rules: { '@typescript-eslint/no-redeclare': 'off' },
  },
  {
    files: ['src/domain/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            ...firebasePatterns,
            {
              regex: '^(react|react-native|react-native-.*|@react-native/.*|expo|expo-.*)(/.*)?$',
              message: 'src/domain stays pure TypeScript: no React, React Native or Expo (LEARNINGS L-F3).',
            },
            {
              regex: '^\\.\\./(data|ui)(/.*)?$',
              message: 'src/domain never imports the data or UI layers (LEARNINGS L-F3).',
            },
          ],
        },
      ],
    },
  },
]);
