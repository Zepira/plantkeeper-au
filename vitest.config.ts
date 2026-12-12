import { defineConfig } from 'vitest/config';

// Unit tests. The Firestore rules tests (firebase/) need the emulator: npm run test:rules.
export default defineConfig({ test: { exclude: ['node_modules/**', 'firebase/**', 'dist/**'] } });
