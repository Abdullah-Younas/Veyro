import { defineManifest } from '@crxjs/vite-plugin';
import pkg from './package.json' with { type: 'json' };
import { BRAND } from './src/shared/brand.js';

export default defineManifest({
  manifest_version: 3,
  name: BRAND.name,
  version: pkg.version,
  description: BRAND.tagline,
  action: { default_popup: 'src/popup.html', default_title: BRAND.name },
  background: { service_worker: 'src/background.js', type: 'module' },
  options_page: 'src/options.html',
  permissions: ['storage', 'activeTab'],
  host_permissions: [
    'https://boards-api.greenhouse.io/*',
    'https://api.lever.co/*',
    'https://api.eu.lever.co/*',
    'https://api.ashbyhq.com/*',
    'https://www.workable.com/*'
  ],
  content_scripts: [{
    matches: [
      'https://boards.greenhouse.io/*',
      'https://job-boards.greenhouse.io/*',
      'https://job-boards.eu.greenhouse.io/*',
      'https://my.greenhouse.io/jobs/search*',
      'https://jobs.lever.co/*',
      'https://jobs.eu.lever.co/*',
      'https://jobs.ashbyhq.com/*',
      'https://apply.workable.com/*',
      'https://*.workable.com/*'
    ],
    js: ['src/content/index.js'],
    run_at: 'document_idle'
  }]
});
