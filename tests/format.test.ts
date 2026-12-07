import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  formatCurrency,
  formatNumber,
  formatPercentDelta,
  formatRatio,
} from '../src/index.js';

describe('formatNumber', () => {
  it('formats standard numbers with grouping and fixed decimals', () => {
    assert.equal(formatNumber(12345.678, { decimals: 2 }), '12,345.68');
    assert.equal(formatNumber(1000, { useGrouping: false }), '1000');
  });

  it('formats numbers across locales', () => {
    assert.equal(
      formatNumber(12345.67, { locale: 'de-DE', decimals: 2 }),
      '12.345,67'
    );
  });

  it('supports compact notation and signDisplay', () => {
    assert.equal(
      formatNumber(1250000, { compact: true, maxDecimals: 1 }),
      '1.3M'
    );
    assert.equal(
      formatNumber(42, { signDisplay: 'always', decimals: 0 }),
      '+42'
    );
    assert.equal(
      formatNumber(0, { signDisplay: 'exceptZero', decimals: 2 }),
      '0.00'
    );
  });

  it('normalizes -0 and safely falls back on non-finite or nullish inputs', () => {
    assert.equal(formatNumber(-0, { decimals: 2 }), '0.00');
    assert.equal(formatNumber(null), '—');
    assert.equal(formatNumber(undefined), '—');
    assert.equal(formatNumber(NaN, { fallback: 'N/A' }), 'N/A');
    assert.equal(formatNumber(Infinity, { fallback: '0' }), '0');
    assert.equal(formatNumber(-Infinity), '—');
  });
});

describe('formatCurrency', () => {
  it('formats USD and foreign currencies cleanly', () => {
    assert.equal(formatCurrency(1499.5, { currency: 'USD' }), '$1,499.50');
    assert.equal(
      formatCurrency(1500, { currency: 'JPY', locale: 'ja-JP' }),
      '￥1,500'
    );
  });

  it('supports accounting parentheses and compact notation', () => {
    assert.equal(
      formatCurrency(-42.5, { currency: 'USD', accounting: true }),
      '($42.50)'
    );
    assert.equal(
      formatCurrency(2400000, {
        currency: 'USD',
        compact: true,
        maxDecimals: 1,
      }),
      '$2.4M'
    );
  });

  it('normalizes -0 and handles invalid inputs with fallback', () => {
    assert.equal(formatCurrency(-0, { currency: 'USD' }), '$0.00');
    assert.equal(
      formatCurrency(NaN, { currency: 'USD', fallback: '$0.00' }),
      '$0.00'
    );
    assert.equal(formatCurrency(null, { currency: 'EUR' }), '—');
  });
});

describe('formatPercentDelta', () => {
  it('formats ratio deltas with explicit signs by default', () => {
    assert.equal(formatPercentDelta(0.125), '+12.50%');
    assert.equal(formatPercentDelta(-0.032, { decimals: 1 }), '-3.2%');
    assert.equal(formatPercentDelta(0), '0.00%');
    assert.equal(formatPercentDelta(-0), '0.00%');
  });

  it('supports already-scaled percent inputs', () => {
    assert.equal(
      formatPercentDelta(8.4, { inputFormat: 'percent', decimals: 1 }),
      '+8.4%'
    );
    assert.equal(
      formatPercentDelta(-15, { inputFormat: 'percent', decimals: 0 }),
      '-15%'
    );
  });

  it('returns fallback on non-finite values', () => {
    assert.equal(formatPercentDelta(undefined), '—');
    assert.equal(formatPercentDelta(Infinity, { fallback: 'N/A' }), 'N/A');
  });
});

describe('formatRatio', () => {
  it('formats ratios as decimals or percentages', () => {
    assert.equal(formatRatio(3, 4, { decimals: 2 }), '0.75');
    assert.equal(formatRatio(3, 4, { asPercent: true, decimals: 1 }), '75.0%');
  });

  it('returns fallback when denominator is zero or inputs are invalid', () => {
    assert.equal(formatRatio(10, 0), '—');
    assert.equal(formatRatio(10, 0, { fallback: '0.0%' }), '0.0%');
    assert.equal(formatRatio(NaN, 5), '—');
  });
});
