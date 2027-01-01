import { describe, it, expect } from 'vitest';
import { safeRedirectPath } from '@/lib/redirect';

const ORIGIN = 'https://site.example';

describe('safeRedirectPath', () => {
  it('keeps paths on this site, with their query and hash', () => {
    expect(safeRedirectPath('/hourly', ORIGIN)).toBe('/hourly');
    expect(safeRedirectPath('/writing/abc?tab=notes#top', ORIGIN)).toBe('/writing/abc?tab=notes#top');
  });

  it.each([
    null,
    '',
    'https://evil.example',
    'javascript:alert(1)',
    '//evil.example',
    '/\\evil.example',
    '/\t/evil.example',
    '/\n/evil.example',
    '/\r/evil.example',
    '//',
    '/.//evil.example',
    '/..//evil.example',
  ])('falls back for %j', (from) => {
    expect(safeRedirectPath(from, ORIGIN)).toBe('/blossom');
  });
});
