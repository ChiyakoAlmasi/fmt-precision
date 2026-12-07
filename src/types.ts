/**
 * Supported rounding strategies for deterministic decimal rounding.
 */
export type RoundingMode =
  | 'half-expand'
  | 'half-even'
  | 'half-trunc'
  | 'ceil'
  | 'floor'
  | 'trunc';

/**
 * Sign display behavior matching standard Intl.NumberFormat sign options.
 */
export type SignDisplay = 'auto' | 'always' | 'exceptZero' | 'never';

/**
 * Options for formatting plain numeric values.
 */
export interface NumberFormatOptions {
  /** BCP 47 locale tag (default: `'en-US'`). */
  locale?: string;
  /** Fixed number of fraction digits. Overrides `minDecimals` and `maxDecimals` when set. */
  decimals?: number;
  /** Minimum number of fraction digits. */
  minDecimals?: number;
  /** Maximum number of fraction digits. */
  maxDecimals?: number;
  /** Enable compact notation such as `1.2K` or `3.4M` (default: `false`). */
  compact?: boolean;
  /** Controls when `+` or `-` signs are rendered (default: `'auto'`). */
  signDisplay?: SignDisplay;
  /** Whether to display grouping/thousands separators (default: `true`). */
  useGrouping?: boolean;
  /** Fallback string when value is `null`, `undefined`, or non-finite (default: `'—'`). */
  fallback?: string;
}

/**
 * Options for formatting currency values.
 */
export interface CurrencyFormatOptions extends NumberFormatOptions {
  /** ISO 4217 3-letter currency code (e.g. `'USD'`, `'EUR'`, `'JPY'`). */
  currency: string;
  /** How the currency is displayed (default: `'symbol'`). */
  currencyDisplay?: 'symbol' | 'narrowSymbol' | 'code' | 'name';
  /** Render negative currency values using accounting parentheses when supported (default: `false`). */
  accounting?: boolean;
}

/**
 * Options for formatting percentage deltas.
 */
export interface DeltaFormatOptions extends NumberFormatOptions {
  /**
   * Whether the input represents a decimal ratio (`0.125` -> `12.5%`)
   * or an already-scaled percentage (`12.5` -> `12.5%`).
   * Default: `'ratio'`.
   */
  inputFormat?: 'ratio' | 'percent';
}

/**
 * Options for formatting ratios (`numerator / denominator`).
 */
export interface RatioFormatOptions extends NumberFormatOptions {
  /** Format the computed ratio as a percentage (default: `false`). */
  asPercent?: boolean;
}

/**
 * Options for safely parsing user-entered numeric strings.
 */
export interface ParseNumberOptions {
  /** BCP 47 locale tag used to infer decimal and grouping separators (default: `'en-US'`). */
  locale?: string;
  /** Allow negative numbers including leading `-` or accounting parentheses `(123)` (default: `true`). */
  allowNegative?: boolean;
  /** Allow trailing `%` symbol (default: `true`). */
  allowPercent?: boolean;
  /** When `true` and input ends with `%`, divide the parsed value by 100 (default: `false`). */
  percentAsRatio?: boolean;
  /** Optional inclusive lower bound; if provided, parsed result is clamped to at least `min`. */
  min?: number;
  /** Optional inclusive upper bound; if provided, parsed result is clamped to at most `max`. */
  max?: number;
  /** Optional decimal precision to round the parsed number to. */
  precision?: number;
  /** Value returned when input is empty or invalid (default: `null`). */
  fallback?: number | null;
}

/**
 * Options for sanitizing controlled text-input strings as a user types.
 */
export interface SanitizeInputOptions {
  /** Allow decimal separator `.` (default: `true`). */
  allowDecimal?: boolean;
  /** Allow a leading minus sign `-` (default: `true`). */
  allowNegative?: boolean;
  /** Maximum number of decimal digits allowed after `.` (default: `undefined` / unlimited). */
  maxDecimals?: number;
}

/**
 * Options for computing deterministic percentage changes.
 */
export interface PercentChangeOptions {
  /**
   * Output scale: `'ratio'` returns `0.25` for +25%, `'percent'` returns `25`.
   * Default: `'ratio'`.
   */
  mode?: 'ratio' | 'percent';
  /**
   * Behavior when `previous === 0` and `current !== 0`.
   * - `'null'` (default): returns `null`
   * - `'zero'`: returns `0`
   * - `'infinity'`: returns `Infinity` or `-Infinity`
   * - `number`: returns that custom fallback number
   */
  zeroBaseline?: 'null' | 'zero' | 'infinity' | number;
  /**
   * Use `Math.abs(previous)` as the denominator so changes from negative baselines
   * preserve intuitive direction (e.g. `-100` to `-50` is `+0.5`).
   * Default: `true`.
   */
  absoluteBase?: boolean;
  /** Optional number of decimal places to round the result to. */
  decimals?: number;
}

/**
 * Options for safe division / ratio calculation.
 */
export interface SafeRatioOptions {
  /** Return percentage (`* 100`) instead of raw ratio (default: `false`). */
  asPercent?: boolean;
  /** Fallback value when `denominator === 0` or operands are non-finite (default: `null`). */
  fallback?: number | null;
  /** Optional number of decimal places to round the result to. */
  decimals?: number;
}

/**
 * Threshold evaluation status relative to `[min, max]` bounds.
 */
export type ThresholdStatus = 'below' | 'within' | 'above';

/**
 * Inclusive threshold range boundaries.
 */
export interface ThresholdBounds {
  /** Inclusive minimum acceptable value. */
  min?: number;
  /** Inclusive maximum acceptable value. */
  max?: number;
}

/**
 * Result of evaluating a value against threshold bounds.
 */
export interface ThresholdResult {
  /** Position of the value relative to the bounds. */
  status: ThresholdStatus;
  /** The evaluated finite numeric value. */
  value: number;
  /** `true` when `status === 'within'`. */
  within: boolean;
  /** Distance outside the nearest violated bound (`0` when `within` is `true`). */
  distance: number;
  /** Lower bound used in the check, if specified. */
  min?: number;
  /** Upper bound used in the check, if specified. */
  max?: number;
}
