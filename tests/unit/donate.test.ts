import { describe, expect, it } from 'vitest';
import { decisions } from '../../src/data/decisions';
import { DONATE_SHORT, DONATE_URL, PLACEHOLDER_AMOUNTS, donationAmounts, formatAmount, parseAmount } from '../../src/lib/donate';

describe('donate', () => {
  it('has the fixed address, short address and placeholders', () => {
    expect(DONATE_URL).toBe('https://ocapex.com/donate');
    expect(DONATE_SHORT).toBe('ocapex.com/donate');
    expect(PLACEHOLDER_AMOUNTS).toEqual([25, 50, 100, 250]);
  });

  it('parses whole and cents dollars between 1 and 100000', () => {
    expect(parseAmount('50')).toBe(50);
    expect(parseAmount('12.50')).toBe(12.5);
    expect(parseAmount(' $1,000 ')).toBe(1000);
    expect(parseAmount('1')).toBe(1);
    expect(parseAmount('100000')).toBe(100000);
  });

  it('rejects anything else', () => {
    for (const bad of ['0', '0.99', 'abc', '', '100001', '-5', '1.234', '1e3', '5.']) expect(parseAmount(bad), bad).toBeNull();
  });

  it('shows placeholders while amounts is null, the decided amounts after', () => {
    expect(donationAmounts({ ...decisions, donation: { open: true, processorUrl: null, amounts: null } })).toEqual([25, 50, 100, 250]);
    expect(donationAmounts({ ...decisions, donation: { open: true, processorUrl: null, amounts: [10, 20] } })).toEqual([10, 20]);
  });

  it('formats dollars', () => {
    expect(formatAmount(50)).toBe('$50');
    expect(formatAmount(12.5)).toBe('$12.50');
    expect(formatAmount(1000)).toBe('$1,000');
  });
});
