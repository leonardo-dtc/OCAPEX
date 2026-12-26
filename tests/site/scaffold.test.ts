import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DIST, loadPage } from './helpers';

const workflow = readFileSync(join(process.cwd(), '.github/workflows/deploy.yml'), 'utf8');

describe('scaffold', () => {
  it('builds dist/index.html', () => {
    expect(existsSync(join(DIST, 'index.html'))).toBe(true);
  });

  it('emits a CSP meta with script-src and default-src self', () => {
    const meta = loadPage('index.html').querySelector('meta[http-equiv="content-security-policy"]');
    const content = meta?.getAttribute('content') ?? '';
    expect(content).toContain('script-src');
    expect(content).toContain("default-src 'self'");
  });

  it('deploy workflow rebuilds on a weekly schedule', () => {
    expect(workflow).toContain('schedule:');
    expect(workflow).toContain('cron:');
  });

  it('deploy workflow tests and builds before uploading', () => {
    const at = (s: string) => workflow.indexOf(s);
    const upload = at('upload-pages-artifact');
    expect(upload).toBeGreaterThan(-1);
    for (const step of ['npm test', 'npm run build', 'npm run test:site']) {
      expect(at(step), step).toBeGreaterThan(-1);
      expect(at(step), step).toBeLessThan(upload);
    }
    expect(at('npm test')).toBeLessThan(at('npm run build'));
    expect(at('npm run build')).toBeLessThan(at('npm run test:site'));
  });

  it('restores the node_modules/.astro cache after npm ci, which would delete it, and before the build (M8)', () => {
    const at = (s: string) => workflow.indexOf(s);
    expect(at('actions/cache')).toBeGreaterThan(-1);
    expect(at('npm ci')).toBeGreaterThan(-1);
    expect(at('actions/cache')).toBeGreaterThan(at('npm ci'));
    expect(at('actions/cache')).toBeLessThan(at('npm run build'));
  });
});
