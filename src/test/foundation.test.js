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

  it('requests only local storage permission at the foundation stage', () => {
    expect(manifest.permissions).toEqual(['storage']);
    expect(manifest.host_permissions).toBeUndefined();
  });

  it('declares a popup and a service worker', () => {
    expect(manifest.action.default_popup).toBe('src/popup.html');
    expect(manifest.background.service_worker).toBe('src/background.js');
  });
});
