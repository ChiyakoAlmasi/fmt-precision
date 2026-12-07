import type {
  PercentChangeOptions,
  RoundingMode,
  SafeRatioOptions,
  ThresholdBounds,
  ThresholdResult,
} from './types.js';

/**
 * Normalizes `-0` to `0`.
 */
function normalizeZero(value: number): number {
  return Object.is(value, -0) || value === 0 ? 0 : value;
}

/**
 * Clamps a numeric value inclusively within `[min, max]`.
 *
 * If `min > max`, the bounds are automatically normalized. If `value` is `NaN` or non-finite,
 * returns `fallback` when provided, otherwise returns the lower bound (or `0` if unbounded).
 *
 * @example
 * clamp(150, 0, 100); // 100
 * clamp(-5, 0, 100); // 0
 * clamp(NaN, 0, 100, 50); // 50
 */
export function clamp(
  value: number,
  min: number,
  max: number,
  fallback?: number
): number {
  const low = Number.isFinite(min) ? min : -Infinity;
  const high = Number.isFinite(max) ? max : Infinity;
  const [boundMin, boundMax] = low <= high ? [low, high] : [high, low];

  if (!Number.isFinite(value)) {
    if (fallback !== undefined && Number.isFinite(fallback)) {
      return normalizeZero(Math.min(boundMax, Math.max(boundMin, fallback)));
    }
    return Number.isFinite(boundMin) ? normalizeZero(boundMin) : 0;
  }

  return normalizeZero(Math.min(boundMax, Math.max(boundMin, value)));
}

/**
 * Deterministically rounds a finite number to `decimals` decimal places,
 * avoiding binary floating-point artifacts like `1.005 -> 1.00`.
 *
 * Returns `NaN` if `value` is non-finite.
 *
 * @example
 * roundTo(1.005, 2); // 1.01
 * roundTo(2.345, 2, 'half-even'); // 2.34
 * roundTo(-1.25, 1, 'half-trunc'); // -1.2
 */
export function roundTo(
  value: number,
  decimals = 0,
  mode: RoundingMode = 'half-expand'
): number {
  if (!Number.isFinite(value)) {
    return NaN;
  }

  const precision = Math.max(0, Math.min(15, Math.trunc(decimals)));
  const factor = 10 ** precision;

  // Shift using exponential notation to prevent binary float drift on decimal midpoints
  const shifted = Number(`${value}e${precision}`);

  if (!Number.isFinite(shifted)) {
    const fallbackShifted = value * factor;
    return normalizeZero(Math.round(fallbackShifted) / factor);
  }

  let rounded: number;

  switch (mode) {
    case 'ceil':
      rounded = Math.ceil(shifted);
      break;
    case 'floor':
      rounded = Math.floor(shifted);
      break;
    case 'trunc':
      rounded = Math.trunc(shifted);
      break;
    case 'half-trunc': {
      const sign = shifted < 0 ? -1 : 1;
      const abs = Math.abs(shifted);
      const frac = abs - Math.floor(abs);
      rounded = frac > 0.5 ? sign * Math.ceil(abs) : sign * Math.floor(abs);
      break;
    }
    case 'half-even': {
      const sign = shifted < 0 ? -1 : 1;
      const abs = Math.abs(shifted);
      const floorVal = Math.floor(abs);
      const frac = abs - floorVal;
      if (frac > 0.5) {
        rounded = sign * Math.ceil(abs);
      } else if (frac < 0.5) {
        rounded = sign * floorVal;
      } else {
        rounded = sign * (floorVal % 2 === 0 ? floorVal : floorVal + 1);
      }
      break;
    }
    case 'half-expand':
    default: {
      const sign = shifted < 0 ? -1 : 1;
      rounded = sign * Math.round(Math.abs(shifted));
      break;
    }
  }

  return normalizeZero(Number(`${rounded}e-${precision}`));
}

/**
 * Computes the deterministic percentage change from `previous` to `current`.
 *
 * Returns `null` when inputs are non-finite or when `previous === 0` (unless `zeroBaseline`
 * specifies `'zero'`, `'infinity'`, or a custom fallback number).
 *
 * @example
 * percentChange(100, 125); // 0.25
 * percentChange(100, 125, { mode: 'percent' }); // 25
 * percentChange(-100, -50); // 0.5 (with absoluteBase: true)
 * percentChange(0, 50, { zeroBaseline: 'zero' }); // 0
 */
