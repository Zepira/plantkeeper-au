import { defineConfig } from 'vitest/config';

// Firestore rules tests, run inside the emulator by scripts/test-rules.mjs (npm run test:rules).
export default defineConfig({ test: { include: ['firebase/**/*.test.ts'], testTimeout: 20000, fileParallelism: false } });
