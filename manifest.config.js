import { defineManifest } from '@crxjs/vite-plugin';
import pkg from './package.json' with { type: 'json' };
import { BRAND } from './src/shared/brand.js';

export default defineManifest({
  manifest_version: 3,
  name: BRAND.name,
  version: pkg.version,
  description: BRAND.tagline,
  action: {
    default_popup: 'src/popup/index.html',
    default_title: BRAND.name,
    default_icon: {
      16: 'icons/icon-16.png',
      48: 'icons/icon-48.png',
      128: 'icons/icon-128.png',
    },
  },
  icons: {
    16: 'icons/icon-16.png',
    48: 'icons/icon-48.png',
    128: 'icons/icon-128.png',
  },
  background: {
    service_worker: 'src/background/service-worker.js',
    type: 'module',
  },
  // Minimal permissions. No host permissions or content scripts yet:
  // site integrations arrive in Milestone 5 and only for permitted sites.
  permissions: ['storage'],
});
