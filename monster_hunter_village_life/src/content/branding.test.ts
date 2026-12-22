import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DISCLAIMER } from './branding';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

describe('mandatory disclaimer', () => {
  it('matches the wording in IP_COMPLIANCE.md', () => {
    const quoted = read('../../docs/IP_COMPLIANCE.md')
      .split('\n')
      .find((line) => line.startsWith('> '));
    expect(quoted?.slice(2).trim()).toBe(DISCLAIMER);
  });

  it('appears on the public project page', () => {
    expect(read('../../../README.md')).toContain(DISCLAIMER);
  });
});
