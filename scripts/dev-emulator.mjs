#!/usr/bin/env node
/*
 * npm run dev:emulator: the web app on the Firebase emulators, for testing sign-in and saving without the real project.
 * Starts the Auth, Firestore and Storage emulators (demo-plantkeeper, our firestore.rules and storage.rules) and Expo web on port 8082 with
 * EXPO_PUBLIC_FIREBASE_EMULATOR=1. Sign in with "Continue with Google": the Auth emulator shows a test account chooser.
 * Needs Java. Ctrl+C stops both.
 *
 * `npm run dev:emulator:native` (G6): the same emulators with Metro for the iOS or Android dev build instead of the web
 * (port 8081). Build the dev client first with `npx expo run:ios` (or `run:android`). On the phone, sign in with an
 * emailed link: read it from the emulator (see CLAUDE.md) and open it on the simulator; it comes back through plantkeeper://.
 */
import { copyFileSync } from 'node:fs';
import { spawn } from 'node:child_process';

const native = process.argv.includes('--native');

// The emulator only reads rules inside its config's folder: use copies of the real firestore.rules and storage.rules (gitignored).
copyFileSync('firestore.rules', 'firebase/firestore.rules');
copyFileSync('storage.rules', 'firebase/storage.rules');

const opts = { stdio: 'inherit', shell: true };
const emulators = spawn('npx firebase emulators:start --config firebase/emulator.json --only auth,firestore,storage --project demo-plantkeeper', opts);
const web = spawn(`npx tsx scripts/split-climate.ts && npx expo start ${native ? '--dev-client --port 8081' : '--web --port 8082'}`, { ...opts, env: { ...process.env, EXPO_PUBLIC_FIREBASE_EMULATOR: '1' } });
const stop = () => { emulators.kill(); web.kill(); process.exit(0); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
web.on('exit', stop);