export function percentChange(
  previous: number,
  current: number,
  options: PercentChangeOptions = {}
): number | null {
  if (!Number.isFinite(previous) || !Number.isFinite(current)) {
    return null;
  }

  const scale = options.mode === 'percent' ? 100 : 1;

  if (previous === 0) {
    if (current === 0) {
      return 0;
    }
    const zeroBaseline = options.zeroBaseline ?? 'null';
    if (zeroBaseline === 'null') {
      return null;
    }
    if (zeroBaseline === 'zero') {
      return 0;
    }
    if (zeroBaseline === 'infinity') {
      return current > 0 ? Infinity : -Infinity;
    }
    return Number.isFinite(zeroBaseline) ? normalizeZero(zeroBaseline) : null;
  }

  const useAbs = options.absoluteBase ?? true;
  const denominator = useAbs ? Math.abs(previous) : previous;
  const raw = ((current - previous) / denominator) * scale;
  const result =
    options.decimals !== undefined ? roundTo(raw, options.decimals) : raw;

  return normalizeZero(result);
}

/**
 * Computes `numerator / denominator` safely without ever producing `NaN` or throwing on zero.
 *
 * Returns `options.fallback` (default `null`) when `denominator === 0` or either operand is non-finite.
 *
 * @example
 * safeRatio(3, 4); // 0.75
 * safeRatio(1, 3, { asPercent: true, decimals: 2 }); // 33.33
 * safeRatio(10, 0, { fallback: 0 }); // 0
 */
export function safeRatio(
  numerator: number,
  denominator: number,
  options: SafeRatioOptions = {}
): number | null {
  const fallback = options.fallback === undefined ? null : options.fallback;

  if (
    !Number.isFinite(numerator) ||
    !Number.isFinite(denominator) ||
    denominator === 0
  ) {
    return fallback;
  }

  const scale = options.asPercent ? 100 : 1;
  const raw = (numerator / denominator) * scale;
  const result =
    options.decimals !== undefined ? roundTo(raw, options.decimals) : raw;

  return normalizeZero(result);
}

/**
 * Checks whether `value` is within `tolerance` of `target`.
 *
 * - `'absolute'` (default): `|value - target| <= tolerance`
 * - `'relative'`: `|value - target| / |target| <= tolerance` (for `target === 0`, falls back to `|value| <= tolerance`)
 *
 * Returns `false` if any argument is non-finite or `tolerance < 0`.
 *
 * @example
 * isWithinThreshold(102, 100, 5); // true
 * isWithinThreshold(105, 100, 0.05, 'relative'); // true
 */
export function isWithinThreshold(
  value: number,
  target: number,
  tolerance: number,
  mode: 'absolute' | 'relative' = 'absolute'
): boolean {
  if (
    !Number.isFinite(value) ||
    !Number.isFinite(target) ||
    !Number.isFinite(tolerance) ||
    tolerance < 0
  ) {
    return false;
  }

  const diff = Math.abs(value - target);

  if (mode === 'relative') {
    if (target === 0) {
      return diff <= tolerance;
    }
    return diff / Math.abs(target) <= tolerance;
  }

  return diff <= tolerance;
}

/**
 * Evaluates a numeric value against inclusive `[min, max]` threshold bounds.
 *
 * Returns `null` if `value` is non-finite or if bounds are inverted (`min > max`).
 *
 * @example
 * evaluateThreshold(85, { min: 0, max: 100 });
 * // { status: 'within', value: 85, within: true, distance: 0, min: 0, max: 100 }
 *
 * evaluateThreshold(112, { min: 0, max: 100 });
 * // { status: 'above', value: 112, within: false, distance: 12, min: 0, max: 100 }
 */
export function evaluateThreshold(
  value: number,
  bounds: ThresholdBounds
): ThresholdResult | null {
  if (!Number.isFinite(value)) {
    return null;
  }

  const min =
    bounds.min !== undefined && Number.isFinite(bounds.min)
      ? bounds.min
      : undefined;
  const max =
    bounds.max !== undefined && Number.isFinite(bounds.max)
      ? bounds.max
      : undefined;

  if (min !== undefined && max !== undefined && min > max) {
    return null;
  }

  const normalizedValue = normalizeZero(value);

  if (min !== undefined && normalizedValue < min) {
    return {
      status: 'below',
      value: normalizedValue,
      within: false,
      distance: normalizeZero(min - normalizedValue),
      min,
      max,
    };
  }

  if (max !== undefined && normalizedValue > max) {
    return {
      status: 'above',
      value: normalizedValue,
      within: false,
      distance: normalizeZero(normalizedValue - max),
      min,
      max,
    };
  }

  return {
    status: 'within',
    value: normalizedValue,
    within: true,
    distance: 0,
    min,
    max,
  };
}
