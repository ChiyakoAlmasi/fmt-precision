/**
 * fmt-precision — Zero-dependency TypeScript utility toolkit for locale-aware
 * number/currency/delta formatting, safe input parsing, clamping, and deterministic math.
 *
 * @packageDocumentation
 */

export {
  formatCurrency,
  formatNumber,
  formatPercentDelta,
  formatRatio,
} from './format.js';

export {
  clamp,
  evaluateThreshold,
  isWithinThreshold,
  percentChange,
  roundTo,
  safeRatio,
} from './math.js';

export {
  parseClamped,
  parseNumber,
  sanitizeNumericInput,
} from './parse.js';

export type {
  CurrencyFormatOptions,
  DeltaFormatOptions,
  NumberFormatOptions,
  ParseNumberOptions,
  PercentChangeOptions,
  RatioFormatOptions,
  RoundingMode,
  SafeRatioOptions,
  SanitizeInputOptions,
  SignDisplay,
  ThresholdBounds,
  ThresholdResult,
  ThresholdStatus,
} from './types.js';
