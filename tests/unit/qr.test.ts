import { describe, expect, it } from 'vitest';
import fixture from '../fixtures/qr-donate.json';
import { encodeQr } from '../../src/lib/qr';

describe('encodeQr', () => {
  it('matches the verified generator for the donate URL (25x25)', () => {
    const m = encodeQr('https://ocapex.com/donate');
    expect(m).toHaveLength(25);
    expect(m.map((r) => r.map(Number).join(''))).toEqual(fixture);
  });

  it('accepts exactly 26 bytes and throws beyond', () => {
    expect(encodeQr('x'.repeat(26))).toHaveLength(25);
    expect(() => encodeQr('x'.repeat(27))).toThrow();
  });

  it('counts bytes, not characters', () => {
    expect(() => encodeQr('é'.repeat(14))).toThrow();
  });
});
