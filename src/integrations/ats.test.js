import { describe, expect, it } from 'vitest';
import { detectATS } from './ats.js';

describe('Greenhouse board detection', () => {
  it('detects standard Greenhouse boards', () => {
    expect(detectATS('https://boards.greenhouse.io/acme')).toEqual({
      id: 'greenhouse', board: 'acme', searchPage: false
    });
  });

  it('detects Greenhouse job-board domains', () => {
    expect(detectATS('https://job-boards.greenhouse.io/acme')).toMatchObject({ id: 'greenhouse', board: 'acme' });
    expect(detectATS('https://job-boards.eu.greenhouse.io/acme')).toMatchObject({ id: 'greenhouse', board: 'acme' });
  });

  it('detects the supported Greenhouse search page', () => {
    expect(detectATS('https://my.greenhouse.io/jobs/search')?.searchPage).toBe(true);
    expect(detectATS('https://my.greenhouse.io/profile')).toBeNull();
  });

  it('rejects unsupported ATS platforms and unrelated domains', () => {
    expect(detectATS('https://jobs.lever.co/acme')).toBeNull();
    expect(detectATS('https://jobs.ashbyhq.com/acme')).toBeNull();
    expect(detectATS('https://apply.workable.com/acme')).toBeNull();
    expect(detectATS('https://www.linkedin.com/jobs')).toBeNull();
  });
});
