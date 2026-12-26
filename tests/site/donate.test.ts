import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { decisions } from '../../src/data/decisions';
import { DIST, loadPage } from './helpers';

const { open } = decisions.donation;
// While the page isn't built the tests below don't run, and the 404 page stands in for it.
const doc = loadPage(open ? 'donate.html' : '404.html');
const NOTICE = "Online giving isn't connected yet. Text us at (786) 786-6003 to give.";

describe.runIf(!open)('donate.html, before giving opens', () => {
  it('is not built, and is not in the sitemap', () => {
    expect(existsSync(join(DIST, 'donate.html'))).toBe(false);
    expect(readFileSync(join(DIST, 'sitemap.xml'), 'utf8')).not.toContain('donate');
  });
});

describe.runIf(open)('donate.html', () => {
  it('has an h1', () => expect(doc.querySelectorAll('h1')).toHaveLength(1));

  it('has a group of 4 amount radios', () => {
    const group = doc.querySelector('fieldset');
    expect(group?.querySelector('legend')?.textContent).toBeTruthy();
    expect(group?.querySelectorAll('input[type="radio"][name="amount"]')).toHaveLength(4);
    expect([...doc.querySelectorAll('input[name="amount"]')].map((i) => i.getAttribute('value'))).toEqual(['25', '50', '100', '250']);
  });

  it('has a labelled custom amount, an error slot and a Give button that names its amount', () => {
    const input = doc.querySelector('#give-other');
    expect(input).not.toBeNull();
    expect(doc.querySelector('label[for="give-other"]')?.textContent).toBeTruthy();
    expect(doc.querySelector('#give-error')?.getAttribute('role')).toBe('alert');
    expect(doc.querySelector('#give-btn')?.textContent?.trim()).toBe('Give $50');
  });

  it('carries the exact not-connected notice in a dialog and for no-JS readers', () => {
    expect(doc.querySelector('dialog')?.textContent).toContain(NOTICE);
    expect(readFileSync(join(DIST, 'donate.html'), 'utf8')).toContain('<noscript>');
    expect(doc.body.textContent).toContain(NOTICE);
  });

  it('has a QR image named for ocapex.com/donate and prints the address', () => {
    const svg = doc.querySelector('svg[role="img"]');
    expect(svg?.getAttribute('aria-label')).toContain('ocapex.com/donate');
    expect(doc.body.textContent).toContain('ocapex.com/donate');
    expect(svg?.querySelector('rect')?.getAttribute('fill')).toBe('#fff');
    expect(svg?.querySelector('path')?.getAttribute('fill')).toBe('#000');
  });

  it('never submits a form anywhere: Give is a plain button and the box has no form or submit control', () => {
    expect(doc.querySelectorAll('form[action]')).toHaveLength(0);
    expect(doc.querySelector('#give-btn')?.getAttribute('type')).toBe('button');
    expect(doc.querySelectorAll('form')).toHaveLength(0);
    expect(doc.querySelectorAll('main button[type="submit"], main input[type="submit"], main button:not([type])')).toHaveLength(0);
  });

  it('makes only the one status claim, and no claims about what gifts fund', () => {
    const text = doc.querySelector('main')?.textContent ?? '';
    expect(text).toContain('OCAPEX is a student-led 501(c)(3) nonprofit.');
    expect(text).not.toMatch(/tax[- ]deduct|EIN|matching|your gift (will )?(fund|pay|buy)/i);
  });

  it('is in the sitemap', () => {
    expect(readFileSync(join(DIST, 'sitemap.xml'), 'utf8')).toContain('<loc>https://ocapex.com/donate.html</loc>');
  });
});
