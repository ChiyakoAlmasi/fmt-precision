# fmt-precision

A lightweight, zero-dependency TypeScript utility library for locale-aware numeric, currency, and percentage formatting, safe user-input parsing without `NaN` leaks, clamping, and deterministic math.

## Problem Statement

Frontend applications constantly re-implement fragile helpers around `Intl.NumberFormat`, `parseFloat`, and percentage math. Common failure modes include:

- `parseFloat("12abc")` silently returning `12`, or `Number("")` returning `0`, or `NaN` leaking into React state and UI labels.
- Locale-formatted inputs like `"1.234,56"` (`de-DE`) or `"($420.50)"` failing naive number parsers.
- Formatters rendering `"-0.00"` or `"NaN"` when inputs are `null`, `undefined`, or `-0`.
- Binary floating-point surprises such as `Math.round(1.005 * 100) / 100 === 1` and division-by-zero producing `Infinity` or `NaN` in KPI delta badges.

`fmt-precision` solves these in a focused, strictly typed, tree-shakeable package with **zero external runtime dependencies**.

## Installation

```bash
npm install fmt-precision
```

## Quick Start

```ts
import {
  formatNumber,
  formatCurrency,
  formatPercentDelta,
  parseNumber,
  parseClamped,
  percentChange,
  evaluateThreshold,
} from 'fmt-precision';

// Locale-aware formatting with safe fallbacks
formatNumber(12345.678, { decimals: 2 });               // '12,345.68'
formatCurrency(-42.5, { currency: 'USD', accounting: true }); // '($42.50)'
formatPercentDelta(0.0845);                             // '+8.45%'
formatNumber(null, { fallback: 'N/A' });                // 'N/A'

// Safe parsing & clamping without NaN leaks
parseNumber('1.234,56', { locale: 'de-DE' });           // 1234.56
parseNumber('($1,250.50)');                             // -1250.5
parseNumber('12abc');                                   // null
parseClamped('1,500', 0, 1000);                         // 1000

// Deterministic math & threshold checks
percentChange(100, 125, { mode: 'percent' });           // 25
percentChange(0, 50, { zeroBaseline: 'zero' });         // 0
evaluateThreshold(112, { min: 0, max: 100 });
// { status: 'above', value: 112, within: false, distance: 12, min: 0, max: 100 }
```

## API Reference

### Formatting (`src/format.ts`)

| Function | Signature | Description |
| --- | --- | --- |
| `formatNumber` | `(value, options?) => string` | Locale-aware decimal formatting with cached `Intl.NumberFormat`, compact notation, sign control, `-0` normalization, and fallback on non-finite/nullish inputs. |
| `formatCurrency` | `(value, options) => string` | Localized currency formatting supporting `currencyDisplay`, `accounting` parentheses, `compact`, and safe fallbacks. |
| `formatPercentDelta` | `(value, options?) => string` | Formats positive/negative percentage changes with explicit `+`/`-` (`signDisplay: 'exceptZero'` by default). Supports `'ratio'` (`0.125`) or `'percent'` (`12.5`) inputs. |
| `formatRatio` | `(numerator, denominator, options?) => string` | Safely divides and formats as decimal or percentage, returning `fallback` when `denominator === 0`. |

### Parsing & Clamping (`src/parse.ts`)

| Function | Signature | Description |
| --- | --- | --- |
| `parseNumber` | `(input, options?) => number \| null` | Strictly parses user strings across locales (grouping/decimal separators inferred via `Intl`), currency symbols, Unicode minus, accounting parens, and `%`. Never leaks `NaN`. |
| `parseClamped` | `(input, min, max, options?) => number` | Parses input and guarantees a finite number clamped inclusively within `[min, max]`, using `fallback` (default `min`) when invalid. |
| `sanitizeNumericInput` | `(input, options?) => string` | Cleans raw controlled `<input>` strings as a user types (preserving a single leading `-`, single `.`, and optional `maxDecimals`). |

### Deterministic Math & Thresholds (`src/math.ts`)

| Function | Signature | Description |
| --- | --- | --- |
| `clamp` | `(value, min, max, fallback?) => number` | Clamps `value` to `[min, max]`, normalizes inverted bounds and `-0`, and avoids `NaN` leaks. |
| `roundTo` | `(value, decimals?, mode?) => number` | Decimal rounding using exponential shift to avoid binary float artifacts. Supports `'half-expand'`, `'half-even'`, `'half-trunc'`, `'ceil'`, `'floor'`, and `'trunc'`. |
| `percentChange` | `(previous, current, options?) => number \| null` | Computes `(current - previous) / denominator` with deterministic `zeroBaseline` (`'null'`, `'zero'`, `'infinity'`, or custom number) and `absoluteBase` options. |
| `safeRatio` | `(numerator, denominator, options?) => number \| null` | Division returning `fallback` (`null` by default) on zero denominator or non-finite inputs. |
| `isWithinThreshold` | `(value, target, tolerance, mode?) => boolean` | Checks whether `value` is within `target ± tolerance` in `'absolute'` or `'relative'` mode. |
| `evaluateThreshold` | `(value, bounds) => ThresholdResult \| null` | Evaluates `value` against `{ min?, max? }`, returning `'below' \| 'within' \| 'above'`, `within`, and `distance` from the nearest violated bound. |

## Development

```bash
npm install
npm test        # Run unit tests via Node's native test runner + tsx
npm run typecheck
npm run build:lib
```

### Interactive Playground

To launch the optional local playground for testing inputs interactively in the browser:

```bash
npm run dev
```

## Contributing

1. Fork the repository and create a feature branch.
2. Add or update unit tests in `tests/` for any new behavior or edge cases.
3. Ensure `npm run typecheck`, `npm test`, and `npm run build:lib` pass with zero errors.
4. Open a pull request describing the motivation and edge cases covered.

## License

MIT — see [LICENSE](./LICENSE).
