/* Calculator behaviour with no page code: press(key) changes the state, view() describes the screen.
   kind 'classic' = the 82 series (MODE/SETUP menus); kind 'cw' = the 8200 series (HOME screen and apps). */
const Calc = (() => {
const E = typeof Engine !== 'undefined' ? Engine : require('./engine.js');
const { rat, flo, ZERO } = E;
const clone = r => r.map(n => n.k ? { k: n.k, s: n.s.map(clone) } : { ...n });
const SLOTS = { frac: 2, mixed: 3, sqrt: 1, cbrt: 1, xroot: 2, abs: 1, pow: 1, logb: 2, sum: 3, prod: 3, rec: 1 };
const LINE = { frac: ['⌟'], mixed: ['⌟'], sqrt: ['√('], cbrt: ['∛('], xroot: ['xroot('], abs: ['abs('], pow: ['^('], logb: ['log2('] };
const POSTFIX = new Set(['+', '-', '×', '÷', '•', 'P', 'C#', '∠', '²', '³', '⁻¹', '!', '%', 'uD', 'uR', 'uG', '°', '=', '≠', '>', '<', '≥', '≤', 'hatX', 'hatY', 'hatX1', 'hatX2', '⌟', '^(', 'xroot(']);
const FACTORY = { io: 'LineO', unit: 'D', num: ['Norm', 2], mixed: false, freq: false, comma: false, sep: false, polar: false, contrast: 5 };
const REG = ['1-VAR', 'A+BX', '_+CX²', 'ln X', 'e^X', 'A•B^X', 'A•X^B', '1/X'];
const REGCW = ['y=a+bx', 'y=a+bx+cx²', 'y=a+b•ln(x)', 'y=a•e^(bx)', 'y=a•b^x', 'y=a•x^b', 'y=a+b/x'];

class Calc {
  constructor(kind) { this.kind = kind; this.cw = kind === 'cw'; this.on = true; this.reset(); }
  reset() {
    this.set = { ...FACTORY, num: ['Norm', 2] };
    if (this.cw) Object.assign(this.set, { io: 'MathO', sep: true, freq: true });
    this.clearMem(); this.fn = { f: [], g: [] }; this.vct = {}; this.stType = 0; this.data = [];
    this.tr = { a: 1, b: 5, s: 1 }; this.verif = false; this.goApp('calc'); if (this.cw) this.home();
  }
  clearMem() { this.vars = {}; for (const v of E.VARS) this.vars[v] = ZERO; this.ans = ZERO; this.preans = ZERO; }
  goApp(app) { this.app = app; this.menus = []; this.scr = null; this.hist = []; this.hi = null; this.shift = this.alpha = this.wait = false; this.clearRow(); }
  clearRow() { this.row = []; this.cur = { path: [], i: 0 }; this.phase = 'edit'; this.res = null; this.queue = null; this.msg = null; this.insNext = false; this.tag = null; }
  get natural() { return !(this.set.io === 'LineIO' || this.set.io === 'LineI/DecimalO') && !(this.app === 'stat' && !this.cw); }
  get mathO() { return this.natural && this.set.io === 'MathO'; }
  ctx() {
    const st = this.app === 'stat' && this.data.length ? E.stats(this.cells(), this.stType) : null;
    return { set: this.set, vars: this.vars, ans: this.ans, preans: this.preans, fn: this.fn, vct: this.vct, app: this.app, stat: st, rand: Math.random };
  }
  cells() { return this.data.map(r => ({ x: r.x, y: r.y || 0, f: this.set.freq ? r.f : 1 })); }

  /* ---------- editing ---------- */
  rowAt(path = this.cur.path) { let r = this.row; for (const [i, s] of path) r = r[i].s[s]; return r; }
  put(nodes) { const r = this.rowAt(); r.splice(this.cur.i, 0, ...nodes); this.cur.i += nodes.length; }
  size() { const f = r => r.reduce((s, n) => s + 1 + (n.k ? n.s.reduce((a, b) => a + f(b), 0) : 0), 0); return f(this.row); }
  begin(ans) { // the first key after a result starts a new line; an operator carries Ans in
    if (this.phase === 'edit') return;
    this.clearRow(); if (ans) this.put([{ t: 'Ans' }]);
  }
  type(...ts) { this.begin(POSTFIX.has(ts[0]) && !(this.scr && this.scr.cell)); if (this.size() + ts.length > 99) return; this.put(ts.map(t => ({ t }))); }
  operandStart(r, i) { // where the operand that ends at i begins
    let p = i;
    while (p > 0) {
      const n = r[p - 1];
      if (n.k === 'pow' || n.k === 'rec' || ['²', '³', '⁻¹', '!', '%', '°'].includes(n.t)) { p--; continue; }
      if (n.k) return p - 1;
      if (/^[0-9.E]$/.test(n.t)) { while (p > 0 && r[p - 1].t && /^[0-9.E]$/.test(r[p - 1].t)) p--; return p; }
      if (n.t === ')') { let d = 0; while (p > 0) { p--; const t = r[p].t || ''; if (t === ')') d++; else if (t.endsWith('(')) d--; if (!d) return p; } return i; }
      if (E.VARS.includes(n.t) || ['π', 'e', 'Ans', 'i', 'PreAns'].includes(n.t)) return p - 1;
      return i;
    }
    return i;
  }
  template(k) {
    if (!this.natural && LINE[k]) { if (k === 'mixed' || k === 'frac') return this.type('⌟'); return this.type(...LINE[k]); }
    if (['sum', 'prod', 'rec'].includes(k) && !this.natural) return;
    const post = this.phase !== 'edit' && ['pow', 'frac'].includes(k); this.begin(post);
    if (this.size() > 90 || this.cur.path.length > 6) return;
    const r = this.rowAt(), node = { k, s: Array.from({ length: SLOTS[k] }, () => []) }; let into = 0;
    if (this.insNext && !['pow', 'mixed', 'rec'].includes(k)) {
      let j = this.cur.i; const t = r[j];
      if (t) { if (t.k || t.t === undefined) j++; else if (/^[0-9.]$/.test(t.t)) while (r[j] && /^[0-9.]$/.test(r[j].t)) j++; else if (t.t.endsWith('(')) { let d = 0; do { const u = r[j++].t || ''; if (u.endsWith('(')) d++; if (u === ')') d--; } while (d && r[j]); } else j++; }
      node.s[k === 'xroot' || k === 'logb' ? 1 : 0] = r.splice(this.cur.i, j - this.cur.i);
    } else if (k === 'frac') {
      const p = this.operandStart(r, this.cur.i);
      if (p < this.cur.i) { node.s[0] = r.splice(p, this.cur.i - p); this.cur.i = p; into = 1; }
    }
    if (k === 'sum' || k === 'prod') into = 0;
    r.splice(this.cur.i, 0, node); this.cur.path.push([this.cur.i, into]);
    this.cur.i = this.insNext ? node.s[into].length : 0; this.insNext = false;
  }
  right() {
    const r = this.rowAt(), n = r[this.cur.i];
    if (n) { if (n.k) { this.cur.path.push([this.cur.i, this.first(n)]); this.cur.i = 0; } else this.cur.i++; return true; }
    if (!this.cur.path.length) { this.cur.i = 0; return false; }
    const [i, s] = this.cur.path.pop(), nd = this.rowAt()[i], o = this.order(nd), j = o.indexOf(s) + 1;
    if (j < o.length) { this.cur.path.push([i, o[j]]); this.cur.i = 0; } else this.cur.i = i + 1;
    return true;
  }
  left() {
    const r = this.rowAt(), n = r[this.cur.i - 1];
    if (n) { if (n.k) { const o = this.order(n), s = o[o.length - 1]; this.cur.path.push([this.cur.i - 1, s]); this.cur.i = n.s[s].length; } else this.cur.i--; return true; }
    if (!this.cur.path.length) { this.cur.i = this.row.length; return false; }
    const [i, s] = this.cur.path.pop(), nd = this.rowAt()[i], o = this.order(nd), j = o.indexOf(s) - 1;
    if (j >= 0) { this.cur.path.push([i, o[j]]); this.cur.i = nd.s[o[j]].length; } else this.cur.i = i;
    return true;
  }
  order(n) { return n.k === 'sum' || n.k === 'prod' ? [1, 2, 0] : n.s.map((_, i) => i); }
  first(n) { return this.order(n)[0]; }
  vert(d) {
    const map = { frac: [[0, 1]], mixed: [[1, 2]], sum: [[2, 1], [0, 1], [2, 0]], prod: [[2, 1], [0, 1], [2, 0]], xroot: [[0, 1]], logb: [[1, 0]] };
    for (let l = this.cur.path.length - 1; l >= 0; l--) {
      const [i, s] = this.cur.path[l], n = this.rowAt(this.cur.path.slice(0, l))[i], m = map[n.k]; if (!m) continue;
      const hit = d > 0 ? m.find(p => p[0] === s) : m.find(p => p[1] === s); if (!hit) continue;
      const to = d > 0 ? hit[1] : hit[0]; this.cur.path = [...this.cur.path.slice(0, l), [i, to]]; this.cur.i = n.s[to].length; return true;
    }
    return false;
  }
  del() {
    if (this.phase === 'result') { this.phase = 'edit'; this.res = null; this.cur = { path: [], i: this.row.length }; }
    if (this.phase === 'error') return;
    const r = this.rowAt(), n = r[this.cur.i - 1];
    if (n) {
      if (n.k && n.s.some(s => s.length)) this.left(); else { r.splice(this.cur.i - 1, 1); this.cur.i--; }
      return;
    }
    if (!this.cur.path.length) { if (r.length) r.splice(0, 1); return; }
    const [i] = this.cur.path.pop(), p = this.rowAt(), nd = p[i], keep = nd.s.flat(); // dissolve the template, keep its contents
    p.splice(i, 1, ...keep); this.cur.i = i;
  }

  /* ---------- evaluating ---------- */
  error(e) {
    if (!(e instanceof E.CalcError)) { if (e instanceof RangeError) e = new E.CalcError('Stack ERROR'); else throw e; }
    this.phase = 'error'; this.msg = e.kind;
    const src = e.at && e.at.row, mark = src && (src[e.at.i] || src[src.length - 1]), after = src && !src[e.at.i] ? 1 : 0;
    const find = (row, path) => { if (src === row) return { path, i: Math.min(e.at.i, row.length) }; if (mark && row.includes(mark)) return { path, i: row.indexOf(mark) + after }; for (let i = 0; i < row.length; i++) if (row[i].k) for (let s = 0; s < row[i].s.length; s++) { const f = find(row[i].s[s], [...path, [i, s]]); if (f) return f; } return null; };
    this.errAt = find(this.row, []) || { path: [], i: this.row.length };
  }
  exe(forceDec) {
    if (this.phase === 'error') return;
    if (this.phase === 'result' && this.queue && this.queue.length) return this.step(forceDec);
    if (!this.row.length) return;
    if (this.verifying) {
      try { const ok = E.verify(this.row, this.ctx()); this.tag = this.cw ? (ok ? 'True' : 'False') : (ok ? 'TRUE' : 'FALSE'); this.setAns(rat(ok ? 1 : 0)); this.res = null; this.phase = 'result'; this.log(); } catch (e) { this.error(e); }
      return;
    }
    const parts = [[]]; for (const n of this.row) if (n.t === ':') parts.push([]); else parts[parts.length - 1].push(n);
    this.queue = parts; this.step(forceDec);
  }
  get verifying() { return this.app === 'verif' || this.app === 'calc' && this.verif; }
  setAns(v) { this.preans = this.ans; this.ans = v; }
  step(forceDec) {
    try {
      let part = this.queue.shift(), act = null; const last = part[part.length - 1];
      if (last && last.act) { act = last; part = part.slice(0, -1); }
      const c = this.ctx(), v = E.evaluate(part, c);
      if (act) {
        if (v.im || v.vec) throw new E.CalcError('Math ERROR');
        const { pair, ...w } = v;
        if (act.act === 'sto') this.vars[act.v] = w; else this.vars.M = E.add(this.vars.M, act.act === 'm+' ? w : E.neg(w));
      }
      this.setAns(v); this.res = v; this.tag = null; this.more = this.queue.length > 0; this.phase = 'result'; this.eng = null;
      this.exactOK = this.mathO || c.usedFrac && !c.usedDec && !(this.cw && this.set.io !== 'LineIO');
      this.fmt = forceDec ? 'dec' : v.dms ? 'dms' : !this.exactOK ? 'dec' : 'std';
      if (!this.more) this.log();
    } catch (e) { this.error(e); }
  }
  log() { const h = this.hist; h.push({ row: clone(this.row), res: this.res, fmt: this.fmt, tag: this.tag, exactOK: this.exactOK }); if (h.length > 40) h.shift(); this.hi = h.length - 1; }
  recall(d) {
    if (!this.hist.length) return;
    let k = this.hi === null ? this.hist.length - 1 : this.hi + d; if (this.phase === 'edit' && !this.row.length) k = d < 0 ? this.hist.length - 1 : k;
    if (k < 0 || k >= this.hist.length) return;
    const h = this.hist[k]; this.clearRow(); this.hi = k; Object.assign(this, { row: clone(h.row), res: h.res, fmt: h.fmt, tag: h.tag, exactOK: h.exactOK, phase: 'result' });
  }
  store(act, v) {
    if (this.phase === 'result') { this.clearRow(); this.put([{ t: 'Ans' }]); }
    if (this.phase === 'error') return; if (!this.row.length) this.put([{ t: 'Ans' }]);
    if (this.row[this.row.length - 1].act) this.row.pop();
    this.row.push({ t: '', act, v }); this.cur = { path: [], i: this.row.length }; this.exe();
  }
  format(f) { if (this.phase === 'result' && this.res) { this.fmt = f; this.eng = null; } }
  toggle() { // S<>D, and the FORMAT key
    if (this.phase !== 'result' || !this.res) return;
    if (this.cw) { this.fmt = ['dec', 'eng', 'recur', 'prime', 'sci'].includes(this.fmt) ? 'std' : 'dec'; this.exactOK = true; return; }
    if (['dec', 'eng', 'dms', 'prime'].includes(this.fmt)) { this.fmt = 'std'; this.force = true; this.exactOK = this.exactOK || !!this.res.e; } else this.fmt = 'dec';
  }
  opts(fmt = this.fmt) { return { fmt, set: { ...this.set, line: !this.natural }, surd: this.cw ? this.natural : this.mathO, eng: this.eng || 0 }; }

  /* ---------- menus ---------- */
  menu(m) { m.sel = m.sel || 0; m.page = 0; this.menus.push(m); }
  open(title, items, o = {}) { this.menu({ title, items: items.map(i => Array.isArray(i) ? { l: i[0], f: i[1], sub: i[2] } : i), ...o }); }
  choose(it) {
    if (!it) return;
    if (it.sub) return it.f();
    const m = this.menus[this.menus.length - 1];
    if (it.stay) return it.f();
    this.menus = []; it.f(); if (m.after) m.after();
  }
  menuKey(k) {
    const m = this.menus[this.menus.length - 1];
    if (k === 'ac' || k === 'on') { this.menus = []; return; }
    if (m.adjust) { if (k === 'left' || k === 'right') this.set.contrast = Math.max(1, Math.min(9, this.set.contrast + (k === 'right' ? 1 : -1))); if (k === 'back') this.menus.pop(); return; }
    if (m.prompt) { if (/^\d$/.test(k) && m.ok.includes(k)) { this.menus = []; m.f(+k); } else if (k === 'back') this.menus.pop(); return; }
    if (m.confirm) { if (k === 'exe') { this.menus = []; m.f(); } return; }
    if (/^[1-9]$/.test(k)) { const base = this.cw ? 0 : m.page * (m.per || 8); return this.choose(m.items[base + +k - 1]); }
    const n = m.items.length;
    if (this.cw) {
      if (k === 'format' && m.fmt) { this.menus = []; return this.toggle(); }
      if (k === 'up') m.sel = (m.sel + n - 1) % n; if (k === 'down') m.sel = (m.sel + 1) % n;
      if (k === 'pgdn') m.sel = Math.min(n - 1, m.sel + 4); if (k === 'pgup') m.sel = Math.max(0, m.sel - 4);
      if (k === 'ok' || k === 'exe' || k === 'right' && m.items[m.sel].sub) this.choose(m.items[m.sel]);
      if (k === 'back' || k === 'left') this.menus.pop();
      if (k === 'home') this.home(); return;
    }
    const pages = Math.ceil(n / (m.per || 8));
    if (k === 'down') m.page = Math.min(pages - 1, m.page + 1); if (k === 'up') m.page = Math.max(0, m.page - 1);
  }

  /* ---------- classic menus ---------- */
  modeMenu() { this.open('', [['COMP', () => this.goApp('calc')], ['STAT', () => this.statType(true), true], ['VERIF', () => this.goApp('verif')]]); }
  statType(fresh) {
    this.open('', REG.map((l, i) => [l, () => { const keep = !fresh && this.app === 'stat' && !!i === !!this.stType; if (!keep) this.data = []; const a = this.app; if (a !== 'stat') this.goApp('stat'); this.stType = i; this.editor(); }]));
  }
  setupMenu() {
    const s = this.set, S = (k, v) => () => { s[k] = v; if (this.phase === 'result' && k === 'io') this.fmt = 'dec'; }, ask = (p, ok, f) => () => this.menu({ prompt: p, ok, f });
    const freq = v => () => { if (s.freq !== v) this.data = []; s.freq = v; if (this.scr) this.editor(); };
    this.open('', [
      ['MthIO', () => this.open('', [['MathO', S('io', 'MathO')], ['LineO', S('io', 'LineO')]]), true], ['LineIO', S('io', 'LineIO')],
      ['Deg', S('unit', 'D')], ['Rad', S('unit', 'R')], ['Gra', S('unit', 'G')],
      ['Fix', ask('Fix 0~9?', '0123456789', n => { s.num = ['Fix', n]; }), true], ['Sci', ask('Sci 0~9?', '0123456789', n => { s.num = ['Sci', n]; }), true], ['Norm', ask('Norm 1~2?', '12', n => { s.num = ['Norm', n]; }), true],
      ['ab/c', S('mixed', true)], ['d/c', S('mixed', false)], ['STAT', () => this.open('Frequency?', [['ON', freq(true)], ['OFF', freq(false)]]), true],
      ['Disp', () => this.open('', [['Dot', S('comma', false)], ['Comma', S('comma', true)]]), true], ['◂CONT▸', () => this.menu({ adjust: true }), true]
    ]);
  }
  clrMenu() {
    const yes = (t, f) => () => this.menu({ confirm: t, f });
    this.open('Clear?', [['Setup', yes('Reset Setup?', () => { const c = this.set.contrast; this.set = { ...FACTORY, num: ['Norm', 2], contrast: c }; this.goApp('calc'); }), true], ['Memory', yes('Clear Memory?', () => { this.clearMem(); this.clearRow(); }), true], ['All', yes('Reset All?', () => this.reset()), true]]);
  }
  tok(...t) { return () => this.type(...t); }
  statMenu() {
    const t = this.stType, g = (...a) => () => this.open('', a.map(([l, k]) => [l, this.tok(k)]));
    const ed = !!this.scr, calc = f => () => { if (this.scr) { this.scr = null; this.clearRow(); } f(); };
    const sum = t ? g(['Σx²', 's:Sx2'], ['Σx', 's:Sx'], ['Σy²', 's:Sy2'], ['Σy', 's:Sy'], ['Σxy', 's:Sxy'], ['Σx³', 's:Sx3'], ['Σx²y', 's:Sx2y'], ['Σx⁴', 's:Sx4']) : g(['Σx²', 's:Sx2'], ['Σx', 's:Sx']);
    const vr = t ? g(['n', 's:n'], ['x̄', 's:mx'], ['σx', 's:ox'], ['sx', 's:sx'], ['ȳ', 's:my'], ['σy', 's:oy'], ['sy', 's:sy']) : g(['n', 's:n'], ['x̄', 's:mx'], ['σx', 's:ox'], ['sx', 's:sx']);
    const mm = t ? g(['minX', 's:minX'], ['maxX', 's:maxX'], ['minY', 's:minY'], ['maxY', 's:maxY']) : g(['minX', 's:minX'], ['maxX', 's:maxX'], ['Q₁', 's:Q1'], ['med', 's:med'], ['Q₃', 's:Q3']);
    const rg = t === 2 ? g(['A', 's:A'], ['B', 's:B'], ['C', 's:C'], ['x̂₁', 'hatX1'], ['x̂₂', 'hatX2'], ['ŷ', 'hatY']) : g(['A', 's:A'], ['B', 's:B'], ['r', 's:r'], ['x̂', 'hatX'], ['ŷ', 'hatY']);
    if (ed) return this.open('', [['Type', () => this.statType(), true], ['Data', () => this.editor()], ['Edit', () => this.open('', [['Ins', () => this.insRow()], ['Del-A', () => { this.data = []; this.editor(); }]]), true]]);
    this.open('', [['Type', () => this.statType(), true], ['Data', () => this.editor()], ['Sum', calc(sum), true], ['Var', calc(vr), true], ...(t ? [['Reg', rg, true]] : []), ['MinMax', mm, true]]);
  }

  /* ---------- 8200 series menus ---------- */
  home() { this.menus = []; this.scr = { t: 'home', sel: 0 }; this.clearRow(); }
  launch(i) {
    if (i === 0) return this.goApp('calc');
    if (i === 1) { this.app === 'stat' || this.goApp('stat'); this.scr = null; const go = k => () => { if (this.data.length && !!k !== !!this.stType) { this.menu({ list: 1, title: 'Clear data?', items: [{ l: 'Yes', f: () => { this.data = []; this.stType = k; this.editor(); } }, { l: 'Cancel', f: () => this.home() }], sel: 0 }); return; } this.stType = k; this.editor(); }; return this.open('Statistics', [{ l: '1-Variable', f: go(0) }, { l: '2-Variable', f: go(1) }], { root: true }); }
    if (i === 2) { this.goApp('dist'); return this.distMenu(); }
    if (i === 3) { this.goApp('table'); return this.tableScr(); }
    this.goApp(i === 4 ? 'complex' : 'vector');
  }
  settings() {
    const s = this.set, radio = (title, k, opts) => () => this.open(title, opts.map(([l, v]) => ({ l, stay: true, on: () => JSON.stringify(s[k]) === JSON.stringify(v), f: () => { s[k] = v; } })), { sel: Math.max(0, opts.findIndex(o => JSON.stringify(o[1]) === JSON.stringify(s[k]))) });
    const yes = (t, f) => () => this.open('Reset OK? ' + t, [['Yes', f], ['Cancel', () => {}]]);
    const norm = Array.from({ length: 10 }, (_, i) => i);
    this.open('Settings', [
      ['Calc Settings', () => this.open('Calc Settings', [
        ['Input/Output', radio('Input/Output', 'io', [['MathI/MathO', 'MathO'], ['MathI/DecimalO', 'DecO'], ['LineI/LineO', 'LineIO'], ['LineI/DecimalO', 'LineI/DecimalO']]), true],
        ['Angle Unit', radio('Angle Unit', 'unit', [['Degree', 'D'], ['Radian', 'R'], ['Gradian', 'G']]), true],
        ['Number Format', () => this.open('Number Format', [['Fix', radio('Fix', 'num', norm.map(i => ['Fix ' + i, ['Fix', i]])), true], ['Sci', radio('Sci', 'num', norm.map(i => ['Sci ' + (i + 1), ['Sci', i + 1]])), true], ['Norm', radio('Norm', 'num', [['Norm 1', ['Norm', 1]], ['Norm 2', ['Norm', 2]]]), true]]), true],
        ['Fraction Result', radio('Fraction Result', 'mixed', [['Mixed Number', true], ['Improper Fraction', false]]), true],
        ['Complex Result', radio('Complex Result', 'polar', [['a+bi', false], ['r∠θ', true]]), true],
        ['Decimal Mark', radio('Decimal Mark', 'comma', [['Dot', false], ['Comma', true]]), true],
        ['Digit Separator', radio('Digit Separator', 'sep', [['On', true], ['Off', false]]), true]]), true],
      ['System Settings', () => this.open('System Settings', [['Contrast', () => this.menu({ adjust: true }), true]]), true],
      ['Reset', () => this.open('Reset', [['Settings & Data', yes('Settings & Data', () => { const { vars, ans } = this; this.reset(); Object.assign(this, { vars, ans }); }), true], ['Variable Memory', yes('Variable Memory', () => { this.clearMem(); this.home(); }), true], ['Initialize All', yes('Initialize All', () => this.reset()), true]]), true]
    ]);
  }
  catalog(flat) {
    const T = (l, ...t) => ({ l, f: this.tok(...t) }), K = (l, k) => ({ l, f: () => this.template(k) });
    const cats = [], cat = (l, items) => cats.push({ l, sub: true, items, f: () => this.open(l, items) });
    if (this.app === 'complex') cat('Complex', [T('∠', '∠'), T('i', 'i'), T('Argument', 'Arg('), T('Conjugate', 'Conj('), T('Real Part', 'Re('), T('Imaginary Part', 'Im(')]);
    if (this.app === 'vector') cat('Vector', [{ l: 'Vector', sub: true, f: () => this.open('Vector', ['A', 'B', 'C'].map(v => T('Vct' + v, 'Vct' + v))) }, T('Dot Product', '•'), T('Angle', 'Angle('), T('Unit Vector', 'UnitV(')]);
    if (this.app === 'stat') {
      const t = this.stType, sub = (l, items) => ({ l, sub: true, f: () => this.open(l, items) });
      cat('Statistics', [
        sub('Summation', [T('Σx', 's:Sx'), T('Σx²', 's:Sx2'), ...(t ? [T('Σy', 's:Sy'), T('Σy²', 's:Sy2'), T('Σxy', 's:Sxy'), T('Σx³', 's:Sx3'), T('Σx²y', 's:Sx2y'), T('Σx⁴', 's:Sx4')] : [])]),
        sub('Mean/Var/Dev…', [T('x̄', 's:mx'), T('σ²x', 's:vx'), T('σx', 's:ox'), T('s²x', 's:ux'), T('sx', 's:sx'), T('n', 's:n'), ...(t ? [T('ȳ', 's:my'), T('σy', 's:oy'), T('sy', 's:sy')] : [])]),
        sub(t ? 'Min/Max' : 'Min/Max/Quartile', t ? [T('min(x)', 's:minX'), T('max(x)', 's:maxX'), T('min(y)', 's:minY'), T('max(y)', 's:maxY')] : [T('min(x)', 's:minX'), T('Q₁', 's:Q1'), T('Med', 's:med'), T('Q₃', 's:Q3'), T('max(x)', 's:maxX')]),
        ...(t ? [sub('Regression', t === 2 ? [T('a', 's:A'), T('b', 's:B'), T('c', 's:C'), T('x̂₁', 'hatX1'), T('x̂₂', 'hatX2'), T('ŷ', 'hatY')] : [T('a', 's:A'), T('b', 's:B'), T('r', 's:r'), T('x̂', 'hatX'), T('ŷ', 'hatY')])] : [])]);
    }
    cat('Func Analysis', [K('Summation(Σ)', 'sum'), K('Product(Π)', 'prod'), K('Logarithm(logab)', 'logb'), T('Logarithm(log)', 'log('), T('Natural Log(ln)', 'ln(')]);
    if (this.verifying) cat('Verify', E.RELS.map(r => T(r, r)));
    cat('Probability', [T('%', '%'), T('Factorial(!)', '!'), T('Permutation(P)', 'P'), T('Combination(C)', 'C#'), T('Random Number', 'Ran#'), T('Random Integer', 'RanInt(')]);
    cat('Numeric Calc', [T('GCD', 'GCD('), T('LCM', 'LCM('), K('Absolute Value', 'abs'), K('Recurring Decimal', 'rec'), T('Round Off', 'Rnd(')]);
    cat('Angle/Coord/Sexa', [T('Degrees', 'uD'), T('Radians', 'uR'), T('Gradians', 'uG'), T('Rect to Polar', 'Pol('), T('Polar to Rect', 'Rec('), T('° \' "', '°')]);
    cat('Hyperbolic/Trig', [T('sinh', 'sinh('), T('cosh', 'cosh('), T('tanh', 'tanh('), T('sinh⁻¹', 'asinh('), T('cosh⁻¹', 'acosh('), T('tanh⁻¹', 'atanh('), T('sin', 'sin('), T('cos', 'cos('), T('tan', 'tan('), T('sin⁻¹', 'asin('), T('cos⁻¹', 'acos('), T('tan⁻¹', 'atan(')]);
    cat('Others', [T('Ans', 'Ans'), T('PreAns', 'PreAns'), T('π', 'π'), T('e', 'e'), K('√', 'sqrt'), K('ⁿ√', 'xroot'), T('⁻¹', '⁻¹'), T('²', '²'), K('^', 'pow')]);
    if (flat) this.open('Catalog', [K('Summation(Σ)', 'sum'), K('Product(Π)', 'prod'), K('Logarithm(logab)', 'logb'), T('Logarithm(log)', 'log('), T('Natural Log(ln)', 'ln('), T('%', '%'), T('Factorial(!)', '!'), T('Permutation(P)', 'P'), T('Combination(C)', 'C#'), ...cats.slice(-5).flatMap(c => c.items.filter(i => !/^(%|Factorial|Permutation|Combination)/.test(i.l)))]);
    else this.open('Catalog', cats);
  }
  formatMenu() {
    if (this.phase !== 'result' || !this.res || this.res.vec || this.res.pair) return;
    const v = this.res, q = E.asRat(v), n = q && q.d === 1n, F = (l, f) => ({ l, f: () => { this.exactOK = true; this.format(f); } });
    const it = [F('Standard', 'std'), F('Decimal', 'dec')];
    if (this.app === 'complex') it.push(F('Rectangular Coord', 'rect'), F('Polar Coord', 'polar'));
    else {
      if (n && E.primeRow(v)) it.push(F('Prime Factor', 'prime'));
      if (q && !n) { if (E.recurInfo(v)) it.push(F('Recurring Decimal', 'recur')); if (Math.abs(v.x) > 1 && E.exactRow(v, {}, false)) it.push(F('Improper Fraction', 'imp'), F('Mixed Number', 'mixed')); }
      it.push({ l: 'ENG Notation', f: () => { this.fmt = 'eng'; this.eng = 0; } }, F('Sexagesimal', 'dms'), F('Scientific Notation', 'sci')); // extra to the handheld's list, so it goes last and the other numbers still match
    }
    this.open('Format', it, { fmt: true });
  }
  toolsMenu() {
    const sc = this.scr;
    if (sc && sc.t === 'data') return this.open('Tools', [['Edit', () => this.open('Edit', [['Insert Row', () => this.insRow()], ['Delete All', () => { this.data = []; this.editor(); }]]), true],
      ['Frequency', () => this.open('Frequency', [{ l: 'On', on: () => this.set.freq, stay: true, f: () => { this.set.freq = true; } }, { l: 'Off', on: () => !this.set.freq, stay: true, f: () => { this.set.freq = false; sc.c = 0; } }]), true],
      ['Sort', () => this.open('Sort', [['x', 'x'], ...(this.stType ? [['y', 'y']] : []), ...(this.set.freq ? [['Freq', 'f']] : [])].flatMap(([l, k]) => [[l + ' Ascending', () => this.data.sort((a, b) => a[k] - b[k])], [l + ' Descending', () => this.data.sort((a, b) => b[k] - a[k])]])), true]]);
    if (this.app === 'stat') return this.open('Tools', [['Data', () => this.editor()], ...(this.stType ? [['Select Reg', () => this.regMenu(i => { this.stType = i; }), true]] : [])]);
    if (this.app === 'table') return this.open('Tools', [['Table Range', () => this.rangeForm()], ['Define f(x)/g(x)', () => this.open('Define', [['Define f(x)', () => this.define('f')], ['Define g(x)', () => this.define('g')]]), true]]);
    if (this.app === 'vector') return this.open('Vector', ['A', 'B', 'C'].map(k => ['Vct' + k, () => this.open('Dimensions', [['2 Dimensions', () => this.vecForm(k, 2)], ['3 Dimensions', () => this.vecForm(k, 3)]]), true]));
    this.open('Tools', [['Undo', () => { if (this.undo) { const u = this.undo; this.clearRow(); this.row = u.row; this.cur = u.cur; } }], ...(this.app === 'calc' ? [[this.verif ? 'Verify OFF' : 'Verify ON', () => { this.verif = !this.verif; this.clearRow(); }]] : [])]);
  }
  functionMenu() { this.open('Function', [['f(x)', this.tok('f(')], ['g(x)', this.tok('g(')], ['Define f(x)', () => this.define('f')], ['Define g(x)', () => this.define('g')]]); }
  distMenu() {
    const F = (t, fs, run) => () => this.form(t, fs.map(([l, v]) => ({ l, v })), run, () => { this.scr = null; this.clearRow(); this.distMenu(); });
    const D = E.dist, P = v => typeof v === 'number' ? flo(v) : v;
    const many = (title, f) => () => this.open(title, [['List', () => this.listForm(title, f)], ['Variable', F(title, [['x', 0], ['N', 1], ['p', 0]], v => ['P=', P(f(...v))])]]);
    this.open('Distribution', [['Binomial PD', many('Binomial PD', D.bpd), true], ['Binomial CD', many('Binomial CD', D.bcd), true],
      ['Normal PD', F('Normal PD', [['x', 0], ['μ', 0], ['σ', 1]], v => ['p=', D.npdf(...v)])], ['Normal CD', F('Normal CD', [['Lower', 0], ['Upper', 0], ['μ', 0], ['σ', 1]], v => ['P=', D.ncdf(...v)])],
      ['Inverse Normal', F('Inverse Normal', [['Area', 0], ['μ', 0], ['σ', 1]], v => ['xInv=', D.inv(...v)])]], { root: true });
  }
  regMenu(f, results) { const order = [1, 2, 3, 4, 5, 6, 7]; this.open('Regression', order.map((i, j) => [REGCW[j], () => f(i)])); }

  /* ---------- screens: data lists, forms, tables ---------- */
  editor() { this.menus = []; this.clearRow(); this.scr = { t: 'data', r: 0, c: 0, cell: true }; }
  cols() { return ['x', ...(this.stType ? ['y'] : []), ...(this.set.freq ? ['f'] : [])]; }
  insRow() { const s = this.scr; if (s && s.r < this.data.length) this.data.splice(s.r, 0, { x: 0, y: 0, f: 1 }); }
  form(title, fields, run, back) { this.clearRow(); this.scr = { t: 'form', title, fields, sel: 0, run, back, cell: true }; }
  rangeForm() { const r = this.tr; this.form('Table Range', [{ l: 'Start', v: r.a }, { l: 'End', v: r.b }, { l: 'Step', v: r.s }], ([a, b, s]) => { if (!s || (b - a) / s < 0) throw new E.CalcError('Range ERROR'); this.tr = { a, b, s }; this.tableScr(); }, () => this.tableScr()); }
  vecForm(k, n) { const o = this.vct[k] || []; this.form('Vct' + k + '=', Array.from({ length: n }, (_, i) => ({ l: 'xyz'[i], v: o[i] ? o[i].x : 0, e: o[i] })), null, () => { this.scr = null; this.clearRow(); }); this.scr.save = fs => { this.vct[k] = fs.map(f => f.e || rat(f.v)); }; this.scr.save(this.scr.fields); }
  listForm(title, f) { this.clearRow(); this.scr = { t: 'list', title, xs: [], sel: 0, cell: true, f, back: () => { this.scr = null; this.distMenu(); } }; }
  define(k) { this.clearRow(); this.scr = { t: 'define', k, back: () => { this.app === 'table' ? this.tableScr() : (this.scr = null, this.clearRow()); } }; this.row = clone(this.fn[k]); this.cur = { path: [], i: this.row.length }; }
  tableScr() {
    this.clearRow(); const { a, b, s } = this.tr, xs = []; for (let i = 0; i < 45; i++) { const x = +(a + i * s).toPrecision(12); if (s > 0 ? x > b + 1e-9 : x < b - 1e-9) break; xs.push(x); }
    this.scr = { t: 'table', xs, r: 0, c: 0, cell: false };
  }
  fval(k, x) { if (!this.fn[k].length) return null; const c = this.ctx(); c.vars = { ...this.vars, X: num(x) }; try { return E.evaluate(this.fn[k], c); } catch (e) { return 'ERROR'; } }
  commit() { // EXE inside a cell or form field
    const s = this.scr; if (!this.row.length) return null;
    try { const v = E.evaluate(this.row, this.ctx()); if (v.im || v.vec) throw new E.CalcError('Math ERROR'); this.clearRow(); return v; } catch (e) { this.error(e); return undefined; }
  }
  varScr() { this.menus = []; this.clearRow(); this.scr = { t: 'vars', sel: 0, cell: true, from: this.scr }; }
  resultList(title, st, keys) { this.clearRow(); this.scr = { t: 'results', title, top: 0, items: keys.map(([l, k]) => { let v; try { v = st.get(k); } catch (e) { v = null; } return [l, v ? E.decRow(v.x, this.set) : [E.T('Math ERROR')]]; }), back: () => this.editor() }; }
  statResults() {
    if (!this.data.length) return; const t = this.stType, one = [['x̄', 'mx'], ['Σx', 'Sx'], ['Σx²', 'Sx2'], ['σ²x', 'vx'], ['σx', 'ox'], ['s²x', 'ux'], ['sx', 'sx'], ['n', 'n']];
    const st = i => E.stats(this.cells(), i);
    if (!t) return this.open('Results', [['1-Var Results', () => this.resultList('', st(0), [...one, ['min(x)', 'minX'], ['Q₁', 'Q1'], ['Med', 'med'], ['Q₃', 'Q3'], ['max(x)', 'maxX']])], ['Statistics Calc', () => { this.scr = null; this.clearRow(); }]]);
    this.open('Results', [
      ['2-Var Results', () => this.resultList('', st(1), [...one, ['ȳ', 'my'], ['Σy', 'Sy'], ['Σy²', 'Sy2'], ['σ²y', 'vy'], ['σy', 'oy'], ['s²y', 'uy'], ['sy', 'sy'], ['Σxy', 'Sxy'], ['Σx³', 'Sx3'], ['Σx²y', 'Sx2y'], ['Σx⁴', 'Sx4'], ['min(x)', 'minX'], ['max(x)', 'maxX'], ['min(y)', 'minY'], ['max(y)', 'maxY']])],
      ['Reg Results', () => this.regMenu(i => { this.stType = i; this.resultList(REGCW[i - 1], st(i), i === 2 ? [['a', 'A'], ['b', 'B'], ['c', 'C']] : [['a', 'A'], ['b', 'B'], ['r', 'r']]); }), true],
      ['Statistics Calc', () => this.regMenu(i => { this.stType = i; this.scr = null; this.clearRow(); }), true]]);
  }
  screenKey(k) { // returns true when the screen used the key
    const s = this.scr, dir = { up: -1, down: 1, pgup: -4, pgdn: 4 }[k], typing = this.row.length > 0;
    if (this.phase === 'error') { if (['ac', 'back', 'left', 'right'].includes(k)) { if (k === 'left' || k === 'right') { this.phase = 'edit'; this.cur = this.errAt; } else this.clearRow(); } return true; }
    switch (s.t) {
      case 'home':
        if (/^[1-6]$/.test(k)) this.launch(+k - 1); else if (k === 'ok' || k === 'exe') this.launch(s.sel);
        else { const d = { left: -1, right: 1, up: -3, down: 3 }[k]; if (d) s.sel = (s.sel + d + 6) % 6; }
        return true;
      case 'data': {
        const cols = this.cols(), max = this.cw ? [160, 80, 53][cols.length - 1] : [40, this.stType ? 40 : 20, 26][cols.length - 1];
        const save = () => {
          const v = this.commit(); if (v === undefined) return false; if (v === null) return true;
          if (cols[s.c] === 'f' && v.x < 0) { this.phase = 'error'; this.msg = 'Argument ERROR'; this.errAt = { path: [], i: 0 }; return false; }
          if (s.r >= this.data.length) this.data.push({ x: 0, y: 0, f: 1 }); this.data[s.r][cols[s.c]] = v.x; return true;
        };
        if (k === 'exe' || this.cw && k === 'ok' && typing) { if (typing) { if (save()) s.r = Math.min(max - 1, s.r + 1); } else if (this.cw) this.statResults(); else if (s.r < this.data.length) s.r++; return true; }
        if (k === 'ok') { this.statResults(); return true; }
        if (k === 'del' && !typing) { if (s.r < this.data.length) this.data.splice(s.r, 1); return true; }
        if (k === 'ac') { if (typing || this.cw) this.clearRow(); else { this.scr = null; this.clearRow(); } return true; }
        if (k === 'back') { this.launch(1); return true; }
        if (dir) { if (typing && !save()) return true; s.r = Math.max(0, Math.min(this.data.length, s.r + dir)); return true; }
        if (!typing && (k === 'left' || k === 'right')) { s.c = Math.max(0, Math.min(cols.length - 1, s.c + (k === 'left' ? -1 : 1))); return true; }
        return ['sto', 'mplus'].includes(k);
      }
      case 'form': case 'list': {
        const n = s.t === 'form' ? s.fields.length : s.xs.length + 1, last = n - 1 + (s.run || s.t === 'list' ? 1 : 0);
        const save = () => { if (s.t === 'form' && !s.fields[s.sel]) { this.clearRow(); return true; } const v = this.commit(); if (v === undefined) return false; if (v) { if (s.t === 'form') { Object.assign(s.fields[s.sel], { v: v.x, e: v }); if (s.save) s.save(s.fields); } else s.xs[s.sel] = v.x; } return true; };
        if (k === 'exe' || k === 'ok') {
          if (typing) { if (save()) s.sel = Math.min(s.t === 'list' ? s.xs.length : last, s.sel + 1); return true; }
          if (s.sel === last && s.run) { try { const out = s.run(s.fields.map(f => f.v)); if (out) { this.setAns(out[1]); this.scr = { t: 'value', label: out[0], v: out[1], back: () => { this.scr = s; } }; } } catch (e) { this.error(e); this.errAt = { path: [], i: 0 }; } return true; }
          if (s.t === 'list') { if (s.xs.length) { const f = s.f, xs = s.xs; this.form(s.title, [{ l: 'N', v: 1 }, { l: 'p', v: 0 }], ([N, p]) => { const rows = xs.map(x => [E.T(x), E.decRow(+f(x, N, p), this.set)]); const me = this.scr; this.scr = { t: 'results', title: 'x   P', top: 0, items: rows.map(([a, b]) => [a.raw + ' :', b]), back: () => { this.scr = me; } }; }, s.back); } return true; }
          if (!s.run) { s.back(); return true; }
          s.sel = Math.min(last, s.sel + 1); return true;
        }
        if (dir) { if (typing && !save()) return true; s.sel = Math.max(0, Math.min(s.t === 'list' ? s.xs.length : last, s.sel + dir)); return true; }
        if (k === 'ac') { if (typing) this.clearRow(); else s.back(); return true; }
        if (k === 'back') { s.back(); return true; }
        if (s.t === 'form' && s.sel === last && s.run) return !['home', 'settings', 'tools', 'variable'].includes(k);
        return !typing && ['left', 'right', 'del'].includes(k);
      }
      case 'vars': {
        const V = ['A', 'B', 'C', 'D', 'E', 'F', 'X', 'Y', 'Z'];
        if (k === 'exe' || k === 'ok') {
          if (typing) { const v = this.commit(); if (v) { const { pair, ...w } = v; this.vars[V[s.sel]] = w; } return true; }
          const v = V[s.sel]; this.open(v, [['Recall', () => { this.scr = s.from; this.clearRow(); if (!this.scr || this.scr.cell) this.type(v); else { this.scr = null; this.type(v); } }], ['Store Ans', () => { this.vars[v] = this.ans.im || this.ans.vec ? this.vars[v] : this.ans; }]]); return true;
        }
        if (!typing) { const d = { left: -1, right: 1, up: -2, down: 2 }[k]; if (d) { const n = s.sel + d; if (n >= 0 && n < 9) s.sel = n; return true; } }
        if (k === 'ac' && typing) { this.clearRow(); return true; }
        if (k === 'ac' || k === 'back' || k === 'variable') { this.scr = s.from; this.clearRow(); return true; }
        return typing ? false : k === 'del';
      }
      case 'define':
        if (k === 'exe' || k === 'ok') { this.fn[s.k] = clone(this.row); s.back(); return true; }
        if (k === 'back' || k === 'ac' && !typing) { s.back(); return true; }
        return false;
      case 'table':
        if (k === 'exe' || k === 'ok') { this.rangeForm(); return true; }
        if (dir) s.r = Math.max(0, Math.min(s.xs.length - 1, s.r + dir)); if (k === 'left' || k === 'right') s.c = Math.max(0, Math.min(2, s.c + (k === 'left' ? -1 : 1)));
        return !['home', 'settings', 'tools', 'function', 'variable'].includes(k);
      case 'results':
        if (dir) s.top = Math.max(0, Math.min(Math.max(0, s.items.length - 4), s.top + dir)); if (['ac', 'back', 'exe', 'ok'].includes(k)) s.back();
        return !['home', 'settings'].includes(k);
      case 'value':
        if (['ac', 'back', 'exe', 'ok'].includes(k)) s.back(); return !['home', 'settings', 'variable'].includes(k);
    }
    return false;
  }

  /* ---------- the keypad ---------- */
  press(k) {
    if (!this.on) { if (k === 'on' || k === 'ac' && this.cw && 0) { this.on = true; if (this.cw) this.home(); else this.clearRow(); } return; }
    if (k === 'shift') { this.shift = !this.shift; this.alpha = false; return; }
    if (k === 'alpha') { this.alpha = !this.alpha; this.shift = false; return; }
    const sh = this.shift, al = this.alpha; this.shift = this.alpha = false;
    if (k === 'on') { if (this.cw) return this.home(); this.menus = []; this.wait = false; if (!this.scr) this.clearRow(); return; }
    if (sh && k === 'ac') { this.on = false; this.menus = []; this.wait = false; return; }
    if (k === 'home') return this.home();
    if (this.wait) { const w = this.wait; this.wait = false; const v = VARKEY[k]; if (k === 'ac') return; if (!v) return; if (w === 'sto') return this.store('sto', v); this.clearRow(); this.put([{ t: v }]); return this.exe(); }
    if (this.menus.length) { const m = this.menus[this.menus.length - 1]; if (m.root && ['ac', 'back', 'left'].includes(k)) return this.home(); return this.menuKey(k); }
    const act = (this.cw ? CW : CLASSIC)[(sh ? '^' : al ? '@' : '') + k];
    if (this.scr && !sh && !al && this.screenKey(k)) return;
    if (this.scr && !this.scr.cell && !['define'].includes(this.scr.t) && !['settings', 'tools', 'function', 'variable'].includes(k)) return;
    if (!act) return;
    if (this.scr && this.scr.t === 'form' && this.scr.sel >= this.scr.fields.length && !['settings', 'tools', 'function', 'variable'].includes(k)) return; // Execute is selected, so there is no field to type in
    if (this.phase === 'edit' && this.row.length && !['left', 'right', 'up', 'down', 'exe', 'ok'].includes(k)) this.undo = { row: clone(this.row), cur: { path: this.cur.path.map(p => [...p]), i: this.cur.i } };
    if (this.phase === 'error' && !['ac', 'left', 'right', 'back'].includes(k)) return;
    act(this);
  }
  arrow(d) {
    if (this.phase === 'error') { this.phase = 'edit'; this.cur = this.errAt; return; }
    if (d === 'left' || d === 'right') {
      if (this.phase === 'result') { this.phase = 'edit'; this.res = null; this.queue = null; if (this.row.length && this.row[this.row.length - 1].act) this.row.pop(); this.cur = { path: [], i: d === 'left' ? this.row.length : 0 }; return; }
      return void this[d]();
    }
    if (this.phase === 'edit' && this.row.length) { if (!this.vert(d === 'up' ? -1 : 1) && !this.natural) this.cur.i = d === 'up' ? 0 : this.row.length; return; }
    if (!this.scr) this.recall(d === 'up' ? -1 : 1);
  }
}
/* what each key does; ^ = after SHIFT, @ = after ALPHA */
const t = (...a) => c => c.type(...a), k = n => c => c.template(n), arrow = d => c => c.arrow(d);
const PAD = { left: arrow('left'), right: arrow('right'), up: arrow('up'), down: arrow('down'), del: c => c.del(), exe: c => c.exe(), '+': t('+'), '-': t('-'), '*': t('×'), '/': t('÷'), '(': t('('), ')': t(')'), '.': t('.'), exp: t('E'), ans: t('Ans'),
  sin: t('sin('), cos: t('cos('), tan: t('tan('), '^sin': t('asin('), '^cos': t('acos('), '^tan': t('atan('), frac: k('frac'), '^frac': k('mixed'), sqrt: k('sqrt'), pow: k('pow'), sq: t('²'), '^)': t(','), '^*': t('P'), '^/': t('C#'), '^exe': c => c.exe(true),
  '^del': c => { c.insNext = c.natural && c.phase === 'edit'; } };
for (const d of '0123456789') PAD[d] = t(d);
const sexa = c => { if (!c.cw && c.phase === 'result' && c.res && !c.res.im && !c.res.vec) c.fmt = c.fmt === 'dms' ? 'dec' : 'dms'; else c.type('°'); };
const tenTo = (b, l) => c => { if (c.natural) { c.type(...b); c.template('pow'); } else c.type(l); };
const eng = d => c => { if (c.phase !== 'result' || !c.res) return; if (c.fmt !== 'eng') { c.fmt = 'eng'; c.eng = d > 0 ? 0 : -1; } else c.eng += d; if (!E.show(c.res, c.opts()).some(n => n.k)) return; };
const CLASSIC = { ...PAD, ac: c => { c.clearRow(); }, mode: c => c.modeMenu(), '^mode': c => c.setupMenu(), abs: k('abs'), cube: t('³'), '@cube': t(':'), inv: t('⁻¹'), fact: t('!'), '^sqrt': k('cbrt'), '^pow': k('xroot'), log: t('log('), '^log': tenTo(['1', '0'], '10^('), ln: t('ln('), '^ln': tenTo(['e'], 'e^('),
  neg: t('neg'), dms: sexa, '^dms': c => { if (c.phase === 'result' && c.res && E.primeRow(c.res)) c.fmt = c.fmt === 'prime' ? 'dec' : 'prime'; }, hyp: c => c.open('', ['sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh'].map(f => [f.replace(/^a(.*)/, '$1⁻¹'), c.tok(f + '(')])),
  rcl: c => { c.wait = 'rcl'; }, '^rcl': c => { c.wait = 'sto'; }, eng: eng(1), '^eng': eng(-1), '^(': t('%'), sd: c => c.toggle(), '^sd': c => { if (c.phase === 'result' && c.res) { c.fmt = c.fmt === 'mixed' || c.fmt === 'std' && c.set.mixed ? 'imp' : 'mixed'; } }, mplus: c => c.store('m+'), '^mplus': c => c.store('m-'), '@mplus': t('M'),
  '^9': c => c.clrMenu(), '^1': c => { if (c.app === 'stat') c.statMenu(); }, '^6': c => { if (c.app === 'verif') c.open('', E.RELS.map(r => [r, c.tok(r)])); }, '@*': t('GCD('), '@/': t('LCM('), '^+': t('Pol('), '^-': t('Rec('), '^0': t('Rnd('), '^.': t('Ran#'), '@.': t('RanInt('), '^exp': t('π'), '@exp': t('e'),
  '^ans': c => c.open('', [['°', c.tok('uD')], ['ʳ', c.tok('uR')], ['ᵍ', c.tok('uG')]]), '@neg': t('A'), '@dms': t('B'), '@hyp': t('C'), '@sin': t('D'), '@cos': t('E'), '@tan': t('F'), '@)': t('X'), '@sd': t('Y') };
const CW = { ...PAD, ac: c => c.clearRow(), ok: c => c.exe(), back: c => { if (c.phase === 'error') c.arrow('left'); }, settings: c => c.settings(), variable: c => c.varScr(), function: c => c.functionMenu(), catalog: c => c.catalog(), '^catalog': c => c.catalog(true), tools: c => c.toolsMenu(), x: t('X'), '^sqrt': k('xroot'), '^pow': t('⁻¹'), '^sq': t('log('), logab: k('logb'), '^logab': t('ln('),
  '^ans': t('PreAns'), '^(': c => { if (c.verifying) c.type('='); }, '^7': t('π'), '^8': t('e'), '^9': c => { if (c.app === 'complex') c.type('i'); }, '^4': t('A'), '^5': t('B'), '^6': t('C'), '^1': t('D'), '^2': t('E'), '^3': t('F'), '^0': t('X'), '^.': t('Y'), '^exp': t('Z'), '^+': sexa, '^-': t('neg'), format: c => c.formatMenu(), '^format': c => c.formatMenu() };
const VARKEY = { neg: 'A', dms: 'B', hyp: 'C', sin: 'D', cos: 'E', tan: 'F', ')': 'X', sd: 'Y', mplus: 'M' };
const num = x => { const s = String(x); if (/^-?\d+(\.\d+)?$/.test(s)) { const [a, b = ''] = s.split('.'); return rat(BigInt(a + b), 10n ** BigInt(b.length)); } return flo(x); };
Calc.REGCW = REGCW; Calc.CLASSIC = CLASSIC; Calc.CW = CW;
return Calc;
})();
if (typeof module !== 'undefined') module.exports = Calc;
