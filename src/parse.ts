import { clamp, roundTo } from './math.js';
import type { ParseNumberOptions, SanitizeInputOptions } from './types.js';

const DEFAULT_LOCALE = 'en-US';
const STRICT_NUMBER_REGEX = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
const CURRENCY_EDGE_REGEX = /^[$€£¥₹₩₽₿\s]+|[$€£¥₹₩₽₿\s]+$/g;

interface LocaleSeparators {
  group: string;
  decimal: string;
}

const separatorCache = new Map<string, LocaleSeparators>();

/**
 * Normalizes `-0` to `0`.
 */
function normalizeZero(value: number): number {
  return Object.is(value, -0) || value === 0 ? 0 : value;
}

/**
 * Extracts grouping and decimal separators for a given BCP 47 locale using `Intl.NumberFormat`.
 */
function getLocaleSeparators(locale: string): LocaleSeparators {
  const cached = separatorCache.get(locale);
  if (cached) {
    return cached;
  }

  const parts = new Intl.NumberFormat(locale).formatToParts(12345.6);
  const group = parts.find((p) => p.type === 'group')?.value ?? ',';
  const decimal = parts.find((p) => p.type === 'decimal')?.value ?? '.';

  const result = { group, decimal };
  separatorCache.set(locale, result);
  return result;
}

/**
 * Escapes special RegExp characters in a separator string.
 */
function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Applies `min`, `max`, and `precision` constraints to a finite parsed number.
 */
function applyNumericConstraints(
  value: number,
  options: ParseNumberOptions
): number | null {
  const allowNegative = options.allowNegative ?? true;
  if (!allowNegative && value < 0) {
    return options.fallback === undefined ? null : options.fallback;
  }

  let result = value;

  if (options.min !== undefined || options.max !== undefined) {
    const min = options.min ?? -Infinity;
    const max = options.max ?? Infinity;
    result = clamp(result, min, max);
  }

  if (options.precision !== undefined) {
    result = roundTo(result, options.precision);
  }

  return normalizeZero(result);
}

/**
 * Safely parses user-entered numeric strings (or numbers) into finite numbers without leaking `NaN`.
 *
 * Handles empty strings, whitespace, locale-specific thousands/decimal separators,
 * common currency symbols, trailing `%`, and accounting parentheses such as `($1,250.50)`.
 *
 * Returns `options.fallback` (default `null`) for empty or malformed inputs.
 *
 * @example
 * parseNumber('1,234.56'); // 1234.56
 * parseNumber('1.234,56', { locale: 'de-DE' }); // 1234.56
 * parseNumber('($420.50)'); // -420.5
 * parseNumber(''); // null
 * parseNumber('12abc'); // null
 */
