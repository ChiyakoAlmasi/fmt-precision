import { useState } from 'react';
import { Check, Copy, RotateCcw } from 'lucide-react';
import {
  clamp,
  evaluateThreshold,
  formatCurrency,
  formatNumber,
  formatPercentDelta,
  formatRatio,
  isWithinThreshold,
  parseClamped,
  parseNumber,
  percentChange,
  roundTo,
  safeRatio,
  sanitizeNumericInput,
  type RoundingMode,
  type SignDisplay,
} from '../src/index.ts';

type TabId = 'formatting' | 'parsing' | 'math';

const LOCALES = ['en-US', 'de-DE', 'fr-FR', 'en-GB', 'ja-JP'] as const;
const CURRENCIES = ['USD', 'EUR', 'GBP', 'JPY', 'CHF'] as const;
const ROUNDING_MODES: RoundingMode[] = [
  'half-expand',
  'half-even',
  'half-trunc',
  'ceil',
  'floor',
  'trunc',
];

function parsePlaygroundInput(raw: string): number | null | undefined {
  const trimmed = raw.trim().toLowerCase();
  if (trimmed === '' || trimmed === 'null') return null;
  if (trimmed === 'undefined') return undefined;
  if (trimmed === 'nan') return NaN;
  if (trimmed === 'infinity') return Infinity;
  if (trimmed === '-infinity') return -Infinity;
  const num = Number(raw);
  return Number.isNaN(num) ? NaN : num;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('formatting');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Formatting tab state
  const [fmtRawValue, setFmtRawValue] = useState('12345.678');
  const [fmtLocale, setFmtLocale] = useState<string>('en-US');
  const [fmtCurrency, setFmtCurrency] = useState<string>('USD');
  const [fmtDecimals, setFmtDecimals] = useState<number>(2);
  const [fmtCompact, setFmtCompact] = useState<boolean>(false);
  const [fmtAccounting, setFmtAccounting] = useState<boolean>(false);
  const [fmtSignDisplay, setFmtSignDisplay] = useState<SignDisplay>('auto');
  const [fmtFallback, setFmtFallback] = useState<string>('—');

  // Parsing tab state
  const [parseInput, setParseInput] = useState<string>('($1,250.50)');
  const [parseLocale, setParseLocale] = useState<string>('en-US');
  const [parseMin, setParseMin] = useState<string>('-5000');
  const [parseMax, setParseMax] = useState<string>('5000');
  const [parseAllowNegative, setParseAllowNegative] = useState<boolean>(true);
  const [parseAllowPercent, setParseAllowPercent] = useState<boolean>(true);
  const [parsePercentAsRatio, setParsePercentAsRatio] = useState<boolean>(false);
  const [parseFallback, setParseFallback] = useState<string>('0');
  const [sanitizedField, setSanitizedField] = useState<string>('-1234.56');

  // Math & thresholds tab state
  const [prevVal, setPrevVal] = useState<string>('100');
  const [currVal, setCurrVal] = useState<string>('125');
  const [zeroBaseline, setZeroBaseline] = useState<'null' | 'zero' | 'infinity'>('null');
  const [absoluteBase, setAbsoluteBase] = useState<boolean>(true);
  const [ratioNum, setRatioNum] = useState<string>('3');
  const [ratioDen, setRatioDen] = useState<string>('4');
  const [roundVal, setRoundVal] = useState<string>('1.005');
  const [roundDecimals, setRoundDecimals] = useState<number>(2);
  const [roundingMode, setRoundingMode] = useState<RoundingMode>('half-expand');
  const [threshVal, setThreshVal] = useState<string>('102');
  const [threshTarget, setThreshTarget] = useState<string>('100');
  const [threshTolerance, setThreshTolerance] = useState<string>('5');
  const [threshMin, setThreshMin] = useState<string>('0');
  const [threshMax, setThreshMax] = useState<string>('100');

  const handleReset = () => {
    setFmtRawValue('12345.678');
    setFmtLocale('en-US');
    setFmtCurrency('USD');
    setFmtDecimals(2);
    setFmtCompact(false);
    setFmtAccounting(false);
    setFmtSignDisplay('auto');
    setFmtFallback('—');

    setParseInput('($1,250.50)');
    setParseLocale('en-US');
    setParseMin('-5000');
    setParseMax('5000');
    setParseAllowNegative(true);
    setParseAllowPercent(true);
    setParsePercentAsRatio(false);
    setParseFallback('0');
    setSanitizedField('-1234.56');

    setPrevVal('100');
    setCurrVal('125');
    setZeroBaseline('null');
    setAbsoluteBase(true);
    setRatioNum('3');
    setRatioDen('4');
    setRoundVal('1.005');
    setRoundDecimals(2);
    setRoundingMode('half-expand');
    setThreshVal('102');
    setThreshTarget('100');
    setThreshTolerance('5');
    setThreshMin('0');
    setThreshMax('100');
  };

  const handleCopy = (key: string, text: string) => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(text);
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  // Derived Formatting values
  const numericVal = parsePlaygroundInput(fmtRawValue);
  const formattedNumber = formatNumber(numericVal, {
    locale: fmtLocale,
    decimals: fmtCompact ? undefined : fmtDecimals,
    maxDecimals: fmtCompact ? fmtDecimals : undefined,
    compact: fmtCompact,
    signDisplay: fmtSignDisplay,
    fallback: fmtFallback,
  });
  const formattedCurrency = formatCurrency(numericVal, {
    locale: fmtLocale,
    currency: fmtCurrency,
    decimals: fmtCompact ? undefined : fmtDecimals,
    maxDecimals: fmtCompact ? fmtDecimals : undefined,
    compact: fmtCompact,
    accounting: fmtAccounting,
    signDisplay: fmtSignDisplay,
    fallback: fmtFallback,
  });
  const formattedDeltaRatio = formatPercentDelta(numericVal, {
    locale: fmtLocale,
    decimals: fmtDecimals,
    inputFormat: 'ratio',
    fallback: fmtFallback,
  });
  const formattedDeltaPercent = formatPercentDelta(numericVal, {
    locale: fmtLocale,
    decimals: fmtDecimals,
    inputFormat: 'percent',
    fallback: fmtFallback,
  });

  // Derived Parsing values
  const minBound = Number(parseMin);
  const maxBound = Number(parseMax);
  const parsedFallbackNum = parseNumber(parseFallback);
  const parsedResult = parseNumber(parseInput, {
    locale: parseLocale,
    allowNegative: parseAllowNegative,
    allowPercent: parseAllowPercent,
    percentAsRatio: parsePercentAsRatio,
  });
  const clampedResult = parseClamped(
    parseInput,
    Number.isFinite(minBound) ? minBound : -Infinity,
    Number.isFinite(maxBound) ? maxBound : Infinity,
    {
      locale: parseLocale,
      allowNegative: parseAllowNegative,
      allowPercent: parseAllowPercent,
      percentAsRatio: parsePercentAsRatio,
      fallback: parsedFallbackNum ?? 0,
    }
  );

  // Derived Math values
  const pPrev = Number(prevVal);
  const pCurr = Number(currVal);
  const pctRatio = percentChange(pPrev, pCurr, {
    zeroBaseline,
    absoluteBase,
    mode: 'ratio',
  });
  const pctScaled = percentChange(pPrev, pCurr, {
    zeroBaseline,
    absoluteBase,
    mode: 'percent',
    decimals: 2,
  });
  const rNum = Number(ratioNum);
  const rDen = Number(ratioDen);
  const safeRatioVal = safeRatio(rNum, rDen, { decimals: 4 });
  const formattedRatioVal = formatRatio(rNum, rDen, {
    asPercent: true,
    decimals: 2,
  });
  const roundedOutput = roundTo(Number(roundVal), roundDecimals, roundingMode);
  const withinAbs = isWithinThreshold(
    Number(threshVal),
    Number(threshTarget),
    Number(threshTolerance),
    'absolute'
  );
  const withinRel = isWithinThreshold(
    Number(threshVal),
    Number(threshTarget),
    Number(threshTolerance) / 100,
    'relative'
  );
  const thresholdEval = evaluateThreshold(Number(threshVal), {
    min: threshMin === '' ? undefined : Number(threshMin),
    max: threshMax === '' ? undefined : Number(threshMax),
  });

  const codeSnippet =
    activeTab === 'formatting'
      ? `import { formatNumber, formatCurrency, formatPercentDelta } from 'fmt-precision';\n\nconst value = ${
          numericVal === undefined
            ? 'undefined'
            : Number.isNaN(numericVal)
              ? 'NaN'
              : String(numericVal)
        };\nformatNumber(value, { locale: '${fmtLocale}', decimals: ${fmtDecimals}, compact: ${fmtCompact} });\n// => ${JSON.stringify(formattedNumber)}\n\nformatCurrency(value, { locale: '${fmtLocale}', currency: '${fmtCurrency}', accounting: ${fmtAccounting} });\n// => ${JSON.stringify(formattedCurrency)}`
      : activeTab === 'parsing'
        ? `import { parseNumber, parseClamped } from 'fmt-precision';\n\nparseNumber(${JSON.stringify(parseInput)}, { locale: '${parseLocale}', allowNegative: ${parseAllowNegative} });\n// => ${String(parsedResult)}\n\nparseClamped(${JSON.stringify(parseInput)}, ${minBound}, ${maxBound}, { locale: '${parseLocale}', fallback: ${parsedFallbackNum ?? 0} });\n// => ${String(clampedResult)}`
        : `import { percentChange, safeRatio, roundTo, evaluateThreshold } from 'fmt-precision';\n\npercentChange(${pPrev}, ${pCurr}, { zeroBaseline: '${zeroBaseline}', absoluteBase: ${absoluteBase} });\n// => ${String(pctRatio)}\n\nroundTo(${Number(roundVal)}, ${roundDecimals}, '${roundingMode}');\n// => ${String(roundedOutput)}\n\nevaluateThreshold(${Number(threshVal)}, { min: ${Number(threshMin)}, max: ${Number(threshMax)} });\n// => ${JSON.stringify(thresholdEval)}`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 zones — Wordmark, Segmented Nav Tabs, 1 Primary Action */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-3.5">
          <span className="font-mono text-base font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            fmt-precision
          </span>

          <nav
            aria-label="Library modules"
            className="flex items-center gap-1 rounded-lg bg-slate-100 p-1"
          >
            {(
              [
                ['formatting', 'Formatting'],
                ['parsing', 'Parsing & Clamping'],
                ['math', 'Math & Thresholds'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  activeTab === id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Inputs</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h1 className="text-lg font-semibold text-slate-900">
              Interactive Playground
            </h1>
            <p className="mt-0.5 text-sm text-slate-600">
              Test zero-dependency formatting, parsing, clamping, and threshold
              functions directly against the library source.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Strict TypeScript</span>
            <span aria-hidden="true">·</span>
            <span>Zero Runtime Dependencies</span>
            <span aria-hidden="true">·</span>
            <span>MIT</span>
          </div>
        </div>

        {/* Two-column Workbench */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Column: Interactive Inputs & Edge-Case Presets */}
          <section className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-5">
            {activeTab === 'formatting' && (
              <div className="space-y-5">
                <div>
                  <label
                    htmlFor="fmt-raw"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Numeric Input (supports NaN, -0, Infinity, null, undefined)
                  </label>
                  <input
                    id="fmt-raw"
                    type="text"
                    value={fmtRawValue}
                    onChange={(e) => setFmtRawValue(e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {[
                      ['12345.678', '12,345.68'],
                      ['-42.5', 'Negative'],
                      ['-0', '-0'],
                      ['0.0845', '8.45% ratio'],
                      ['1250000', '1.25M'],
                      ['NaN', 'NaN'],
                      ['null', 'null'],
                    ].map(([val, label]) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => setFmtRawValue(val)}
                        className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="fmt-locale"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Locale
                    </label>
                    <select
                      id="fmt-locale"
                      value={fmtLocale}
                      onChange={(e) => setFmtLocale(e.target.value)}
                      className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    >
                      {LOCALES.map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="fmt-currency"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Currency (ISO 4217)
                    </label>
                    <select
                      id="fmt-currency"
                      value={fmtCurrency}
                      onChange={(e) => setFmtCurrency(e.target.value)}
                      className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    >
                      {CURRENCIES.map((cur) => (
                        <option key={cur} value={cur}>
                          {cur}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="fmt-decimals"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Decimals ({fmtDecimals})
                    </label>
                    <input
                      id="fmt-decimals"
                      type="range"
                      min={0}
                      max={6}
                      value={fmtDecimals}
                      onChange={(e) => setFmtDecimals(Number(e.target.value))}
                      className="mt-3 w-full accent-blue-600"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="fmt-sign"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Sign Display
                    </label>
                    <select
                      id="fmt-sign"
                      value={fmtSignDisplay}
                      onChange={(e) =>
                        setFmtSignDisplay(e.target.value as SignDisplay)
                      }
                      className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    >
                      <option value="auto">auto</option>
                      <option value="always">always</option>
                      <option value="exceptZero">exceptZero</option>
                      <option value="never">never</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="fmt-fallback"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Fallback String
                    </label>
                    <input
                      id="fmt-fallback"
                      type="text"
                      value={fmtFallback}
                      onChange={(e) => setFmtFallback(e.target.value)}
                      className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col justify-end gap-2 pb-1">
                    <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                      <input
                        type="checkbox"
                        checked={fmtCompact}
                        onChange={(e) => setFmtCompact(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 accent-blue-600"
                      />
                      <span>Compact notation</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                      <input
                        type="checkbox"
                        checked={fmtAccounting}
                        onChange={(e) => setFmtAccounting(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 accent-blue-600"
                      />
                      <span>Accounting negatives</span>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'parsing' && (
              <div className="space-y-5">
                <div>
                  <label
                    htmlFor="parse-raw"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Raw User Input String
                  </label>
                  <input
                    id="parse-raw"
                    type="text"
                    value={parseInput}
                    onChange={(e) => setParseInput(e.target.value)}
                    placeholder="Enter any messy string..."
                    className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {[
                      ['', 'Empty', 'en-US'],
                      ['1,234.56', 'US Comma', 'en-US'],
                      ['1.234,56', 'DE Comma', 'de-DE'],
                      ['($1,250.50)', 'Accounting', 'en-US'],
                      ['12.5%', 'Percent', 'en-US'],
                      ['12abc', 'Malformed', 'en-US'],
                      ['NaN', 'NaN String', 'en-US'],
                    ].map(([val, label, loc]) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => {
                          setParseInput(val);
                          setParseLocale(loc);
                        }}
                        className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="parse-locale"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Expected Locale
                    </label>
                    <select
                      id="parse-locale"
                      value={parseLocale}
                      onChange={(e) => setParseLocale(e.target.value)}
                      className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    >
                      {LOCALES.map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="parse-fallback"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Clamped Fallback
                    </label>
                    <input
                      id="parse-fallback"
                      type="text"
                      value={parseFallback}
                      onChange={(e) => setParseFallback(e.target.value)}
                      className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="parse-min"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Clamp Min
                    </label>
                    <input
                      id="parse-min"
                      type="text"
                      value={parseMin}
                      onChange={(e) => setParseMin(e.target.value)}
                      className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="parse-max"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Clamp Max
                    </label>
                    <input
                      id="parse-max"
                      type="text"
                      value={parseMax}
                      onChange={(e) => setParseMax(e.target.value)}
                      className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-2 border-t border-slate-100 pt-4">
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={parseAllowNegative}
                      onChange={(e) => setParseAllowNegative(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 accent-blue-600"
                    />
                    <span>Allow negative values</span>
                  </label>
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={parseAllowPercent}
                      onChange={(e) => setParseAllowPercent(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 accent-blue-600"
                    />
                    <span>Allow trailing %</span>
                  </label>
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={parsePercentAsRatio}
                      onChange={(e) => setParsePercentAsRatio(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 accent-blue-600"
                    />
                    <span>Convert % to decimal ratio (12.5% → 0.125)</span>
                  </label>
                </div>

                <div className="border-t border-slate-100 pt-4">
                  <label
                    htmlFor="sanitize-live"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Live Controlled Input (sanitizeNumericInput, maxDecimals: 2)
                  </label>
                  <input
                    id="sanitize-live"
                    type="text"
                    value={sanitizedField}
                    onChange={(e) =>
                      setSanitizedField(
                        sanitizeNumericInput(e.target.value, { maxDecimals: 2 })
                      )
                    }
                    placeholder="Try typing letters, extra dots, or >2 decimals..."
                    className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>
            )}

            {activeTab === 'math' && (
              <div className="space-y-5">
                <div className="space-y-3">
                  <h2 className="text-xs font-semibold text-slate-700">
                    Percentage Change
                  </h2>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="math-prev"
                        className="block text-xs text-slate-600"
                      >
                        Previous
                      </label>
                      <input
                        id="math-prev"
                        type="text"
                        value={prevVal}
                        onChange={(e) => setPrevVal(e.target.value)}
                        className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="math-curr"
                        className="block text-xs text-slate-600"
                      >
                        Current
                      </label>
                      <input
                        id="math-curr"
                        type="text"
                        value={currVal}
                        onChange={(e) => setCurrVal(e.target.value)}
                        className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="math-zero"
                        className="block text-xs text-slate-600"
                      >
                        Zero Baseline
                      </label>
                      <select
                        id="math-zero"
                        value={zeroBaseline}
                        onChange={(e) =>
                          setZeroBaseline(
                            e.target.value as 'null' | 'zero' | 'infinity'
                          )
                        }
                        className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
                      >
                        <option value="null">null</option>
                        <option value="zero">zero (0)</option>
                        <option value="infinity">infinity</option>
                      </select>
                    </div>
                    <div className="flex items-end pb-1.5">
                      <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                        <input
                          type="checkbox"
                          checked={absoluteBase}
                          onChange={(e) => setAbsoluteBase(e.target.checked)}
                          className="h-4 w-4 rounded border-slate-300 accent-blue-600"
                        />
                        <span>Absolute base</span>
                      </label>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 border-t border-slate-100 pt-4">
                  <h2 className="text-xs font-semibold text-slate-700">
                    Safe Ratio & Deterministic Rounding
                  </h2>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="math-num"
                        className="block text-xs text-slate-600"
                      >
                        Numerator
                      </label>
                      <input
                        id="math-num"
                        type="text"
                        value={ratioNum}
                        onChange={(e) => setRatioNum(e.target.value)}
                        className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="math-den"
                        className="block text-xs text-slate-600"
                      >
                        Denominator
                      </label>
                      <input
                        id="math-den"
                        type="text"
                        value={ratioDen}
                        onChange={(e) => setRatioDen(e.target.value)}
                        className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label
                        htmlFor="round-val"
                        className="block text-xs text-slate-600"
                      >
                        Round Value
                      </label>
                      <input
                        id="round-val"
                        type="text"
                        value={roundVal}
                        onChange={(e) => setRoundVal(e.target.value)}
                        className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="round-dec"
                        className="block text-xs text-slate-600"
                      >
                        Decimals
                      </label>
                      <input
                        id="round-dec"
                        type="number"
                        min={0}
                        max={10}
                        value={roundDecimals}
                        onChange={(e) =>
                          setRoundDecimals(
                            clamp(Number(e.target.value), 0, 10, 2)
                          )
                        }
                        className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="round-mode"
                        className="block text-xs text-slate-600"
                      >
                        Mode
                      </label>
                      <select
                        id="round-mode"
                        value={roundingMode}
                        onChange={(e) =>
                          setRoundingMode(e.target.value as RoundingMode)
                        }
                        className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
                      >
                        {ROUNDING_MODES.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 border-t border-slate-100 pt-4">
                  <h2 className="text-xs font-semibold text-slate-700">
                    Thresholds
                  </h2>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label
                        htmlFor="th-val"
                        className="block text-xs text-slate-600"
                      >
                        Value
                      </label>
                      <input
                        id="th-val"
                        type="text"
                        value={threshVal}
                        onChange={(e) => setThreshVal(e.target.value)}
                        className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="th-target"
                        className="block text-xs text-slate-600"
                      >
                        Target
                      </label>
                      <input
                        id="th-target"
                        type="text"
                        value={threshTarget}
                        onChange={(e) => setThreshTarget(e.target.value)}
                        className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="th-tol"
                        className="block text-xs text-slate-600"
                      >
                        Tolerance
                      </label>
                      <input
                        id="th-tol"
                        type="text"
                        value={threshTolerance}
                        onChange={(e) => setThreshTolerance(e.target.value)}
                        className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="th-min"
                        className="block text-xs text-slate-600"
                      >
                        Range Min
                      </label>
                      <input
                        id="th-min"
                        type="text"
                        value={threshMin}
                        onChange={(e) => setThreshMin(e.target.value)}
                        className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="th-max"
                        className="block text-xs text-slate-600"
                      >
                        Range Max
                      </label>
                      <input
                        id="th-max"
                        type="text"
                        value={threshMax}
                        onChange={(e) => setThreshMax(e.target.value)}
                        className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Right Column: Live Output Inspector */}
          <section className="space-y-6 lg:col-span-7">
            <div className="rounded-lg border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-6 py-4">
                <h2 className="text-sm font-semibold text-slate-900">
                  Live Return Values
                </h2>
              </div>

              {activeTab === 'formatting' && (
                <div className="divide-y divide-slate-100">
                  <OutputRow
                    fn="formatNumber"
                    output={formattedNumber}
                    detail={`locale: '${fmtLocale}', decimals: ${fmtDecimals}`}
                  />
                  <OutputRow
                    fn="formatCurrency"
                    output={formattedCurrency}
                    detail={`currency: '${fmtCurrency}', accounting: ${fmtAccounting}`}
                  />
                  <OutputRow
                    fn="formatPercentDelta (ratio)"
                    output={formattedDeltaRatio}
                    detail="inputFormat: 'ratio'"
                  />
                  <OutputRow
                    fn="formatPercentDelta (percent)"
                    output={formattedDeltaPercent}
                    detail="inputFormat: 'percent'"
                  />

                  <div className="px-6 py-4">
                    <div className="mb-3 text-xs font-semibold text-slate-700">
                      Cross-Locale Comparison
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b border-slate-200 text-xs text-slate-500">
                            <th className="py-2 pr-4 font-medium">Locale</th>
                            <th className="py-2 pr-4 font-medium text-right">
                              Number
                            </th>
                            <th className="py-2 pl-4 font-medium text-right">
                              Currency ({fmtCurrency})
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-mono text-xs tabular-nums">
                          {LOCALES.map((loc) => (
                            <tr key={loc}>
                              <td className="py-2.5 pr-4 font-sans font-medium text-slate-700">
                                {loc}
                              </td>
                              <td className="py-2.5 pr-4 text-right text-slate-900">
                                {formatNumber(numericVal, {
                                  locale: loc,
                                  decimals: fmtCompact ? undefined : fmtDecimals,
                                  maxDecimals: fmtCompact
                                    ? fmtDecimals
                                    : undefined,
                                  compact: fmtCompact,
                                  signDisplay: fmtSignDisplay,
                                  fallback: fmtFallback,
                                })}
                              </td>
                              <td className="py-2.5 pl-4 text-right text-slate-900">
                                {formatCurrency(numericVal, {
                                  locale: loc,
                                  currency: fmtCurrency,
                                  decimals: fmtCompact ? undefined : fmtDecimals,
                                  maxDecimals: fmtCompact
                                    ? fmtDecimals
                                    : undefined,
                                  compact: fmtCompact,
                                  accounting: fmtAccounting,
                                  signDisplay: fmtSignDisplay,
                                  fallback: fmtFallback,
                                })}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'parsing' && (
                <div className="divide-y divide-slate-100">
                  <OutputRow
                    fn="parseNumber"
                    output={
                      parsedResult === null ? 'null' : String(parsedResult)
                    }
                    detail={`typeof: ${parsedResult === null ? 'null' : typeof parsedResult} · Number.isNaN: false`}
                  />
                  <OutputRow
                    fn="parseClamped"
                    output={String(clampedResult)}
                    detail={`bounds: [${minBound}, ${maxBound}] · always finite`}
                  />
                  <OutputRow
                    fn="sanitizeNumericInput"
                    output={JSON.stringify(sanitizedField)}
                    detail="controlled input string"
                  />
                </div>
              )}

              {activeTab === 'math' && (
                <div className="divide-y divide-slate-100">
                  <OutputRow
                    fn="percentChange (ratio)"
                    output={pctRatio === null ? 'null' : String(pctRatio)}
                    detail={`formatted: ${formatPercentDelta(pctRatio)}`}
                  />
                  <OutputRow
                    fn="percentChange (percent)"
                    output={pctScaled === null ? 'null' : String(pctScaled)}
                    detail={`zeroBaseline: '${zeroBaseline}'`}
                  />
                  <OutputRow
                    fn="safeRatio"
                    output={
                      safeRatioVal === null ? 'null' : String(safeRatioVal)
                    }
                    detail={`formatRatio: ${formattedRatioVal}`}
                  />
                  <OutputRow
                    fn="roundTo"
                    output={
                      Number.isNaN(roundedOutput) ? 'NaN' : String(roundedOutput)
                    }
                    detail={`mode: '${roundingMode}', decimals: ${roundDecimals}`}
                  />
                  <OutputRow
                    fn="isWithinThreshold"
                    output={String(withinAbs)}
                    detail={`absolute: ${String(withinAbs)} · relative (${threshTolerance}%): ${String(withinRel)}`}
                  />
                  <OutputRow
                    fn="evaluateThreshold"
                    output={
                      thresholdEval
                        ? `${thresholdEval.status} (distance: ${thresholdEval.distance})`
                        : 'null'
                    }
                    detail={
                      thresholdEval
                        ? `within: ${String(thresholdEval.within)}`
                        : 'invalid bounds or input'
                    }
                  />
                </div>
              )}
            </div>

            {/* Copyable TypeScript Call Snippet */}
            <div className="rounded-lg border border-slate-200 bg-slate-900 text-slate-100">
              <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3">
                <span className="font-mono text-xs text-slate-400">
                  TypeScript Usage
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(activeTab, codeSnippet)}
                  className="inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
                >
                  {copiedKey === activeTab ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="overflow-x-auto p-5 font-mono text-xs leading-relaxed text-slate-100">
                <code>{codeSnippet}</code>
              </pre>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

function OutputRow({
  fn,
  output,
  detail,
}: {
  fn: string;
  output: string;
  detail: string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
      <div>
        <div className="font-mono text-sm font-medium text-slate-900">{fn}</div>
        <div className="mt-0.5 text-xs text-slate-500">{detail}</div>
      </div>
      <div className="font-mono text-base font-semibold tabular-nums text-blue-700">
        {output}
      </div>
    </div>
  );
}
