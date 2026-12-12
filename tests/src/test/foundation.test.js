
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
    expect(manifest.permissions).toContain('activeTab');
    expect(manifest.permissions).toContain('scripting');

    expect(manifest.host_permissions).toBeUndefined();
  });

  it('uses optional host permissions instead of requesting access to every website immediately', () => {
    expect(manifest.optional_host_permissions).toEqual([
      'https://*/*',
      'http://*/*'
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
