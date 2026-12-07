import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  parseClamped,
  parseNumber,
  sanitizeNumericInput,
} from '../src/index.js';

describe('parseNumber', () => {
  it('parses standard integers, decimals, and grouped strings', () => {
    assert.equal(parseNumber('42'), 42);
    assert.equal(parseNumber('  1,234.56  '), 1234.56);
    assert.equal(parseNumber('-987,654.321'), -987654.321);
    assert.equal(parseNumber('.5'), 0.5);
    assert.equal(parseNumber('1e3'), 1000);
  });

  it('parses locale-specific separators accurately', () => {
    assert.equal(parseNumber('1.234,56', { locale: 'de-DE' }), 1234.56);
    assert.equal(parseNumber('1 234,56', { locale: 'fr-FR' }), 1234.56);
    assert.equal(parseNumber('1\u202F234,56', { locale: 'fr-FR' }), 1234.56);
  });

  it('parses currency symbols, unicode minus, accounting parens, and percents', () => {
    assert.equal(parseNumber('$1,250.50'), 1250.5);
    assert.equal(parseNumber('−$42.50'), -42.5);
    assert.equal(parseNumber('($420.75)'), -420.75);
    assert.equal(parseNumber('12.5%'), 12.5);
    assert.equal(parseNumber('12.5%', { percentAsRatio: true }), 0.125);
  });

  it('rejects empty, invalid, and NaN-prone strings cleanly', () => {
    assert.equal(parseNumber(''), null);
    assert.equal(parseNumber('   '), null);
    assert.equal(parseNumber(null), null);
    assert.equal(parseNumber(undefined), null);
    assert.equal(parseNumber('abc'), null);
    assert.equal(parseNumber('12abc'), null);
    assert.equal(parseNumber('NaN'), null);
    assert.equal(parseNumber('Infinity'), null);
    assert.equal(parseNumber('12.34.56'), null);
    assert.equal(parseNumber('--12'), null);
    assert.equal(parseNumber('(-12)'), null);
    assert.equal(parseNumber(NaN), null);
    assert.equal(parseNumber(Infinity), null);
    assert.equal(parseNumber('invalid', { fallback: 0 }), 0);
  });

  it('respects allowNegative, allowPercent, min/max clamping, and precision', () => {
    assert.equal(parseNumber('-10', { allowNegative: false }), null);
    assert.equal(parseNumber('12%', { allowPercent: false }), null);
    assert.equal(parseNumber('150', { min: 0, max: 100 }), 100);
    assert.equal(parseNumber('-5', { min: 0, max: 100 }), 0);
    assert.equal(parseNumber('1.005', { precision: 2 }), 1.01);
    assert.equal(Object.is(parseNumber('-0'), 0), true);
    assert.equal(parseNumber('-0'), 0);
  });
});

describe('parseClamped', () => {
  it('parses and clamps valid inputs within bounds', () => {
    assert.equal(parseClamped('1,500', 0, 1000), 1000);
    assert.equal(parseClamped('-25', 0, 100), 0);
    assert.equal(parseClamped('42.5', 0, 100), 42.5);
  });

  it('returns clamped fallback when input is empty or invalid', () => {
    assert.equal(parseClamped('', 10, 100), 10);
    assert.equal(parseClamped('not-a-number', 10, 100, { fallback: 50 }), 50);
    assert.equal(parseClamped(null, 10, 100, { fallback: 500 }), 100);
  });
});

describe('sanitizeNumericInput', () => {
  it('strips invalid characters while preserving structure for controlled inputs', () => {
    assert.equal(sanitizeNumericInput('-$1,234.567', { maxDecimals: 2 }), '-1234.56');
    assert.equal(sanitizeNumericInput('--12..3'), '-12.3');
    assert.equal(sanitizeNumericInput('abc42', { allowNegative: false }), '42');
    assert.equal(sanitizeNumericInput('12.99', { allowDecimal: false }), '1299');
  });
});
