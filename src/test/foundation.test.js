
import { describe, expect, it } from 'vitest';
import manifest from '../../manifest.json';

describe('extension foundation', () => {
  it('uses the Veyro product name', () => {
    expect(manifest.name).toBe('Veyro');
    expect(manifest.short_name).toBe('Veyro');
  });

  it('uses Manifest V3', () => {
    expect(manifest.manifest_version).toBe(3);
  });

  it('declares the permissions required by the extension', () => {
    expect(manifest.permissions).toContain('storage');
    expect(manifest.permissions).toEqual(['storage', 'activeTab']);
    expect(manifest.host_permissions).toEqual([
      'https://boards-api.greenhouse.io/*',
      'https://api.lever.co/*',
      'https://api.eu.lever.co/*',
      'https://api.ashbyhq.com/*',
      'https://www.workable.com/*'
    ]);
  });

  it('runs automatically on supported ATS job boards', () => {
    expect(manifest.content_scripts).toHaveLength(1);
    expect(manifest.content_scripts[0].matches).toEqual([
      'https://boards.greenhouse.io/*',
      'https://job-boards.greenhouse.io/*',
      'https://job-boards.eu.greenhouse.io/*',
      'https://my.greenhouse.io/*',
      'https://jobs.lever.co/*',
      'https://jobs.eu.lever.co/*',
      'https://jobs.ashbyhq.com/*',
      'https://apply.workable.com/*',
      'https://*.workable.com/*'
    ]);
  });

  it('declares a popup and a service worker', () => {
    expect(manifest.action.default_popup).toBe('src/popup.html');
    expect(manifest.background.service_worker).toBe('src/background.js');
  });

  it('uses a module service worker', () => {
    expect(manifest.background.type).toBe('module');
  });

  it('declares an options page', () => {
    expect(manifest.options_page).toBe('src/options.html');
  });
});
