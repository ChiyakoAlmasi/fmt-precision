import type {
  CurrencyFormatOptions,
  DeltaFormatOptions,
  NumberFormatOptions,
  RatioFormatOptions,
} from './types.js';

const DEFAULT_LOCALE = 'en-US';
const DEFAULT_FALLBACK = '—';
const MAX_FORMATTER_CACHE_SIZE = 250;

const formatterCache = new Map<string, Intl.NumberFormat>();

/**
 * Normalizes `-0` to `0` so formatters never render `"-0.00"`.
 */
function normalizeZero(value: number): number {
  return Object.is(value, -0) || value === 0 ? 0 : value;
}

/**
 * Validates whether an input is a finite number.
 */
function isValidFinite(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Retrieves or caches an `Intl.NumberFormat` instance for a given locale and options.
 */
function getCachedFormatter(
  locale: string,
  intlOptions: Intl.NumberFormatOptions
): Intl.NumberFormat {
  const key = `${locale}::${JSON.stringify(intlOptions)}`;
  const cached = formatterCache.get(key);
  if (cached) {
    return cached;
  }

  const formatter = new Intl.NumberFormat(locale, intlOptions);
  if (formatterCache.size >= MAX_FORMATTER_CACHE_SIZE) {
    const oldestKey = formatterCache.keys().next().value;
    if (oldestKey !== undefined) {
      formatterCache.delete(oldestKey);
    }
  }
  formatterCache.set(key, formatter);
  return formatter;
}

/**
 * Builds fraction digit options consistently from `decimals`, `minDecimals`, and `maxDecimals`.
 */
function resolveFractionDigits(
  options?: Pick<NumberFormatOptions, 'decimals' | 'minDecimals' | 'maxDecimals'>
): Pick<
  Intl.NumberFormatOptions,
  'minimumFractionDigits' | 'maximumFractionDigits'
> {
  if (!options) {
    return {};
  }

  if (options.decimals !== undefined) {
    const clamped = Math.max(0, Math.min(20, Math.trunc(options.decimals)));
    return {
      minimumFractionDigits: clamped,
      maximumFractionDigits: clamped,
    };
  }

  const result: Pick<
    Intl.NumberFormatOptions,
    'minimumFractionDigits' | 'maximumFractionDigits'
  > = {};

  if (options.minDecimals !== undefined) {
    result.minimumFractionDigits = Math.max(
      0,
      Math.min(20, Math.trunc(options.minDecimals))
    );
  }
  if (options.maxDecimals !== undefined) {
    result.maximumFractionDigits = Math.max(
      0,
      Math.min(20, Math.trunc(options.maxDecimals))
    );
  }

  if (
    result.minimumFractionDigits !== undefined &&
    result.maximumFractionDigits !== undefined &&
    result.minimumFractionDigits > result.maximumFractionDigits
  ) {
    result.maximumFractionDigits = result.minimumFractionDigits;
  }

  return result;
}

/**
 * Formats a number using locale-aware grouping, decimal precision, compact notation, and safe fallbacks.
 *
 * Returns `options.fallback` (default `'—'`) for `null`, `undefined`, `NaN`, `Infinity`, or `-Infinity`.
 *
 * @example
 * formatNumber(12345.678, { decimals: 2 }); // '12,345.68'
 * formatNumber(1250000, { compact: true, maxDecimals: 1 }); // '1.3M'
 * formatNumber(NaN, { fallback: 'N/A' }); // 'N/A'
 */
export function formatNumber(
  value: number | null | undefined,
  options: NumberFormatOptions = {}
): string {
  const fallback = options.fallback ?? DEFAULT_FALLBACK;
  if (!isValidFinite(value)) {
    return fallback;
  }

  const locale = options.locale ?? DEFAULT_LOCALE;
  const normalized = normalizeZero(value);

  const intlOptions: Intl.NumberFormatOptions = {
    style: 'decimal',
    useGrouping: options.useGrouping ?? true,
    signDisplay: options.signDisplay ?? 'auto',
    ...resolveFractionDigits(options),
  };

  if (options.compact) {
    intlOptions.notation = 'compact';
    intlOptions.compactDisplay = 'short';
  }

  return getCachedFormatter(locale, intlOptions).format(normalized);
}

/**
 * Formats a numeric value as a localized currency string.
 *
 * Handles `-0` normalization, compact currency notation, accounting parentheses, and safe fallbacks.
 *
 * @example
 * formatCurrency(1499.5, { currency: 'USD' }); // '$1,499.50'
 * formatCurrency(-42.5, { currency: 'USD', accounting: true }); // '($42.50)'
 * formatCurrency(1200, { currency: 'EUR', locale: 'de-DE' }); // '1.200,00 €'
 */
export function formatCurrency(
  value: number | null | undefined,
  options: CurrencyFormatOptions
): string {
  const fallback = options.fallback ?? DEFAULT_FALLBACK;
  if (!isValidFinite(value)) {
    return fallback;
  }

  const locale = options.locale ?? DEFAULT_LOCALE;
  const normalized = normalizeZero(value);

  const intlOptions: Intl.NumberFormatOptions = {
    style: 'currency',
    currency: options.currency.toUpperCase(),
    currencyDisplay: options.currencyDisplay ?? 'symbol',
    currencySign: options.accounting ? 'accounting' : 'standard',
    useGrouping: options.useGrouping ?? true,
    signDisplay: options.signDisplay ?? 'auto',
    ...resolveFractionDigits(options),
  };

  if (options.compact) {
    intlOptions.notation = 'compact';
    intlOptions.compactDisplay = 'short';
  }

  return getCachedFormatter(locale, intlOptions).format(normalized);
}

/**
 * Formats a percentage delta with explicit directional sign (`+` / `-`) by default.
 *
 * Accepts either a decimal ratio (`0.125` -> `'+12.50%'`, default) or an already-scaled
 * percentage value (`12.5` -> `'+12.50%'` when `inputFormat: 'percent'`).
 *
 * @example
 * formatPercentDelta(0.0845); // '+8.45%'
 * formatPercentDelta(-0.032, { decimals: 1 }); // '-3.2%'
 * formatPercentDelta(0); // '0.00%'
 * formatPercentDelta(12.5, { inputFormat: 'percent', decimals: 1 }); // '+12.5%'
 */
export function formatPercentDelta(
  value: number | null | undefined,
  options: DeltaFormatOptions = {}
): string {
  const fallback = options.fallback ?? DEFAULT_FALLBACK;
  if (!isValidFinite(value)) {
    return fallback;
  }

  const locale = options.locale ?? DEFAULT_LOCALE;
  const inputFormat = options.inputFormat ?? 'ratio';
  const ratioValue = normalizeZero(
    inputFormat === 'percent' ? value / 100 : value
  );

  const fractionDigits =
    options.decimals === undefined &&
    options.minDecimals === undefined &&
    options.maxDecimals === undefined
      ? { minimumFractionDigits: 2, maximumFractionDigits: 2 }
      : resolveFractionDigits(options);

  const intlOptions: Intl.NumberFormatOptions = {
    style: 'percent',
    useGrouping: options.useGrouping ?? true,
    signDisplay: options.signDisplay ?? 'exceptZero',
    ...fractionDigits,
  };

  return getCachedFormatter(locale, intlOptions).format(ratioValue);
}

/**
 * Computes and formats `numerator / denominator` safely.
 *
 * Returns `options.fallback` (default `'—'`) when `denominator === 0` or either operand is non-finite.
 *
 * @example
 * formatRatio(3, 4); // '0.75'
 * formatRatio(3, 4, { asPercent: true, decimals: 1 }); // '75.0%'
 * formatRatio(10, 0, { fallback: '0%' }); // '0%'
 */
export function formatRatio(
  numerator: number | null | undefined,
  denominator: number | null | undefined,
  options: RatioFormatOptions = {}
): string {
  const fallback = options.fallback ?? DEFAULT_FALLBACK;
  if (
    !isValidFinite(numerator) ||
    !isValidFinite(denominator) ||
    denominator === 0
  ) {
    return fallback;
  }

  const ratio = normalizeZero(numerator / denominator);
  if (options.asPercent) {
    const locale = options.locale ?? DEFAULT_LOCALE;
    const intlOptions: Intl.NumberFormatOptions = {
      style: 'percent',
      useGrouping: options.useGrouping ?? true,
      signDisplay: options.signDisplay ?? 'auto',
      ...resolveFractionDigits(options),
    };
    return getCachedFormatter(locale, intlOptions).format(ratio);
  }

  return formatNumber(ratio, options);
}