export function parseNumber(
  input: string | number | null | undefined,
  options: ParseNumberOptions = {}
): number | null {
  const fallback = options.fallback === undefined ? null : options.fallback;

  if (input === null || input === undefined) {
    return fallback;
  }

  if (typeof input === 'number') {
    if (!Number.isFinite(input)) {
      return fallback;
    }
    return applyNumericConstraints(input, options);
  }

  if (typeof input !== 'string') {
    return fallback;
  }

  let raw = input.trim();
  if (raw.length === 0) {
    return fallback;
  }

  // Handle accounting parentheses e.g. "(1,234.50)" or "($1,234.50)"
  let isAccountingNegative = false;
  if (raw.startsWith('(') && raw.endsWith(')')) {
    const inner = raw.slice(1, -1).trim();
    if (inner.length === 0 || inner.startsWith('-') || inner.startsWith('+')) {
      return fallback;
    }
    isAccountingNegative = true;
    raw = inner;
  }

  // Handle trailing percent sign
  const allowPercent = options.allowPercent ?? true;
  let hasPercent = false;
  if (raw.endsWith('%')) {
    if (!allowPercent) {
      return fallback;
    }
    hasPercent = true;
    raw = raw.slice(0, -1).trim();
  }

  // Strip leading/trailing currency symbols and whitespace while keeping sign characters intact
  let signPrefix = '';
  let cleanedLeading = raw.replace(CURRENCY_EDGE_REGEX, '');
  if (cleanedLeading.startsWith('−')) {
    signPrefix = '-';
    cleanedLeading = cleanedLeading.slice(1).replace(CURRENCY_EDGE_REGEX, '');
  } else if (cleanedLeading.startsWith('-') || cleanedLeading.startsWith('+')) {
    signPrefix = cleanedLeading[0];
    cleanedLeading = cleanedLeading.slice(1).replace(CURRENCY_EDGE_REGEX, '');
  }
  raw = cleanedLeading;

  if (raw.length === 0) {
    return fallback;
  }

  const locale = options.locale ?? DEFAULT_LOCALE;
  const { group, decimal } = getLocaleSeparators(locale);

  // Strip grouping separators; treat ASCII space/NBSP/narrow NBSP equivalently when locale groups with space
  const isSpaceGroup =
    group === ' ' || group === '\u00A0' || group === '\u202F';
  const groupPattern = isSpaceGroup
    ? /[\s\u00A0\u202F]/g
    : new RegExp(escapeRegExp(group), 'g');

  // Ensure group separators do not appear after the decimal separator
  if (decimal && raw.includes(decimal)) {
    const decimalParts = raw.split(decimal);
    if (decimalParts.length > 2) {
      return fallback;
    }
    const [intPart, fracPart] = decimalParts;
    if (groupPattern.test(fracPart)) {
      return fallback;
    }
    groupPattern.lastIndex = 0;
    raw = `${intPart.replace(groupPattern, '')}.${fracPart}`;
  } else {
    raw = raw.replace(groupPattern, '');
  }

  const normalizedStr = `${signPrefix}${raw}`;
  if (!STRICT_NUMBER_REGEX.test(normalizedStr)) {
    return fallback;
  }

  let parsed = Number(normalizedStr);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }

  if (isAccountingNegative) {
    parsed = -Math.abs(parsed);
  }

  if (hasPercent && options.percentAsRatio) {
    parsed = parsed / 100;
  }

  return applyNumericConstraints(parsed, options);
}

/**
 * Parses a user-entered string or number and guarantees a finite number clamped within `[min, max]`.
 *
 * When the input is empty or invalid, returns `fallback` (clamped to `[min, max]`), defaulting to `min`.
 *
 * @example
 * parseClamped('1,500', 0, 1000); // 1000
 * parseClamped('', 10, 100); // 10
 * parseClamped('abc', 10, 100, { fallback: 50 }); // 50
 */
export function parseClamped(
  input: string | number | null | undefined,
  min: number,
  max: number,
  options: Omit<ParseNumberOptions, 'min' | 'max' | 'fallback'> & {
    fallback?: number;
  } = {}
): number {
  const defaultFallback = options.fallback ?? min;
  const parsed = parseNumber(input, {
    ...options,
    min,
    max,
    fallback: null,
  });

  if (parsed === null) {
    return clamp(defaultFallback, min, max);
  }

  return clamp(parsed, min, max);
}

/**
 * Sanitizes a raw numeric string as a user types in a controlled `<input>` field.
 *
 * Preserves at most one leading `-` (if `allowNegative` is true), at most one `.`
 * (if `allowDecimal` is true), and optionally truncates excess decimal digits.
 *
 * @example
 * sanitizeNumericInput('-$1,234.567', { maxDecimals: 2 }); // '-1234.56'
 * sanitizeNumericInput('--12..3'); // '-12.3'
 * sanitizeNumericInput('abc42', { allowNegative: false }); // '42'
 */
export function sanitizeNumericInput(
  input: string,
  options: SanitizeInputOptions = {}
): string {
  if (typeof input !== 'string' || input.length === 0) {
    return '';
  }

  const allowDecimal = options.allowDecimal ?? true;
  const allowNegative = options.allowNegative ?? true;
  const maxDecimals = options.maxDecimals;

  let hasMinus = false;
  let hasDecimal = false;
  let result = '';
  let decimalCount = 0;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];

    if (ch === '-' && allowNegative && !hasMinus && result.length === 0) {
      hasMinus = true;
      result += '-';
      continue;
    }

    if (ch === '.' && allowDecimal && !hasDecimal) {
      hasDecimal = true;
      result += '.';
      continue;
    }

    if (ch >= '0' && ch <= '9') {
      if (hasDecimal && maxDecimals !== undefined) {
        if (decimalCount >= Math.max(0, Math.trunc(maxDecimals))) {
          continue;
        }
        decimalCount++;
      }
      result += ch;
    }
  }

  return result;
}
