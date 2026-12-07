import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  clamp,
  evaluateThreshold,
  isWithinThreshold,
  percentChange,
  roundTo,
  safeRatio,
} from '../src/index.js';

describe('clamp', () => {
  it('clamps values within bounds and normalizes inverted bounds', () => {
    assert.equal(clamp(150, 0, 100), 100);
    assert.equal(clamp(-20, 0, 100), 0);
    assert.equal(clamp(42, 0, 100), 42);
    assert.equal(clamp(150, 100, 0), 100);
  });

  it('handles non-finite inputs and -0 safely without NaN leaks', () => {
    assert.equal(clamp(NaN, 0, 100), 0);
    assert.equal(clamp(NaN, 0, 100, 50), 50);
    assert.equal(clamp(Infinity, 0, 100, 200), 100);
    assert.equal(Object.is(clamp(-0, 0, 100), 0), true);
  });
});

describe('roundTo', () => {
  it('rounds deterministically across rounding modes', () => {
    assert.equal(roundTo(1.005, 2), 1.01);
    assert.equal(roundTo(-1.005, 2), -1.01);
    assert.equal(roundTo(2.345, 2, 'half-even'), 2.34);
    assert.equal(roundTo(2.355, 2, 'half-even'), 2.36);
    assert.equal(roundTo(1.25, 1, 'half-trunc'), 1.2);
    assert.equal(roundTo(1.21, 1, 'ceil'), 1.3);
    assert.equal(roundTo(1.29, 1, 'floor'), 1.2);
    assert.equal(roundTo(-1.29, 1, 'trunc'), -1.2);
    assert.equal(Object.is(roundTo(-0.001, 2), 0), true);
  });
});

describe('percentChange', () => {
  it('computes ratio and percent deltas accurately', () => {
    assert.equal(percentChange(100, 125), 0.25);
    assert.equal(percentChange(100, 125, { mode: 'percent' }), 25);
    assert.equal(percentChange(200, 150, { mode: 'percent' }), -25);
    assert.equal(percentChange(-100, -50), 0.5);
    assert.equal(
      percentChange(-100, -50, { absoluteBase: false }),
      -0.5
    );
  });

  it('handles zero baselines and non-finite inputs deterministically', () => {
    assert.equal(percentChange(0, 0), 0);
    assert.equal(percentChange(0, 50), null);
    assert.equal(percentChange(0, 50, { zeroBaseline: 'zero' }), 0);
    assert.equal(percentChange(0, 50, { zeroBaseline: 'infinity' }), Infinity);
    assert.equal(percentChange(0, -50, { zeroBaseline: 'infinity' }), -Infinity);
    assert.equal(percentChange(0, 50, { zeroBaseline: 1 }), 1);
    assert.equal(percentChange(NaN, 10), null);
  });
});

describe('safeRatio', () => {
  it('divides safely and supports decimals and percentages', () => {
    assert.equal(safeRatio(3, 4), 0.75);
    assert.equal(safeRatio(1, 3, { asPercent: true, decimals: 2 }), 33.33);
    assert.equal(safeRatio(10, 0), null);
    assert.equal(safeRatio(10, 0, { fallback: 0 }), 0);
    assert.equal(safeRatio(Infinity, 2), null);
  });
});

describe('thresholds', () => {
  it('checks absolute and relative tolerances', () => {
    assert.equal(isWithinThreshold(102, 100, 5), true);
    assert.equal(isWithinThreshold(106, 100, 5), false);
    assert.equal(isWithinThreshold(105, 100, 0.05, 'relative'), true);
    assert.equal(isWithinThreshold(106, 100, 0.05, 'relative'), false);
    assert.equal(isWithinThreshold(0.01, 0, 0.05, 'relative'), true);
    assert.equal(isWithinThreshold(NaN, 100, 5), false);
    assert.equal(isWithinThreshold(100, 100, -1), false);
  });

  it('evaluates threshold status and distance from bounds', () => {
    assert.deepEqual(evaluateThreshold(85, { min: 0, max: 100 }), {
      status: 'within',
      value: 85,
      within: true,
      distance: 0,
      min: 0,
      max: 100,
    });
    assert.deepEqual(evaluateThreshold(-5, { min: 0, max: 100 }), {
      status: 'below',
      value: -5,
      within: false,
      distance: 5,
      min: 0,
      max: 100,
    });
    assert.deepEqual(evaluateThreshold(112, { min: 0, max: 100 }), {
      status: 'above',
      value: 112,
      within: false,
      distance: 12,
      min: 0,
      max: 100,
    });
    assert.equal(evaluateThreshold(50, { min: 100, max: 10 }), null);
    assert.equal(evaluateThreshold(NaN, { min: 0, max: 100 }), null);
  });
});
