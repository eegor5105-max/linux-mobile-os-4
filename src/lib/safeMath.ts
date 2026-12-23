/**
 * Safe recursive-descent arithmetic parser supporting +, -, *, /, %, parentheses,
 * decimals, and unary minus/plus without Function() or eval().
 */
export function evaluateMath(raw: string): number | null {
  const normalized = raw
    .replace(/,/g, '.')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/\s+/g, '');

  if (!normalized || !/^[0-9+\-*/().%]+$/.test(normalized)) {
    return null;
  }

  let pos = 0;

  function peek(): string {
    return normalized[pos] ?? '';
  }

  function parseExpression(): number {
    let left = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = normalized[pos++];
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parseFactor();
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const op = normalized[pos++];
      const right = parseFactor();
      if (op === '*') left *= right;
      else if (op === '/') {
        if (right === 0) return NaN;
        left /= right;
      } else {
        left %= right;
      }
    }
    return left;
  }

  function parseFactor(): number {
    if (peek() === '+') {
      pos++;
      return parseFactor();
    }
    if (peek() === '-') {
      pos++;
      return -parseFactor();
    }
    if (peek() === '(') {
      pos++;
      const val = parseExpression();
      if (peek() !== ')') return NaN;
      pos++;
      return val;
    }
    const start = pos;
    let hasDot = false;
    while (/[0-9.]/.test(peek())) {
      if (peek() === '.') {
        if (hasDot) return NaN;
        hasDot = true;
      }
      pos++;
    }
    if (pos === start) return NaN;
    return Number(normalized.slice(start, pos));
  }

  const result = parseExpression();
  if (pos !== normalized.length || !Number.isFinite(result)) {
    return null;
  }
  return parseFloat(result.toFixed(10));
}

export function looksLikeMathExpression(text: string): boolean {
  const cleaned = text
    .toLowerCase()
    .replace(/,/g, '.')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/[^0-9+\-*/().%\s]/g, '')
    .trim();

  if (!/[0-9]/.test(cleaned) || !/[+\-*/%]/.test(cleaned)) return false;
  const ratio = cleaned.replace(/\s+/g, '').length / Math.max(1, text.replace(/\s+/g, '').length);
  return ratio >= 0.72 && evaluateMath(cleaned) !== null;
}
