import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const releases = path.join(root, 'release');
const baseManifestPath = path.join(dist, 'manifest.json');

if (!fs.existsSync(baseManifestPath)) throw new Error('Build output missing: dist/manifest.json');
if (!fs.existsSync(path.join(dist, 'veyro-content.js'))) {
  throw new Error('Firefox content bundle missing: dist/veyro-content.js');
}

const baseManifest = JSON.parse(fs.readFileSync(baseManifestPath, 'utf8'));
fs.rmSync(releases, { recursive: true, force: true });
fs.mkdirSync(releases, { recursive: true });

function createBrowserFolder(browser, manifest) {
  const folder = path.join(releases, browser);
  fs.cpSync(dist, folder, { recursive: true });
  // Source maps are not needed by end users and unnecessarily enlarge releases.
  const removeMaps = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const item = path.join(dir, entry.name);
      if (entry.isDirectory()) removeMaps(item);
      else if (entry.name.endsWith('.map')) fs.rmSync(item);
    }
  };
  removeMaps(folder);
  fs.rmSync(path.join(folder, 'veyro-content.js'), { force: true });
  fs.writeFileSync(path.join(folder, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  const zipPath = path.join(releases, `veyro-${browser}.zip`);
  fs.rmSync(zipPath, { force: true });
  execFileSync('zip', ['-qr', zipPath, '.'], { cwd: folder });
  console.log(`Created ${path.relative(root, zipPath)}`);
}

createBrowserFolder('chrome', baseManifest);
createBrowserFolder('brave', baseManifest);

const firefoxManifest = structuredClone(baseManifest);
firefoxManifest.background = { scripts: ['background.js'] };
firefoxManifest.content_scripts = (firefoxManifest.content_scripts || []).map((entry) => ({
  ...entry,
  js: ['veyro-content.js']
}));
delete firefoxManifest.web_accessible_resources;
const firefoxFolder = path.join(releases, 'firefox');
fs.cpSync(dist, firefoxFolder, { recursive: true });
fs.copyFileSync(path.join(root, 'src', 'background.js'), path.join(firefoxFolder, 'background.js'));
const removeMaps = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const item = path.join(dir, entry.name);
    if (entry.isDirectory()) removeMaps(item);
    else if (entry.name.endsWith('.map')) fs.rmSync(item);
  }
};
removeMaps(firefoxFolder);
fs.rmSync(path.join(firefoxFolder, 'service-worker-loader.js'), { force: true });
for (const entry of fs.readdirSync(path.join(firefoxFolder, 'assets'))) {
  if (entry.startsWith('background.js-')) fs.rmSync(path.join(firefoxFolder, 'assets', entry), { force: true });
}
fs.writeFileSync(path.join(firefoxFolder, 'manifest.json'), JSON.stringify(firefoxManifest, null, 2) + '\n');
const firefoxZip = path.join(releases, 'veyro-firefox.zip');
fs.rmSync(firefoxZip, { force: true });
execFileSync('zip', ['-qr', firefoxZip, '.'], { cwd: firefoxFolder });
console.log(`Created ${path.relative(root, firefoxZip)}`);
