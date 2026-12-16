import { describe, expect, it } from 'vitest';
import { detectATS, normalizeATSJobs } from './ats.js';

describe('ATS board detection', () => {
  it('detects Greenhouse boards and search pages', () => {
    expect(detectATS('https://boards.greenhouse.io/acme')?.id).toBe('greenhouse');
    expect(detectATS('https://my.greenhouse.io/jobs/search')?.searchPage).toBe(true);
  });
  it('detects Lever global and EU boards', () => {
    expect(detectATS('https://jobs.lever.co/acme')?.board).toBe('acme');
    expect(detectATS('https://jobs.eu.lever.co/acme')?.id).toBe('lever');
  });
  it('detects Ashby boards', () => {
    expect(detectATS('https://jobs.ashbyhq.com/acme/123')?.board).toBe('acme');
  });
  it('detects Workable hosted boards and company subdomains', () => {
    expect(detectATS('https://apply.workable.com/acme/jobs/123')?.board).toBe('acme');
    expect(detectATS('https://acme.workable.com/jobs/123')?.board).toBe('acme');
  });
  it('rejects unrelated domains', () => {
    expect(detectATS('https://www.linkedin.com/jobs')).toBeNull();
  });
});

describe('ATS job normalization', () => {
  it('normalizes Lever postings', () => {
    const [job] = normalizeATSJobs('lever', [{ id: 'abc', text: 'Engineer', categories: { location: 'Remote' }, descriptionPlain: 'Build things', hostedUrl: 'https://jobs.lever.co/acme/abc' }], 'acme', 'jobs.lever.co');
    expect(job).toMatchObject({ id: 'abc', key: 'abc', title: 'Engineer', location: 'Remote', description: 'Build things' });
  });
  it('normalizes Ashby postings', () => {
    const [job] = normalizeATSJobs('ashby', { jobs: [{ title: 'Designer', location: 'Remote', jobUrl: 'https://jobs.ashbyhq.com/acme/uuid', descriptionPlain: 'Design products' }] }, 'acme', 'jobs.ashbyhq.com');
    expect(job).toMatchObject({ id: 'uuid', key: 'uuid', title: 'Designer', location: 'Remote' });
  });
  it('normalizes Workable public account job data', () => {
    const [job] = normalizeATSJobs('workable', { jobs: [{ shortcode: 'AB12', title: 'Analyst', location: 'Remote', description: '<p>Analyze data</p>' }] }, 'acme', 'apply.workable.com');
    expect(job).toMatchObject({ id: 'AB12', key: 'AB12', title: 'Analyst', location: 'Remote', description: 'Analyze data' });
  });
});
