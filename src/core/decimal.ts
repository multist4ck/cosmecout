/**
 * Deterministic exact decimal arithmetic built on native BigInt rationals.
 * Eliminates IEEE-754 binary floating-point drift across all costing,
 * margin, percentage, and target-price calculations.
 */

export interface Rational {
  readonly num: bigint;
  readonly den: bigint;
}

function absBigInt(value: bigint): bigint {
  return value < 0n ? -value : value;
}

function gcdBigInt(a: bigint, b: bigint): bigint {
  let x = absBigInt(a);
  let y = absBigInt(b);
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

export function rational(num: bigint, den: bigint = 1n): Rational {
  if (den === 0n) {
    throw new RangeError('Division by zero in Rational');
  }
  if (num === 0n) {
    return { num: 0n, den: 1n };
  }
  const sign = den < 0n ? -1n : 1n;
  const n = num * sign;
  const d = absBigInt(den);
  const g = gcdBigInt(n, d);
  return { num: n / g, den: d / g };
}

export const ZERO: Rational = { num: 0n, den: 1n };
export const ONE: Rational = { num: 1n, den: 1n };
export const HUNDRED: Rational = { num: 100n, den: 1n };
export const THOUSAND: Rational = { num: 1000n, den: 1n };

export function add(a: Rational, b: Rational): Rational {
  return rational(a.num * b.den + b.num * a.den, a.den * b.den);
}

export function sub(a: Rational, b: Rational): Rational {
  return rational(a.num * b.den - b.num * a.den, a.den * b.den);
}

export function mul(a: Rational, b: Rational): Rational {
  return rational(a.num * b.num, a.den * b.den);
}

export function div(a: Rational, b: Rational): Rational {
  if (b.num === 0n) {
    throw new RangeError('Division by zero in Rational');
  }
  return rational(a.num * b.den, a.den * b.num);
}

export function cmp(a: Rational, b: Rational): -1 | 0 | 1 {
  const diff = a.num * b.den - b.num * a.den;
  if (diff < 0n) return -1;
  if (diff > 0n) return 1;
  return 0;
}

export function isZero(a: Rational): boolean {
  return a.num === 0n;
}

export function isPositive(a: Rational): boolean {
  return a.num > 0n;
}

export function isNegative(a: Rational): boolean {
  return a.num < 0n;
}

export function floorToBigInt(a: Rational): bigint {
  if (a.num >= 0n) {
    return a.num / a.den;
  }
  const q = a.num / a.den;
  const r = a.num % a.den;
  return r === 0n ? q : q - 1n;
}

function pow10(decimals: number): bigint {
  return 10n ** BigInt(decimals);
}

/**
 * Round half away from zero to a fixed number of decimal places.
 * Returns the scaled integer (value * 10^decimals).
 */
export function roundHalfUpScaled(a: Rational, decimals: number): bigint {
  const scale = pow10(decimals);
  const scaledNum = absBigInt(a.num) * scale;
  const q = scaledNum / a.den;
  const r = scaledNum % a.den;
  const roundedAbs = r * 2n >= a.den ? q + 1n : q;
  return a.num < 0n ? -roundedAbs : roundedAbs;
}

/**
 * Round upward (ceiling) to the next cent (or given decimal scale).
 * Exact multiples of 10^-decimals are kept unchanged.
 */
export function ceilScaled(a: Rational, decimals: number): bigint {
  const scale = pow10(decimals);
  const scaledNum = a.num * scale;
  if (scaledNum >= 0n) {
    const q = scaledNum / a.den;
    const r = scaledNum % a.den;
    return r === 0n ? q : q + 1n;
  }
  return scaledNum / a.den;
}

export function scaledToRational(scaled: bigint, decimals: number): Rational {
  return rational(scaled, pow10(decimals));
}

export interface ParsedDecimal {
  readonly kind: 'empty' | 'valid' | 'invalid';
  readonly value?: Rational;
  readonly decimalPlaces?: number;
  readonly reason?: string;
}

const STRICT_DECIMAL_RE = /^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/;
const STRICT_INTEGER_RE = /^[+-]?\d+$/;

/**
 * Strictly parse user decimal input accepting "." or "," as decimal separator.
 * Rejects ambiguous strings (e.g. multiple separators, letters, spaces inside,
 * scientific notation, NaN, Infinity).
 */
export function parseDecimalInput(raw: string): ParsedDecimal {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return { kind: 'empty' };
  }

  // Normalize non-breaking spaces only if user pasted formatted numbers? No—strictly reject ambiguous whitespace.
  if (!STRICT_DECIMAL_RE.test(trimmed)) {
    return {
      kind: 'invalid',
      reason: 'Saisissez un nombre valide (point ou virgule décimale).',
    };
  }

  const normalized = trimmed.replace(',', '.');
  const isNeg = normalized.startsWith('-');
  const unsigned = normalized.replace(/^[+-]/, '');
  const [intPart = '0', fracPart = ''] = unsigned.split('.');
  const digits = `${intPart}${fracPart}`.replace(/^0+(?=\d)/, '') || '0';
  const num = BigInt(digits) * (isNeg ? -1n : 1n);
  const den = pow10(fracPart.length);

  return {
    kind: 'valid',
    value: rational(num, den),
    decimalPlaces: fracPart.length,
  };
}

