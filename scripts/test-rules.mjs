#!/usr/bin/env node
/*
 * npm run test:rules: the Firestore and Storage rules tests (firebase/*.test.ts) on the emulator, project demo-plantkeeper.
 *
 * The emulator gets its own config (firebase/emulator.json), not the root firebase.json: a `firestore` block there would
 * make a bare `firebase deploy` publish firestore.rules over the 2024 app's live rules (docs/DEPLOY.md).
 * Needs Java 11+. On Windows, `emulators:exec` can leave the emulator's java process running, which makes the next run
 * fail with "port taken", so we stop it afterwards (studio Feed Shed's scripts/test-rules.js).
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync } from 'node:fs';

// The emulator only reads rules inside its config's folder: use copies of the real firestore.rules and storage.rules (gitignored).
copyFileSync('firestore.rules', 'firebase/firestore.rules');
copyFileSync('storage.rules', 'firebase/storage.rules');

const result = spawnSync(
  'npx firebase emulators:exec --config firebase/emulator.json --only firestore,storage --project demo-plantkeeper "npx vitest run -c firebase/vitest.rules.config.ts"',
  { stdio: 'inherit', shell: true },
);

if (process.platform === 'win32') {
  try {
    execFileSync('powershell.exe', ['-NoProfile', '-Command',
      "Get-CimInstance Win32_Process -Filter \"Name='java.exe'\" | " +
      "Where-Object { $_.CommandLine -like '*cloud-firestore-emulator*' -and $_.CommandLine -like '*8085*' } | " +
      'ForEach-Object { Stop-Process -Id $_.ProcessId -Force }'], { stdio: 'ignore' });
  } catch { /* best effort */ }
}
process.exit(result.status ?? 1);
