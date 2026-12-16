import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const vite = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js');

function run(args) {
  const result = spawnSync(process.execPath, [vite, ...args], { cwd: root, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

// First build the normal Manifest V3 Chromium extension, then bundle the
// content script as a single classic script for Firefox's content-script API.
run(['build', '--config', 'vite.config.js']);
run(['build', '--config', 'vite.content.config.js']);

const packager = spawnSync(process.execPath, [path.join(root, 'scripts', 'package-browsers.mjs')], {
  cwd: root,
  stdio: 'inherit'
});
if (packager.error) throw packager.error;
if (packager.status !== 0) process.exit(packager.status ?? 1);
