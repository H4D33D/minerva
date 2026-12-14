// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.
//
// npm start: starts the Vite dev server, compiles electron/ into
// dist-electron/, then runs Electron against the dev server.
// Quitting the app stops everything.

import { execSync, spawn } from 'node:child_process';
import { createServer } from 'vite';

// Vite picks a free port
const server = await createServer();
await server.listen();
const url = server.resolvedUrls.local[0];
console.log(`\n  Minerva UI: ${url}\n`);

execSync('npx tsc -p electron', { stdio: 'inherit' });

const electron = spawn('npx', ['electron', '.', ...process.argv.slice(2)], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: { ...process.env, VITE_DEV_SERVER_URL: url },
});

electron.on('close', async (code) => {
  await server.close();
  process.exit(code ?? 0);
});
