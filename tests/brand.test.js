import { describe, it, expect } from 'vitest';
import { BRAND, storageKey } from '../src/shared/brand.js';

describe('brand config', () => {
  it('exposes a non-empty name and storage prefix', () => {
    expect(BRAND.name.length).toBeGreaterThan(0);
    expect(BRAND.storagePrefix.length).toBeGreaterThan(0);
  });

  it('namespaces storage keys with the prefix', () => {
    expect(storageKey('profile')).toBe(`${BRAND.storagePrefix}:profile`);
  });
});
