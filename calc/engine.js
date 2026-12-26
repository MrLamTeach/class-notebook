/* Maths engine: exact values (fractions, surds, multiples of pi), parser and number display.
   A "row" is an array of nodes: {t:'7'} is a token, {k:'frac',s:[row,row]} is a template with slots. */
const Engine = (() => {
class CalcError extends Error { constructor(kind, at) { super(kind); this.kind = kind; this.at = at; } }
const fail = (kind, at) => { throw new CalcError(kind, at); };
const MATH = 'Math ERROR', SYN = 'Syntax ERROR', ARG = 'Argument ERROR';

/* ---------- exact real values ---------- */
const babs = n => n < 0n ? -n : n;
const bgcd = (a, b) => { a = babs(a); b = babs(b); while (b) [a, b] = [b, a % b]; return a; };
const fr = (n, d = 1n) => { if (d < 0n) { n = -n; d = -d; } const g = bgcd(n, d) || 1n; return { n: n / g, d: d / g }; };
const LIM = 10n ** 110n;
const termNum = t => Number(t.c.n) / Number(t.c.d) * Math.sqrt(t.r) * Math.PI ** t.p;
// v = {x: number, e: [{c, r, p}] | null}; each term is c * sqrt(r) * pi^p
function fromTerms(ts) {
  const m = new Map();
  for (const t of ts) {
    const k = t.r + '|' + t.p, o = m.get(k);
    m.set(k, o ? { c: fr(o.c.n * t.c.d + t.c.n * o.c.d, o.c.d * t.c.d), r: t.r, p: t.p } : t);
  }
  const e = [...m.values()].filter(t => t.c.n !== 0n);
  const x = e.reduce((s, t) => s + termNum(t), 0);
  if (e.length > 4 || e.some(t => babs(t.c.n) > LIM || t.c.d > LIM)) return { x, e: null };
  return { x, e };
}
const rat = (n, d = 1n) => fromTerms([{ c: fr(BigInt(n), BigInt(d)), r: 1, p: 0 }]);
const flo = x => { if (!isFinite(x) || Math.abs(x) >= 1e100) fail(MATH); return { x: Math.abs(x) < 1e-99 ? 0 : x, e: Math.abs(x) < 1e-99 ? [] : null }; };
const ZERO = rat(0), ONE = rat(1);
const asRat = v => !v.e ? null : v.e.length === 0 ? fr(0n) : v.e.length === 1 && v.e[0].r === 1 && v.e[0].p === 0 ? v.e[0].c : null;
const asInt = v => { const q = asRat(v); if (q) return q.d === 1n ? q.n : null; return Number.isInteger(v.x) && Math.abs(v.x) < 1e15 ? BigInt(v.x) : null; };
// functions such as log give 2.9999999999999996; pull those back to the exact value
function snap(x) {
  flo(x);
  for (const d of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 16, 20, 24, 25]) {
    const n = Math.round(x * d);
    if (Math.abs(n) < 1e10 && n !== 0 && Math.abs(x * d - n) <= 2e-14 * Math.abs(n)) return rat(n, d);
  }
  return Math.abs(x) < 1e-15 ? ZERO : flo(x);
}
const chk = v => { if (!isFinite(v.x) || Math.abs(v.x) >= 1e100) fail(MATH); return v; };
const rneg = a => ({ x: -a.x || 0, e: a.e && a.e.map(t => ({ ...t, c: { n: -t.c.n, d: t.c.d } })) });
function radd(a, b) {
  if (a.e && b.e) return chk(fromTerms([...a.e, ...b.e]));
  let x = a.x + b.x;
  if (Math.abs(x) < 1e-14 * Math.max(Math.abs(a.x), Math.abs(b.x))) x = 0;
  return flo(x);
}
const igcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
function rmul(a, b) {
  if (a.e && b.e) {
    const ts = [];
    for (const s of a.e) for (const t of b.e) {
      const g = igcd(s.r, t.r);
      ts.push({ c: fr(s.c.n * t.c.n * BigInt(g), s.c.d * t.c.d), r: (s.r / g) * (t.r / g), p: s.p + t.p });
    }
    if (ts.every(t => t.r < 1e12)) return chk(fromTerms(ts));
  }
  return flo(a.x * b.x);
}
function rdiv(a, b) {
  if (b.x === 0) fail(MATH);
  if (a.e && b.e) {
    if (b.e.length === 1) {
      const t = b.e[0];
      return rmul(a, fromTerms([{ c: fr(t.c.d, t.c.n * BigInt(t.r)), r: t.r, p: -t.p }]));
    }
    if (b.e.length === 2 && b.e.every(t => t.p === 0)) {
      const conj = fromTerms([b.e[0], { ...b.e[1], c: { n: -b.e[1].c.n, d: b.e[1].c.d } }]);
      const den = rmul(b, conj);
      if (asRat(den) && den.x !== 0) return rdiv(rmul(a, conj), den);
    }
  }
  return flo(a.x / b.x);
}
const rsub = (a, b) => radd(a, rneg(b));
function isqrt(n) { if (n < 2n) return n; let x = BigInt(Math.floor(Math.sqrt(Number(n)))); while (x * x > n) x--; while ((x + 1n) * (x + 1n) <= n) x++; return x; }
function iroot(n, k) { // exact k-th root of a non-negative BigInt, or null
  if (n < 2n) return n;
  const g = Number(n) ** (1 / k); if (!isFinite(g) || g > 1e15) return k === 2 && n < 10n ** 60n ? (r => r * r === n ? r : null)(isqrt(n)) : null;
  for (let c = BigInt(Math.max(1, Math.round(g) - 1)), i = 0; i < 3; i++, c++) if (c ** BigInt(k) === n) return c;
  return null;
}
function rsqrt(a) {
  if (a.x < 0) fail(MATH);
  if (a.x === 0) return ZERO;
  if (a.e && a.e.length === 1 && a.e[0].r === 1 && a.e[0].p % 2 === 0) {
    const { c, p } = a.e[0], m = c.n * c.d, q = iroot(m, 2);
    if (q !== null) return fromTerms([{ c: fr(q, c.d), r: 1, p: p / 2 }]);
    if (m < 10n ** 12n) {
      let r = Number(m), out = 1;
      for (let i = 2; i * i * i <= r || i * i <= r && i < 10001; i++) while (r % (i * i) === 0) { r /= i * i; out *= i; }
      return fromTerms([{ c: fr(BigInt(out), c.d), r, p: p / 2 }]);
    }
  }
  return flo(Math.sqrt(a.x));
}
function rootN(n, a) {
  if (n === 0) fail(MATH);
  if (n < 0) return rdiv(ONE, rootN(-n, a));
  if (n === 1) return a;
  if (n === 2) return rsqrt(a);
  if (a.x < 0) { if (n % 2 === 0) fail(MATH); return rneg(rootN(n, rneg(a))); }
  const q = asRat(a);
  if (q) { const u = iroot(q.n, n), w = iroot(q.d, n); if (u !== null && w !== null) return rat(u, w); }
  return snap(a.x ** (1 / n));
}
function rpow(a, b) {
  const bi = asInt(b), bq = asRat(b);
  if (a.x === 0) { if (b.x <= 0) fail(MATH); return ZERO; }
  if (bi !== null) {
    const n = Number(bi), m = Math.abs(n);
    if (a.e && (a.e.length === 1 ? m <= 700 : m <= 12)) {
      if (Math.abs(a.x) ** m >= 1e100 && n > 0) fail(MATH);
      let r = ONE, s = a, k = m;
      if (Math.abs(a.x) ** m < 1e100 && Math.abs(a.x) ** m > 1e-100) {
        while (k) { if (k & 1) r = rmul(r, s); k >>= 1; if (k) s = Math.abs(s.x) < 1e50 ? rmul(s, s) : { x: s.x * s.x, e: null }; }
        return n < 0 ? rdiv(ONE, r) : r;
      }
    }
    return flo(a.x ** n);
  }
  if (bq && bq.d < 1000n && babs(bq.n) < 1000n) {
    if (a.x < 0 && bq.d % 2n === 0n) fail(MATH);
    const r = rootN(Number(bq.d), a);
    if (r.e || a.x < 0) return rpow(r, rat(bq.n));
  }
  if (a.x < 0) fail(MATH);
  return snap(a.x ** b.x);
}

/* ---------- trigonometry ---------- */
const S = (...t) => fromTerms(t.map(([n, d, r]) => ({ c: fr(BigInt(n), BigInt(d)), r, p: 0 })));
const SIN = { 0: ZERO, 15: S([1, 4, 6], [-1, 4, 2]), 30: rat(1, 2), 45: S([1, 2, 2]), 60: S([1, 2, 3]), 75: S([1, 4, 6], [1, 4, 2]), 90: ONE };
const TAN = { 0: ZERO, 15: S([2, 1, 1], [-1, 1, 3]), 30: S([1, 3, 3]), 45: ONE, 60: S([1, 1, 3]), 75: S([2, 1, 1], [1, 1, 3]) };
const PI = fromTerms([{ c: fr(1n), r: 1, p: 1 }]);
const PER = { D: rat(1), R: rdiv(PI, rat(180)), G: rat(10, 9) }; // one degree in each unit
const fromDeg = (v, u) => rmul(v, PER[u]);
const conv = (v, from, to) => from === to ? v : rmul(rdiv(v, PER[from]), PER[to]);
const sinDeg = d => d < 0 ? rneg(sinDeg(-d)) : d >= 360 ? sinDeg(d % 360) : d >= 180 ? rneg(sinDeg(d - 180)) : d > 90 ? SIN[180 - d] : SIN[d];
function trig(fn, v, u) {
  if (Math.abs(v.x) >= 9e9) fail(MATH);
  const q = asRat(rdiv(v, PER[u]));
  if (q && q.d === 1n && q.n % 15n === 0n) {
    const d = Number(((q.n % 360n) + 360n) % 360n);
    if (fn === 'sin') return sinDeg(d);
    if (fn === 'cos') return sinDeg((d + 90) % 360);
    const c = sinDeg((d + 90) % 360); if (c.x === 0) fail(MATH);
    return rdiv(sinDeg(d), c);
  }
  const rad = u === 'R' ? v.x : (v.x / PER[u].x % 360) * Math.PI / 180;
  return flo(Math[fn](rad));
}
function atrig(fn, v, u) {
  if (fn !== 'tan' && Math.abs(v.x) > 1) fail(MATH);
  const tab = fn === 'tan' ? TAN : SIN, ax = Math.abs(v.x);
  for (const k in tab) if (Math.abs(tab[k].x - ax) < 1e-14) {
    let d = Number(k); if (v.x < 0) d = -d; if (fn === 'cos') d = 90 - d;
    return fromDeg(rat(d), u);
  }
  const rad = fn === 'sin' ? Math.asin(v.x) : fn === 'cos' ? Math.acos(v.x) : Math.atan(v.x);
  return flo(u === 'R' ? rad : rad * 180 / Math.PI * PER[u].x);
}
function argOf(x, y, u) {
  if (x.x === 0 && y.x === 0) fail(MATH);
  if (x.x === 0) return fromDeg(rat(y.x > 0 ? 90 : -90), u);
  const b = atrig('tan', rdiv(y, x), u);
  return x.x > 0 ? b : radd(b, fromDeg(rat(y.x >= 0 ? 180 : -180), u));
}
function hyp(fn, v) {
  const x = v.x;
  if (fn === 'acosh' && x < 1 || fn === 'atanh' && Math.abs(x) >= 1) fail(MATH);
  return snap(Math[fn](x));
}
function log(v, base) {
  if (v.x <= 0) fail(MATH);
  if (base === 'e') return snap(Math.log(v.x));
  if (base === 10) return snap(Math.log10(v.x));
  if (base.x <= 0 || base.x === 1) fail(MATH);
  return snap(Math.log(v.x) / Math.log(base.x));
}
const needInt = v => { const n = asInt(v); if (n === null) fail(MATH); return n; };
function factorial(v) { const n = needInt(v); if (n < 0n || n > 69n) fail(MATH); let r = 1n; for (let i = 2n; i <= n; i++) r *= i; return rat(r); }
function perm(a, b, comb) {
  const n = needInt(a); let r = needInt(b);
  if (r < 0n || n < r || n >= 10n ** 10n) fail(MATH);
  if (comb && n - r < r) r = n - r;
  let v = 1n;
  for (let i = 0n; i < r; i++) { v = v * (n - i); if (comb) v /= (i + 1n); if (v >= 10n ** 100n) fail(MATH); }
  return rat(v);
}

/* ---------- complex numbers and vectors sit on top of the real ones ---------- */
const cx = (re, im) => im.x === 0 ? re : { x: re.x, e: re.e, im };
const re = v => v.im ? { x: v.x, e: v.e } : v, im = v => v.im || ZERO;
const real = v => { if (v.im || v.vec) fail(MATH); return v; };
const neg = a => a.vec ? { vec: a.vec.map(rneg) } : a.im ? cx(rneg(re(a)), rneg(a.im)) : { ...rneg(a), dms: a.dms };
function add(a, b) {
  if (a.vec || b.vec) { if (!a.vec || !b.vec) fail(MATH); if (a.vec.length !== b.vec.length) fail('Dimension ERROR'); return { vec: a.vec.map((v, i) => radd(v, b.vec[i])) }; }
  if (a.im || b.im) return cx(radd(re(a), re(b)), radd(im(a), im(b)));
  return { ...radd(a, b), dms: a.dms || b.dms };
}
const sub = (a, b) => add(a, neg(b));
function mul(a, b) {
  if (a.vec && b.vec) {
    if (a.vec.length !== b.vec.length) fail('Dimension ERROR');
    const [p, q, r = ZERO] = a.vec, [s, t, w = ZERO] = b.vec;
    return { vec: [rsub(rmul(q, w), rmul(r, t)), rsub(rmul(r, s), rmul(p, w)), rsub(rmul(p, t), rmul(q, s))] };
  }
  if (a.vec) return { vec: a.vec.map(v => rmul(v, real(b))) };
  if (b.vec) return mul(b, a);
  if (a.im || b.im) return cx(rsub(rmul(re(a), re(b)), rmul(im(a), im(b))), radd(rmul(re(a), im(b)), rmul(im(a), re(b))));
  return { ...rmul(a, b), dms: !a.dms !== !b.dms };
}
function div(a, b) {
  if (b.vec) fail(MATH);
  if (a.vec) return { vec: a.vec.map(v => rdiv(v, real(b))) };
  if (b.im) { const m = radd(rmul(re(b), re(b)), rmul(b.im, b.im)); return div(mul(a, cx(re(b), rneg(b.im))), m); }
  if (a.im) return cx(rdiv(re(a), b), rdiv(a.im, b));
  return { ...rdiv(a, b), dms: a.dms && !b.dms };
}
const dot = (a, b) => { if (!a.vec || !b.vec) fail(MATH); if (a.vec.length !== b.vec.length) fail('Dimension ERROR'); return a.vec.reduce((s, v, i) => radd(s, rmul(v, b.vec[i])), ZERO); };
const abs = v => v.vec ? rsqrt(dot(v, v)) : v.im ? rsqrt(radd(rmul(re(v), re(v)), rmul(v.im, v.im))) : v.x < 0 ? { ...rneg(v), dms: v.dms } : v;
function pow(a, b) {
  if (a.vec) { if (asInt(b) === 2n) return dot(a, a); if (asInt(b) === 3n) return mul(a, dot(a, a)); fail(MATH); }
  real(b);
  if (!a.im) return rpow(a, b);
  const n = asInt(b); if (n === null || babs(n) > 60n) fail(MATH);
  let r = ONE; for (let i = 0n; i < babs(n); i++) r = mul(r, a);
  return n < 0n ? div(ONE, r) : r;
}

/* ---------- parser ---------- */
const FN1 = {
  'sin(': (v, c) => trig('sin', v, c.set.unit), 'cos(': (v, c) => trig('cos', v, c.set.unit), 'tan(': (v, c) => trig('tan', v, c.set.unit),
  'asin(': (v, c) => atrig('sin', v, c.set.unit), 'acos(': (v, c) => atrig('cos', v, c.set.unit), 'atan(': (v, c) => atrig('tan', v, c.set.unit),
  'sinh(': v => hyp('sinh', v), 'cosh(': v => hyp('cosh', v), 'tanh(': v => hyp('tanh', v),
  'asinh(': v => hyp('asinh', v), 'acosh(': v => hyp('acosh', v), 'atanh(': v => hyp('atanh', v),
  'log(': v => log(v, 10), 'ln(': v => log(v, 'e'), '√(': (v, c) => sqrtC(v, c), '∛(': v => rootN(3, v),
  '10^(': v => rpow(rat(10), v), 'e^(': v => snap(Math.exp(v.x)), 'Rnd(': (v, c) => rnd(v, c.set)
};
const FNA = { 'abs(': abs, 'Arg(': (v, c) => argOf(re(v), im(v), c.set.unit), 'Conj(': v => cx(re(v), rneg(im(v))), 'Re(': re, 'Im(': im,
  'UnitV(': v => { if (!v.vec) fail(MATH); return div(v, abs(v)); } };
const FN2 = {
  'log2(': (a, b) => log(b, a),
  'GCD(': (a, b) => rat(bgcd(needInt(a), needInt(b))),
  'LCM(': (a, b) => { const p = needInt(a), q = needInt(b); return p && q ? rat(babs(p * q) / bgcd(p, q)) : ZERO; },
  'RanInt(': (a, b, c) => { const p = Number(needInt(a)), q = Number(needInt(b)); if (p >= q) fail(ARG); return rat(p + Math.floor(c.rand() * (q - p + 1))); },
  'Pol(': (a, b, c) => { const r = rsqrt(radd(rmul(a, a), rmul(b, b))), t = argOf(a, b, c.set.unit); return { ...r, pair: ['r', r, 'θ', t] }; },
  'Rec(': (r, t, c) => { if (r.x < 0) fail(MATH); const x = rmul(r, trig('cos', t, c.set.unit)), y = rmul(r, trig('sin', t, c.set.unit)); return { ...x, pair: ['X', x, 'Y', y] }; }
};
const sqrtC = (v, c) => { real(v); return v.x < 0 && c.app === 'complex' ? cx(ZERO, rsqrt(rneg(v))) : rsqrt(v); };
const RELS = ['=', '≠', '>', '<', '≥', '≤'], VARS = ['A', 'B', 'C', 'D', 'E', 'F', 'M', 'X', 'Y', 'Z'];
const isDigit = n => !!n && n.t !== undefined && /^[0-9.]$/.test(n.t);

function parse(row, ctx) {
  let i = 0;
  const cur = () => row[i], tok = () => row[i] && row[i].t, is = t => tok() === t;
  const bad = (k = SYN) => fail(k, { row, i });
  const at = f => { const p = i; try { return f(); } catch (e) { if (e instanceof CalcError && !e.at) e.at = { row, i: p }; throw e; } };
  const slot = r => { if (!r.length) fail(SYN, { row: r, i: 0 }); return parse(r, ctx); };
  function expr() {
    let a = term();
    while (is('+') || is('-')) { const o = tok(); i++; const b = term(); a = at(() => o === '+' ? add(a, b) : sub(a, b)); }
    return a;
  }
  function term() {
    let a = pc();
    while (is('×') || is('÷') || is('•')) { const o = tok(); i++; const p = i, b = pc(); a = wrap(p, () => o === '×' ? mul(a, b) : o === '÷' ? div(a, b) : dot(a, b)); }
    return a;
  }
  function pc() {
    let a = implied();
    while (is('P') || is('C#') || is('∠')) {
      const o = tok(); i++; const b = implied();
      a = at(() => o === '∠' ? cx(rmul(real(a), trig('cos', b, ctx.set.unit)), rmul(a, trig('sin', b, ctx.set.unit))) : perm(real(a), real(b), o === 'C#'));
    }
    return a;
  }
  const starts = () => { const n = cur(); if (!n) return false; if (n.k) return !['pow', 'rec'].includes(n.k); return isDigit(n) || n.t === '(' || /\($/.test(n.t) && n.t !== '^(' && n.t !== 'xroot(' || VARS.includes(n.t) || ['π', 'e', 'Ans', 'PreAns', 'Ran#', 'i', 'VctA', 'VctB', 'VctC'].includes(n.t) || n.t.startsWith('s:'); };
  function implied() {
    let a = est();
    while (starts()) { const b = est(); a = at(() => mul(a, b)); }
    return a;
  }
  function est() {
    let a = negated();
    while (tok() && tok().startsWith('hat')) { const o = tok(); a = at(() => { if (!ctx.stat) fail(SYN); return ctx.stat.estimate(o, a.x); }); i++; }
    return a;
  }
  function negated() { if (is('neg') || is('-')) { i++; return neg(negated()); } return lineFrac(); }
  function lineFrac() {
    const a = post(); if (!is('⌟')) return a;
    ctx.usedFrac = true; i++; const b = post();
    if (!is('⌟')) return at(() => div(a, b));
    i++; const c = post(); return at(() => mixed(a, b, c));
  }
  const mixed = (w, n, d) => { const f = div(n, d); return w.x < 0 ? sub(w, f) : add(w, f); };
  function post() {
    let a = prim();
    for (;;) {
      const n = cur(); if (!n) return a;
      if (n.k === 'pow') { a = at(() => pow(a, slot(n.s[0]))); i++; continue; }
      if (n.k) return a;
      switch (n.t) {
        case '²': a = at(() => pow(a, rat(2))); break;
        case '³': a = at(() => pow(a, rat(3))); break;
        case '⁻¹': a = at(() => div(ONE, a)); break;
        case '!': a = at(() => factorial(real(a))); break;
        case '%': a = div(a, rat(100)); break;
        case 'uD': case 'uR': case 'uG': a = conv(real(a), n.t[1], ctx.set.unit); break;
        case '^(': { i++; const b = expr(); close(); a = at(() => pow(a, b)); continue; }
        case 'xroot(': { i++; const b = expr(); close(); a = at(() => rootAny(a, b)); continue; }
        case '°': {
          let k = 60n; i++;
          while (isDigit(cur()) && k <= 3600n) { const m = number(); if (!is('°')) bad(); i++; a = add(a, rdiv(m, rat(k))); k *= 60n; }
          a = { ...real(a), dms: true }; continue;
        }
        default: return a;
      }
      i++;
    }
  }
  const rootAny = (n, a) => { const k = asInt(real(n)); return k !== null && babs(k) < 1000n ? rootN(Number(k), real(a)) : rpow(real(a), rdiv(ONE, n)); };
  function number() {
    let s = ''; while (isDigit(cur())) { s += tok(); i++; }
    if ((s.match(/\./g) || []).length > 1) { i--; bad(); }
    if (s === '.') s = '0';
    if (s.includes('.')) ctx.usedDec = true;
    let [a, b = ''] = s.split('.'); let v = rat(BigInt((a || '0') + b), 10n ** BigInt(b.length));
    if (cur() && cur().k === 'rec') {
      const r = cur().s[0].map(n => n.t).join(''); if (!/^\d+$/.test(r)) bad();
      v = radd(v, rat(BigInt(r), (10n ** BigInt(r.length) - 1n) * 10n ** BigInt(b.length))); i++;
    }
    if (is('E')) {
      i++; let sg = 1; while (is('neg') || is('-') || is('+')) { if (!is('+')) sg = -sg; i++; }
      let d = ''; while (isDigit(cur())) { d += tok(); i++; } if (!/^\d{1,3}$/.test(d)) bad();
      const p = 10n ** BigInt(d); if (d > 99) { fail(MATH); } ctx.usedDec = true;
      v = rmul(v, sg > 0 ? rat(p) : rat(1n, p));
    }
    return v;
  }
  function close() { if (is(')')) i++; else if (i < row.length) bad(); }
  function prim() {
    const n = cur(); if (!n) bad();
    if (n.k) {
      const s = n.s;
      const v = at(() => {
        switch (n.k) {
          case 'frac': ctx.usedFrac = true; { const a = slot(s[0]), b = slot(s[1]); return div(a, b); }
          case 'mixed': ctx.usedFrac = true; return mixed(slot(s[0]), slot(s[1]), slot(s[2]));
          case 'sqrt': return sqrtC(slot(s[0]), ctx);
          case 'cbrt': return rootN(3, real(slot(s[0])));
          case 'xroot': return rootAny(slot(s[0]), slot(s[1]));
          case 'abs': return abs(slot(s[0]));
          case 'logb': return log(real(slot(s[1])), real(slot(s[0])));
          case 'sum': case 'prod': {
            const a = Number(needInt(slot(s[1]))), b = Number(needInt(slot(s[2]))); if (a > b) fail(ARG); if (b - a > 20000) fail(MATH);
            let r = n.k === 'sum' ? ZERO : ONE; const keep = ctx.vars.X;
            try { for (let k = a; k <= b; k++) { ctx.vars.X = rat(k); const f = slot(s[0]); r = n.k === 'sum' ? add(r, f) : mul(r, f); } } finally { ctx.vars.X = keep; }
            return r;
          }
        }
        fail(SYN);
      });
      i++; return v;
    }
    const t = n.t;
    if (isDigit(n)) return number();
    if (t === '(') { i++; const v = expr(); close(); return v; }
    if (FN1[t]) { const p = i; i++; const v = expr(); close(); return wrap(p, () => { if (v.im && t === '√(') fail(MATH); return FN1[t](real(v), ctx); }); }
    if (FNA[t]) { const p = i; i++; const v = expr(); close(); return wrap(p, () => FNA[t](v, ctx)); }
    if (FN2[t]) { const p = i; i++; const a = expr(); if (!is(',')) bad(); i++; const b = expr(); close(); return wrap(p, () => FN2[t](real(a), real(b), ctx)); }
    if (t === 'Angle(') { const p = i; i++; const a = expr(); if (!is(',')) bad(); i++; const b = expr(); close(); return wrap(p, () => atrig('cos', rdiv(dot(a, b), rmul(abs(a), abs(b))), ctx.set.unit)); }
    if (t === 'f(' || t === 'g(') {
      const p = i; i++; const v = expr(); close(); const def = ctx.fn && ctx.fn[t[0]];
      return wrap(p, () => { if (!def || !def.length) fail('Not Defined'); if ((ctx.depth = (ctx.depth || 0) + 1) > 8) { ctx.depth = 0; fail('Circular ERROR'); } const keep = ctx.vars.X; ctx.vars.X = v; try { return parse(def, ctx); } finally { ctx.vars.X = keep; ctx.depth--; } });
    }
    i++;
    if (VARS.includes(t)) return ctx.vars[t] || ZERO;
    switch (t) {
      case 'π': return PI;
      case 'e': return flo(Math.E);
      case 'i': return cx(ZERO, ONE);
      case 'Ans': return strip(ctx.ans);
      case 'PreAns': return strip(ctx.preans);
      case 'Ran#': return rat(Math.floor(ctx.rand() * 1000), 1000);
      case 'VctA': case 'VctB': case 'VctC': { const v = ctx.vct && ctx.vct[t[3]]; if (!v) { i--; bad('Dimension ERROR'); } return { vec: v }; }
    }
    if (t.startsWith('s:')) { i--; const v = at(() => { if (!ctx.stat) fail(SYN); return ctx.stat.get(t.slice(2)); }); i++; return v; }
    i--; bad();
  }
  const wrap = (p, f) => { try { return f(); } catch (e) { if (e instanceof CalcError && !e.at) e.at = { row, i: p }; throw e; } };
  const strip = v => { if (!v) return ZERO; const { pair, ...o } = v; return o; };
  if (!row.length) bad();
  const v = expr();
  if (i < row.length) bad();
  return v;
}
function evaluate(row, ctx) { ctx.usedFrac = ctx.usedDec = false; ctx.depth = 0; const v = parse(row, ctx); if (v.pair) { ctx.vars.X = v.pair[1]; ctx.vars.Y = v.pair[3]; } return v; }
function verify(row, ctx) {
  let depth = 0, part = [], parts = [], ops = [];
  row.forEach((n, i) => {
    if (n.t && RELS.includes(n.t)) { if (depth) fail(SYN, { row, i }); parts.push(part); part = []; ops.push(n.t); return; }
    if (n.t === ')') depth--; else if (n.t && n.t.endsWith('(')) depth++;
    part.push(n);
  });
  parts.push(part);
  if (!ops.length || parts.some(p => !p.length)) fail(SYN, { row, i: row.length });
  const fam = o => o === '=' ? 0 : '>≥'.includes(o) ? 1 : '<≤'.includes(o) ? 2 : 3, fams = [...new Set(ops.map(fam))];
  if (fams.includes(1) && fams.includes(2) || fams.includes(3) && (fams.includes(1) || fams.includes(2))) fail(SYN, { row, i: 0 });
  const vs = parts.map(p => real(parse(p, ctx)));
  return ops.every((o, i) => {
    const d = rsub(vs[i], vs[i + 1]), eq = d.x === 0 || Math.abs(d.x) < 1e-13 * Math.max(Math.abs(vs[i].x), Math.abs(vs[i + 1].x)), s = eq ? 0 : d.x;
    return { '=': s === 0, '≠': s !== 0, '>': s > 0, '<': s < 0, '≥': s >= 0, '≤': s <= 0 }[o];
  });
}

/* ---------- number display ---------- */
// round a number half-up on its 15-digit decimal form, so 1.005 to 2 places gives 1.01
function digits(x) { const [m, e] = Math.abs(x).toExponential(14).split('e'); return { d: m.replace('.', ''), e: +e }; }
function roundSig(x, n) {
  let { d, e } = digits(x);
  if (n < 0) return { d: '0', e: 0 };
  if (n < 15) { let k = BigInt(d.slice(0, n) || '0'); if (d[n] >= '5') k++; let s = k.toString(); if (n === 0) return k ? { d: '1', e: e + 1 } : { d: '0', e: 0 }; if (s.length > n) { s = s.slice(0, n); e++; } d = s.padStart(n, '0'); }
  return { d, e };
}
const plain = (d, e) => e < 0 ? '0.' + '0'.repeat(-e - 1) + d : d.length > e + 1 ? d.slice(0, e + 1) + '.' + d.slice(e + 1) : d.padEnd(e + 1, '0');
const trim0 = s => s.includes('.') ? s.replace(/\.?0+$/, '') : s;
function dec(x, set) { // -> {m: digits, e: exponent or null}
  const [mode, k] = set.num, sg = x < 0 ? '-' : '', a = Math.abs(x);
  if (mode === 'Fix' && a < 1e10) {
    const n = a === 0 ? -1 : digits(a).e + 1 + k, r = roundSig(a, Math.min(n, 15));
    if (r.d === '0' && r.e === 0) return { m: k ? '0.' + '0'.repeat(k) : '0', e: null };
    let s = plain(r.d, r.e), [p, q = ''] = s.split('.'); q = q.padEnd(k, '0').slice(0, k);
    return { m: sg + p + (k ? '.' + q : ''), e: null };
  }
  if (mode === 'Sci') { const n = k || 10; if (a === 0) return { m: n > 1 ? '0.' + '0'.repeat(n - 1) : '0', e: 0 }; const r = roundSig(a, n); return { m: sg + plain(r.d, 0), e: r.e }; }
  if (a === 0) return { m: '0', e: null };
  const r = roundSig(a, 10), lo = mode === 'Norm' && k === 1 ? 1e-2 : 1e-9;
  if (r.e >= 10 || a < lo) return { m: sg + trim0(plain(r.d, 0)), e: r.e };
  const c = r.e < 0 ? roundSig(a, Math.min(10, 12 + r.e)) : r;
  return { m: sg + trim0(plain(c.d, c.e)), e: null };
}
function rnd(v, set) {
  const s = dec(v.x, set.num[0] === 'Norm' ? { num: ['Sci', 0] } : set), [a, b = ''] = s.m.split('.');
  return rat(BigInt(a.replace('-', '') + b) * (v.x < 0 ? -1n : 1n) * 10n ** BigInt(Math.max(0, s.e || 0)), 10n ** BigInt(b.length + Math.max(0, -(s.e || 0))));
}
const T = s => ({ raw: String(s) }), group = (s, set) => set.sep ? s.replace(/\d+/, m => m.replace(/\B(?=(\d{3})+$)/g, '\u2009')) : s;
const mark = (s, set) => set.comma ? s.replace('.', ',') : s;
function decRow(x, set) { const r = dec(x, set), a = T(mark(group(r.m, set), set)); return r.e === null ? [a] : [a, T('×10'), { k: 'pow', s: [[T(r.e)]] }]; }
const big = (n, set) => T(group(n.toString(), set)), len = n => babs(n).toString().length;
function fracRow(q, set, mix) {
  const s = q.n < 0n ? [T('-')] : [], n = babs(q.n);
  if (q.d === 1n) return null;
  if (mix && n > q.d) {
    const w = n / q.d, r = n % q.d; if (len(w) + len(r) + len(q.d) + 2 > 10) return null;
    return set.line ? [T((q.n < 0n ? '-' : '') + `${w}⌟${r}⌟${q.d}`)] : [...s, { k: 'mixed', s: [[big(w, set)], [big(r, set)], [big(q.d, set)]] }];
  }
  if (len(n) + len(q.d) + 1 > 10) return null;
  return set.line ? [T(`${q.n}⌟${q.d}`)] : [...s, { k: 'frac', s: [[big(n, set)], [big(q.d, set)]] }];
}
// exact form of a real value, or null when the calculator would fall back to a decimal
function exactRow(v, set, mix, surd = true) {
  if (!v.e || !v.e.length) return null;
  const q = asRat(v); if (q) return fracRow(q, set, mix);
  if (!surd) return null;
  if (v.e.length === 1 && v.e[0].r === 1 && v.e[0].p === 1) {
    const c = v.e[0].c; if (len(c.n) + len(c.d) > 9) return null;
    if (c.d === 1n) return [T(c.n === 1n ? 'π' : c.n === -1n ? '-π' : group(c.n.toString(), set) + 'π')];
    return [...fracRow(c, set, false), T('π')];
  }
  if (v.e.length > 2 || v.e.some(t => t.p || t.r >= 1000)) return null;
  const L = v.e.reduce((l, t) => l * t.c.d / bgcd(l, t.c.d), 1n);
  const ts = v.e.map(t => ({ n: t.c.n * L / t.c.d, r: t.r })).sort((a, b) => (b.n > 0n) - (a.n > 0n) || a.r - b.r);
  if (L >= 100n || ts.some(t => babs(t.n) >= 100n)) return null;
  const top = [];
  ts.forEach((t, i) => {
    const a = babs(t.n); let s = t.n < 0n ? '-' : i ? '+' : '';
    if (t.r === 1 || a !== 1n) s += a;
    if (s) top.push(T(s)); if (t.r !== 1) top.push({ k: 'sqrt', s: [[T(t.r)]] });
  });
  if (L === 1n) return top;
  const lead = ts.length === 1 && ts[0].n < 0n;
  if (lead) { const m = top[0].raw.slice(1); if (m) top[0] = T(m); else top.shift(); }
  return [...(lead ? [T('-')] : []), { k: 'frac', s: [top, [T(L)]] }];
}
function dmsRow(x, set) {
  const sg = x < 0 ? '-' : ''; let h = Math.round(Math.abs(x) * 360000 * 1e4) / 1e4; h = Math.floor(h + 0.5);
  if (h >= 360000 * 1e7) return decRow(x, set);
  const s = (h % 6000) / 100; h = Math.floor(h / 6000);
  return [T(`${sg}${Math.floor(h / 60)}°${h % 60}'${s}"`)];
}
function engRow(x, shift, set) {
  if (x === 0) return decRow(0, set);
  const e = 3 * Math.floor(digits(x).e / 3) - 3 * shift, m = x / 10 ** e;
  if (Math.abs(m) >= 1e10 || Math.abs(m) < 1e-9) return null;
  return [T(mark(group(dec(+m.toPrecision(15), set.num[0] === 'Sci' ? { num: ['Norm', 2] } : set).m, set), set)), T('×10'), { k: 'pow', s: [[T(e)]] }];
}
function sciRow(x, set) {
  const keep = set.num[0] === 'Sci', r = dec(x, keep ? set : { num: ['Sci', 10] });
  return [T(mark(keep ? r.m : trim0(r.m), set)), T('×10'), { k: 'pow', s: [[T(r.e)]] }];
}
function primeRow(v) {
  let n = asInt(v); if (n === null || n < 2n || n >= 10n ** 10n) return null;
  n = Number(n); const out = [];
  const put = (p, k) => { if (out.length) out.push(T('×')); out.push(T(p)); if (k > 1) out.push({ k: 'pow', s: [[T(k)]] }); };
  for (let p = 2; p < 1000 && p * p <= n; p++) { let k = 0; while (n % p === 0) { n /= p; k++; } if (k) put(p, k); }
  if (n > 1) put(n < 1000 ? n : `(${n})`, 1);
  return out;
}
function recurInfo(v) {
  const q = asRat(v); if (!q || q.d === 1n) return null;
  let d = q.d, pre = 0; while (d % 10n === 0n || d % 2n === 0n || d % 5n === 0n) { d /= d % 10n === 0n ? 10n : d % 2n === 0n ? 2n : 5n; pre++; }
  if (d === 1n) return null;
  let r = 10n % d, per = 1; while (r !== 1n) { r = r * 10n % d; if (++per > 11) return null; }
  if (len(q.n / q.d) + pre + per > 12) return null;
  const n = babs(q.n), w = n / q.d; let s = '', rem = n % q.d; for (let i = 0; i < pre + per; i++) { rem *= 10n; s += rem / q.d; rem %= q.d; }
  return [T(`${q.n < 0n ? '-' : ''}${w}.${s.slice(0, pre)}`), { k: 'rec', s: [[T(s.slice(pre))]] }];
}
// opt: {fmt, set, surd, polar}
function show(v, o) {
  const set = o.set, mix = o.fmt === 'mixed' || o.fmt !== 'imp' && set.mixed;
  const one = r => (o.fmt === 'dec' ? null : exactRow(r, set, mix, o.surd !== false)) || decRow(r.x, set);
  if (v.vec) return { vec: v.vec.map(r => one(r)) };
  if (v.pair) return { pair: [v.pair[0], one(v.pair[1]), v.pair[2], one(v.pair[3])] };
  if (v.im || o.fmt === 'polar' && v.x !== 0) {
    if (o.fmt === 'polar' || o.fmt !== 'rect' && set.polar) return [...one(abs(v)), T('∠'), ...one(argOf(re(v), im(v), set.unit))];
    const a = v.x === 0 ? [] : one(re(v)), m = v.im, s = m.x < 0 ? '-' : a.length ? '+' : '', b = one(abs(m));
    return [...a, ...(s ? [T(s)] : []), ...(b.length === 1 && b[0].raw === '1' ? [] : b), T('i')];
  }
  if (o.fmt === 'dms' || o.fmt === 'std' && v.dms) return dmsRow(v.x, set);
  if (o.fmt === 'eng') return engRow(v.x, o.eng || 0, set) || decRow(v.x, set);
  if (o.fmt === 'sci') return sciRow(v.x, set);
  if (o.fmt === 'prime') return primeRow(v) || one(v);
  if (o.fmt === 'recur') return recurInfo(v) || one(v);
  return one(v);
}

/* ---------- statistics ---------- */
function stats(data, type) { // data: [{x,y,f}], type 0 = one variable, 1..7 = regressions
  const d = data.filter(r => r.f > 0), n = d.reduce((s, r) => s + r.f, 0), sum = f => d.reduce((s, r) => s + r.f * f(r), 0);
  const need = k => { if (n < k) fail(MATH); };
  const v = {}, clean = x => +x.toPrecision(15);
  v.n = n; v.Sx = sum(r => r.x); v.Sx2 = sum(r => r.x * r.x);
  const mx = v.Sx / n, qx = sum(r => (r.x - mx) ** 2); v.mx = mx; v.vx = qx / n; v.ox = Math.sqrt(qx / n); v.ux = n > 1 ? qx / (n - 1) : NaN; v.sx = Math.sqrt(v.ux);
  const order = [...d].sort((a, b) => a.x - b.x); v.minX = order.length ? order[0].x : NaN; v.maxX = order.length ? order[order.length - 1].x : NaN;
  const nth = k => { let c = 0; for (const r of order) { c += r.f; if (k < c) return r.x; } }, med = (a, m) => m % 2 ? nth(a + (m - 1) / 2) : (nth(a + m / 2 - 1) + nth(a + m / 2)) / 2;
  if (n && d.every(r => Number.isInteger(r.f))) { const h = Math.floor(n / 2); v.med = med(0, n); v.Q1 = h ? med(0, h) : v.med; v.Q3 = h ? med(n - h, h) : v.med; }
  if (type) {
    v.Sy = sum(r => r.y); v.Sy2 = sum(r => r.y * r.y); v.Sxy = sum(r => r.x * r.y); v.Sx3 = sum(r => r.x ** 3); v.Sx2y = sum(r => r.x * r.x * r.y); v.Sx4 = sum(r => r.x ** 4);
    const my = v.Sy / n, qy = sum(r => (r.y - my) ** 2); v.my = my; v.vy = qy / n; v.oy = Math.sqrt(qy / n); v.uy = n > 1 ? qy / (n - 1) : NaN; v.sy = Math.sqrt(v.uy);
    v.minY = Math.min(...d.map(r => r.y)); v.maxY = Math.max(...d.map(r => r.y));
    const tx = { 3: r => Math.log(r.x), 6: r => Math.log(r.x), 7: r => 1 / r.x }[type] || (r => r.x), ty = [4, 5, 6].includes(type) ? r => Math.log(r.y) : r => r.y;
    const ax = sum(tx) / n, ay = sum(ty) / n, sxx = sum(r => (tx(r) - ax) ** 2), sxy = sum(r => (tx(r) - ax) * (ty(r) - ay)), syy = sum(r => (ty(r) - ay) ** 2);
    if (type === 2) {
      const u3 = sum(r => (r.x - mx) * r.x * r.x), u4 = sum(r => (r.x * r.x - v.Sx2 / n) ** 2), w2 = sum(r => (r.x * r.x - v.Sx2 / n) * (r.y - my));
      const D = sxx * u4 - u3 * u3; v.C = (w2 * sxx - sxy * u3) / D; v.B = (sxy * u4 - w2 * u3) / D; v.A = my - v.B * mx - v.C * v.Sx2 / n;
    } else {
      const b = sxy / sxx, a = ay - b * ax; v.r = sxy / Math.sqrt(sxx * syy);
      v.A = [4, 5, 6].includes(type) ? Math.exp(a) : a; v.B = type === 5 ? Math.exp(b) : b;
    }
  }
  return {
    raw: v,
    get(k) { need(1); const x = v[k]; if (x === undefined || !isFinite(x)) fail(MATH); const c = clean(x); return Number.isInteger(c) && Math.abs(c) < 1e15 ? rat(c) : flo(c); },
    estimate(o, q) {
      need(2); const { A, B, C } = v; let z;
      if (o === 'hatY') z = [0, () => A + B * q, () => A + B * q + C * q * q, () => A + B * Math.log(q), () => A * Math.exp(B * q), () => A * B ** q, () => A * q ** B, () => A + B / q][type]();
      else if (type === 2) { const D = Math.sqrt(B * B - 4 * C * (A - q)); z = (-B + (o === 'hatX2' ? -D : D)) / (2 * C); }
      else z = [0, () => (q - A) / B, 0, () => Math.exp((q - A) / B), () => Math.log(q / A) / B, () => Math.log(q / A) / Math.log(B), () => (q / A) ** (1 / B), () => B / (q - A)][type]();
      if (!isFinite(z)) fail(MATH); return flo(clean(z));
    }
  };
}
/* ---------- distributions ---------- */
const npdf = z => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
function ncdf(z) { // upper-tail continued fraction beyond 3, series inside
  if (z < 0) return 1 - ncdf(-z); return 1 - ntail(z);
}
function ntail(z) {
  if (z < 0) return 1 - ntail(-z);
  if (z > 3) { let f = 0; for (let k = 200; k > 0; k--) f = k / (z + f); return npdf(z) / (z + f); }
  let s = z, t = z; for (let k = 1; k < 200; k++) { t *= z * z / (2 * k + 1); s += t; if (t < 1e-18) break; } return 0.5 - npdf(z) * s;
}
const dist = {
  npdf: (x, m, s) => { if (s <= 0) fail(MATH); return flo(npdf((x - m) / s) / s); },
  ncdf: (a, b, m, s) => { if (s <= 0) fail(MATH); const p = (a - m) / s, q = (b - m) / s; return flo(p > 0 ? ntail(p) - ntail(q) : q < 0 ? ntail(-q) - ntail(-p) : 1 - ntail(-p) - ntail(q)); },
  inv: (p, m, s) => { if (s <= 0 || p <= 0 || p >= 1) fail(ARG); let a = -40, b = 40; for (let i = 0; i < 200; i++) { const c = (a + b) / 2; (p < 0.5 ? ntail(-c) < p : ntail(c) > 1 - p) ? a = c : b = c; } const z = (a + b) / 2; return flo(+(m + s * z).toPrecision(13)); },
  bpd: (x, n, p) => { if (![x, n].every(Number.isInteger) || n < 0 || p < 0 || p > 1) fail(ARG); return x < 0 || x > n ? 0 : p === 0 ? +(x === 0) : p === 1 ? +(x === n) : Math.exp(lch(n, x) + x * Math.log(p) + (n - x) * Math.log1p(-p)); },
  bcd: (x, n, p) => { let s = 0; for (let k = 0; k <= Math.min(x, n); k++) s += dist.bpd(k, n, p); if (!n && n !== 0) fail(ARG); return Math.min(1, s); }
};
const lch = (n, k) => { let s = 0; k = Math.min(k, n - k); for (let i = 1; i <= k; i++) s += Math.log((n - k + i) / i); return s; };

return { CalcError, evaluate, verify, show, stats, dist, rat, flo, ZERO, add, sub, neg, asRat, asInt, exactRow, dec, decRow, primeRow, recurInfo, dmsRow, T, RELS, VARS };
})();
if (typeof module !== 'undefined') module.exports = Engine;