export interface ParsedInteger {
  readonly kind: 'empty' | 'valid' | 'invalid';
  readonly value?: bigint;
  readonly reason?: string;
}

export function parseIntegerInput(raw: string): ParsedInteger {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return { kind: 'empty' };
  }

  if (!STRICT_INTEGER_RE.test(trimmed)) {
    if (STRICT_DECIMAL_RE.test(trimmed)) {
      return {
        kind: 'invalid',
        reason: 'Saisissez un nombre entier (sans décimales).',
      };
    }
    return {
      kind: 'invalid',
      reason: 'Saisissez un nombre entier valide.',
    };
  }

  return {
    kind: 'valid',
    value: BigInt(trimmed),
  };
}

function addFrenchThousandsSeparator(intStr: string): string {
  return intStr.replace(/\B(?=(\d{3})+(?!\d))/g, '\u202F');
}

export function formatScaledFrench(
  scaled: bigint,
  decimals: number,
  options: { showPlus?: boolean; asciiMinus?: boolean; thousands?: boolean } = {},
): string {
  const { showPlus = false, asciiMinus = false, thousands = true } = options;
  const isNeg = scaled < 0n;
  const absScaled = absBigInt(scaled);
  const scale = pow10(decimals);
  const intPart = absScaled / scale;
  const fracPart = absScaled % scale;

  const rawInt = intPart.toString();
  const formattedInt = thousands ? addFrenchThousandsSeparator(rawInt) : rawInt;
  const sign = isNeg ? (asciiMinus ? '-' : '−') : showPlus && scaled > 0n ? '+' : '';

  if (decimals === 0) {
    return `${sign}${formattedInt}`;
  }

  const formattedFrac = fracPart.toString().padStart(decimals, '0');
  return `${sign}${formattedInt},${formattedFrac}`;
}

export function formatRationalFrench(
  value: Rational,
  decimals: number = 2,
  options: { showPlus?: boolean; asciiMinus?: boolean; thousands?: boolean; trimTrailingZeros?: boolean } = {},
): string {
  const scaled = roundHalfUpScaled(value, decimals);
  let out = formatScaledFrench(scaled, decimals, options);
  if (options.trimTrailingZeros && decimals > 0) {
    out = out.replace(/,0+$/, '').replace(/(,\d*?[1-9])0+$/, '$1');
  }
  return out;
}

export function formatIntegerFrench(
  value: bigint,
  options: { showPlus?: boolean; asciiMinus?: boolean; thousands?: boolean } = {},
): string {
  return formatScaledFrench(value, 0, options);
}
