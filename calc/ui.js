{
const $ = id => document.getElementById(id), root = document.documentElement;
const FR = '<span class="k-f"><i></i></span>', MIX = '1' + FR;
const MODELS = { c1: { tab: '82 series, 1st edition', short: '82 · 1st ed.', kind: 'classic' }, c2: { tab: '82 series, 2nd edition', short: '82 · 2nd ed.', kind: 'classic' }, cw: { tab: '8200 series II', short: '8200 · II', kind: 'cw' } };

/* key: [id, label, shift label, alpha label, class, plain name] */
const NAV = `<div class="nav">${[['up', '▲'], ['left', '◀'], ['right', '▶'], ['down', '▼']].map(([k, l]) => `<button class="key" data-k="${k}" aria-label="${k}"><span>${l}</span></button>`).join('')}</div>`;
const bx = h => h.replace(/▯/g, '<i class="bx"></i>');
const CL = [[['shift', 'SHIFT', '', '', 'sh t'], ['alpha', 'ALPHA', '', '', 'al t'], 'nav', ['mode', 'MODE', 'SETUP', '', 't'], ['on', 'ON', '', '', 't'],
  ['abs', 'Abs'], ['cube', 'x<sup>3</sup>', '', ':'], ['inv', 'x<sup>−1</sup>'], ['fact', 'x!'],
  ['frac', FR, MIX], ['sqrt', '√▯', '<sup>3</sup>√▯'], ['sq', 'x<sup>2</sup>'], ['pow', 'x<sup>▯</sup>', '<sup>▯</sup>√▯'], ['log', 'log', '10<sup>▯</sup>'], ['ln', 'ln', 'e<sup>▯</sup>'],
  ['neg', '(−)', '', 'A'], ['dms', '° ′ ″', 'FACT', 'B'], ['hyp', 'hyp', '', 'C'], ['sin', 'sin', 'sin<sup>−1</sup>', 'D'], ['cos', 'cos', 'cos<sup>−1</sup>', 'E'], ['tan', 'tan', 'tan<sup>−1</sup>', 'F'],
  ['rcl', 'RCL', 'STO'], ['eng', 'ENG', '←'], ['(', '(', '%'], [')', ')', ',', 'X'], ['sd', 'S⇔D', 'a<sup>b</sup>/<sub>c</sub>', 'Y'], ['mplus', 'M+', 'M−', 'M']],
 [['7', '7'], ['8', '8'], ['9', '9', 'CLR'], ['del', 'DEL', 'INS', '', 'dk'], ['ac', 'AC', 'OFF', '', 'dk'],
  ['4', '4'], ['5', '5'], ['6', '6', 'VERIFY'], ['*', '×', 'nPr', 'GCD'], ['/', '÷', 'nCr', 'LCM'],
  ['1', '1', 'STAT'], ['2', '2'], ['3', '3'], ['+', '+', 'Pol'], ['-', '−', 'Rec'],
  ['0', '0', 'Rnd'], ['.', '.', 'Ran#', 'RanInt'], ['exp', '×10<sup>x</sup>', 'π', 'e', 'sm'], ['ans', 'Ans', 'DRG▸', '', 'sm'], ['exe', '=', '', '', 'go']]];
const CWK = [[['on', 'ON', '', '', 't'], ['home', '⌂', '<w>HOME'], 0, ['up', '▲'], 0, ['pgup', '▲▲', '', '', 't'],
  ['settings', '☰', '<w>SETTINGS'], ['back', '↩'], ['left', '◀'], ['ok', 'OK'], ['right', '▶'], ['pgdn', '▼▼', '', '', 't'],
  ['shift', '⬆', '<w>SHIFT', '', 'sh'], ['variable', '⇄x', '<w>VARIABLE'], ['function', 'f(x)', '<w>FUNCTION'], ['down', '▼'], ['catalog', '▤', '<w>CATALOG'], ['tools', '•••', '<w>TOOLS'],
  ['x', 'x'], ['frac', FR, MIX], ['sqrt', '√▯', '<sup>▯</sup>√▯'], ['pow', 'x<sup>▯</sup>', 'x<sup>−1</sup>'], ['sq', 'x<sup>2</sup>', 'log'], ['logab', 'log<sub>▯</sub>▯', 'ln', '', 't'],
  ['ans', 'Ans', 'PreAns'], ['sin', 'sin', 'sin<sup>−1</sup>'], ['cos', 'cos', 'cos<sup>−1</sup>'], ['tan', 'tan', 'tan<sup>−1</sup>'], ['(', '(', '='], [')', ')', ',']],
 [['7', '7', 'π'], ['8', '8', 'e'], ['9', '9', 'i'], ['del', '⌫', 'INS', '', 'dk'], ['ac', 'AC', 'OFF', '', 'dk'],
  ['4', '4', 'A'], ['5', '5', 'B'], ['6', '6', 'C'], ['*', '×', 'nPr'], ['/', '÷', 'nCr'],
  ['1', '1', 'D'], ['2', '2', 'E'], ['3', '3', 'F'], ['+', '+', '° ′ ″'], ['-', '−', '(−)'],
  ['0', '0', 'x'], ['.', '.', 'y'], ['exp', '×10<sup>x</sup>', 'z', '', 'sm'], ['format', 'FORMAT', 'menu', '', 'sm fm'], ['exe', 'EXE', '≈', '', 'go sm']]];
// 1st edition: names printed above these keys, which are blank
const TOP1 = { shift: ['shift', '', '<y>SHIFT', '', 'sh'], alpha: ['alpha', '', '<p>ALPHA', '', 'al'], mode: ['mode', '', '<w>MODE', '<b>SETUP</b>'], on: ['on', '', '<w>ON'] };
const TXT = { alpha: 'ALPHA', mode: 'MODE', on: 'ON', frac: 'fraction', sqrt: '√', cube: 'x³', sq: 'x²', pow: 'x^', inv: 'x⁻¹', exp: '×10ˣ', logab: 'log_a(b)', up: '▲', down: '▼', left: '◀', right: '▶', home: 'HOME', settings: 'SETTINGS', back: 'BACK', variable: 'VARIABLE', function: 'FUNCTION', catalog: 'CATALOG', tools: 'TOOLS', pgup: 'page up', pgdn: 'page down', del: 'DEL', ok: 'OK', shift: 'SHIFT' };
const ALT = { c: { mode: 'SETUP', frac: 'mixed number', sqrt: '³√', pow: 'x√', log: '10^', ln: 'e^', sin: 'sin⁻¹', cos: 'cos⁻¹', tan: 'tan⁻¹', sd: 'mixed ⇔ improper' }, w: { frac: 'mixed number', sqrt: 'x√', pow: 'x⁻¹', sin: 'sin⁻¹', cos: 'cos⁻¹', tan: 'tan⁻¹', format: 'FORMAT menu' } };

/* demonstrations: [title, what it shows, keys] */
const DC = [
  ['Add two fractions', '2/3 + 1/2', '2 frac 3 right + 1 frac 2 exe'], ['Swap decimal and fraction', '1 ÷ 5', '1 / 5 exe sd'], ['Enter a mixed number', '1⅞ + 5⅔', 'shift frac 1 right 7 down 8 right + shift frac 5 right 2 down 3 right exe shift sd'],
  ['Simplify a surd', '√12 × √6', 'shift mode 1 1 sqrt 1 2 right * sqrt 6 exe'], ['Use a fractional index', '32 to the power 3/5', '3 2 pow frac 3 down 5 right right exe'], ['Prime factorise', '6480', '6 4 8 0 exe shift dms'],
  ['Highest common factor', '45 and 80', 'alpha * 4 5 shift ) 8 0 ) exe'], ['Lowest common multiple', '12 and 9', 'alpha / 1 2 shift ) 9 ) exe'],
  ['Find an angle in degrees and minutes', 'tan θ = 5/7', 'shift tan 5 frac 7 right ) exe dms'], ['Change to radians', 'sin(π ÷ 3)', 'shift mode 4 shift mode 1 1 sin shift exp frac 3 right ) exe'], ['Round to 2 decimal places', '100 ÷ 7', 'shift mode 6 2 1 0 0 / 7 exe'],
  ['Store and use A', '3 + 5 in A, then A × 10', '3 + 5 shift rcl neg ac alpha neg * 1 0 exe'], ['Mean and standard deviation', '4, 6, 2, 8, 3', 'mode 2 1 4 exe 6 exe 2 exe 8 exe 3 exe ac shift 1 4 2 exe ac shift 1 4 3 exe'],
  ['Check if a statement is true', '5 + 2 × 3 = 21', 'mode 3 5 + 2 * 3 shift 6 1 2 1 exe'], ['Roll a die', 'random whole number, 1 to 6', 'alpha . 1 shift ) 6 ) exe exe exe'], ['Reset everything', 'CLR, then All', 'shift 9 3 exe']];
const DW = [
  ['Swap fraction and decimal', '325 ÷ 30', '3 2 5 / 3 0 exe format 2 format 1'], ['Show a mixed number', '217/15', '2 1 7 frac 1 5 exe format 5'], ['Show scientific notation', '0.00045 × 12', '0 . 0 0 0 4 5 * 1 2 exe format up exe'], ['Show a recurring decimal', '4 × 7/3', '4 * 7 frac 3 exe format 3'],
  ['Enter a mixed number', '1⅗ × 100', 'shift frac 1 right 3 down 5 right * 1 0 0 exe'], ['Simplify a surd', '√2 × √10', 'sqrt 2 right * sqrt 1 0 exe'], ['Prime factorise', '1003', '1 0 0 3 exe format 3'],
  ['Lowest common multiple', '8 and 14', 'catalog 3 2 8 shift ) 1 4 ) exe'], ['Logarithm with any base', 'log base 5 of 124', 'logab 5 right 1 2 4 exe'], ['Find an angle in degrees and minutes', 'tan θ = 5/7', 'shift tan 5 frac 7 right ) shift + exe'],
  ['Change to radians', 'sin(π/3)', 'settings 1 2 2 ac sin shift 7 frac 3 right ) exe'], ['Round to 2 decimal places', '100 ÷ 7', 'settings 1 3 1 3 ac 1 0 0 / 7 exe format 2'], ['Store and use A', '√5 in A, then A × 2', 'variable sqrt 5 exe ac shift 4 * 2 exe'],
  ['One-variable statistics', '4, 6, 2, 8, 3', 'home 2 1 4 exe 6 exe 2 exe 8 exe 3 exe ok 1 down down down down'], ['Line of best fit', '(1, 3), (2, 5), (3, 8)', 'home 2 2 1 exe 2 exe 3 exe up up up right 3 exe 5 exe 8 exe ok 2 1'],
  ['Table of values', 'f(x) = x² + 2x', 'home 4 tools 2 1 x sq + 2 x exe tools 1 - 2 exe 3 exe 1 exe exe'], ['Normal probability', 'P(37 < T < 38.2), μ = 37, σ = 0.5', 'home 3 4 3 7 exe 3 8 . 2 exe 3 7 exe 0 . 5 exe exe'],
  ['Check if a statement is true', '√20 = 4√5', 'tools 2 sqrt 2 0 right shift ( 4 sqrt 5 exe'], ['Complex numbers', '2 + √3 i in polar form', 'home 5 2 + shift 9 sqrt 3 right exe format 4'], ['Reset everything', 'Settings, Reset, Initialise All', 'settings 3 3 1']];

/* ---------- drawing the screen ---------- */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const NAME = { neg: '−', '-': '−', P: '<b>P</b>', 'C#': '<b>C</b>', 'asin(': 'sin⁻¹(', 'acos(': 'cos⁻¹(', 'atan(': 'tan⁻¹(', 'asinh(': 'sinh⁻¹(', 'acosh(': 'cosh⁻¹(', 'atanh(': 'tanh⁻¹(', 'abs(': 'Abs(', 'log2(': 'log(', 'xroot(': 'ˣ√(', '10^(': '10^(', E: '×10', 'RanInt(': 'RanInt#(', uD: '°', uR: 'ʳ', uG: 'ᵍ', hatX: 'x̂', hatY: 'ŷ', hatX1: 'x̂₁', hatX2: 'x̂₂', '≥': '≧', '≤': '≦', '⁻¹': '<sup>−1</sup>', '²': '<sup>2</sup>', '³': '<sup>3</sup>' };
const STN = { Sx: 'Σx', Sx2: 'Σx²', Sy: 'Σy', Sy2: 'Σy²', Sxy: 'Σxy', Sx3: 'Σx³', Sx2y: 'Σx²y', Sx4: 'Σx⁴', n: 'n', mx: 'x̄', vx: 'σ²x', ox: 'σx', ux: 's²x', sx: 'sx', my: 'ȳ', oy: 'σy', sy: 'sy', minX: 'min(x)', maxX: 'max(x)', minY: 'min(y)', maxY: 'max(y)', Q1: 'Q₁', Q3: 'Q₃', med: 'Med' };
let calc, model;
const RAD = '<svg viewBox="0 0 10 20" preserveAspectRatio="none" aria-hidden="true"><path d="M0 12 L2.4 10.6 L5.6 19 L10 .8" fill="none" stroke="currentColor" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>';
function tokHTML(n) {
  if (n.raw !== undefined) return esc(n.raw).replace(/-/g, '−');
  if (n.act) return n.act === 'sto' ? '→' + lower(n.v) : n.act === 'm+' ? 'M+' : 'M−';
  if (n.t.startsWith('s:')) return STN[n.t.slice(2)] || (calc.cw ? n.t[2].toLowerCase() : n.t.slice(2));
  if (NAME[n.t]) return NAME[n.t]; if ('XYZ'.includes(n.t)) return lower(n.t); return esc(n.t);
}
const lower = v => calc.cw && 'XYZ'.includes(v) ? v.toLowerCase() : v;
function rowHTML(row, cur, path = []) {
  const here = cur && cur.path.length === path.length && cur.path.every((p, i) => p[0] === path[i][0] && p[1] === path[i][1]);
  const slot = (n, i, s) => rowHTML(n.s[s], cur, [...path, [i, s]]); const out = []; let sci = false;
  row.forEach((n, i) => {
    let h;
    if (n.k) switch (n.k) {
      case 'frac': h = `<span class="f">${slot(n, i, 0)}${slot(n, i, 1)}</span>`; break;
      case 'mixed': h = `${slot(n, i, 0)}<span class="f">${slot(n, i, 1)}${slot(n, i, 2)}</span>`; break;
      case 'sqrt': h = `<span class="q">${RAD}${slot(n, i, 0)}</span>`; break;
      case 'cbrt': h = `<span class="q"><span class="ix">3</span>${RAD}${slot(n, i, 0)}</span>`; break;
      case 'xroot': h = `<span class="q"><span class="ix">${slot(n, i, 0)}</span>${RAD}${slot(n, i, 1)}</span>`; break;
      case 'abs': h = `<span class="abs">${slot(n, i, 0)}</span>`; break;
      case 'rec': h = `<span class="rec">${slot(n, i, 0)}</span>`; break;
      case 'logb': h = `log<span class="sub">${slot(n, i, 0)}</span>(${slot(n, i, 1)})`; break;
      case 'sum': case 'prod': h = `<span class="sg">${slot(n, i, 2)}<i>${n.k === 'sum' ? 'Σ' : 'Π'}</i><span class="r">${lower('X')}=${slot(n, i, 1)}</span></span>(${slot(n, i, 0)})`; break;
      case 'pow': h = `<span class="sup">${slot(n, i, 0)}</span>`; break;
    } else h = tokHTML(n);
    if (n.t === 'E') sci = true; else if (sci && n.t && /^([0-9]|neg|-)$/.test(n.t)) h = `<span class="sup" style="align-self:flex-start">${h}</span>`; else sci = false;
    h = (here && cur.i === i ? '<span class="cur"></span>' : '') + h;
    if (n.k === 'pow') { const b = here && cur.i === i ? '' : out.pop(); out.push(`<span class="g">${b === undefined ? '' : b}${h}</span>`); } else out.push(`<span class="r">${h}</span>`);
  });
  if (here && cur.i >= row.length) out.push('<span class="cur"></span>');
  if (!row.length && path.length) out.push(here ? '' : '<span class="box"></span>');
  return `<span class="r">${out.join('')}</span>`;
}
const cell = x => x === null || x === undefined ? '' : (E => rowHTML([E]))({ raw: String(+(+x).toPrecision(7)) });
function resHTML(v, o) {
  const s = Engine.show(v, o);
  if (s.vec) return `[${s.vec.map(r => rowHTML(r)).join(' ')}]`;
  if (s.pair) return `<span class="r">${s.pair[0]}=${rowHTML(s.pair[1])}, ${s.pair[2]}=${rowHTML(s.pair[3])}</span>`;
  return rowHTML(s);
}
function screen() {
  const c = calc, S = c.set, m = c.menus[c.menus.length - 1], s = c.scr;
  if (!c.on) return '<div class="ind">.</div>';
  const I = []; if (c.shift) I.push('<b>S</b>'); if (c.alpha) I.push('<b>A</b>'); if (!c.cw && c.vars.M.x) I.push('M'); if (c.wait) I.push(c.wait.toUpperCase());
  if (!c.cw && c.app === 'stat') I.push('STAT'); I.push(`<b>${S.unit}</b>`); if (S.num[0] !== 'Norm') I.push(S.num[0].toUpperCase()); if (c.natural) I.push(c.cw ? '√▯' : 'Math'); if (c.app === 'complex') I.push(S.polar ? '∠' : '<i>i</i>'); if (c.cw && c.verifying) I.push('✓'); if (c.phase === 'result' && c.more) I.push('Disp');
  if (!s && c.hist.length && !m) I.push('<span class="hist">▲</span>');
  const ind = `<div class="ind">${I.join('')}</div>`, cur = c.phase === 'edit' ? c.cur : null;
  const line = `<div class="foot">${c.phase === 'error' ? esc(c.msg) : c.row.length ? rowHTML(c.row, cur) : ''}</div>`;
  if (m) {
    if (m.adjust) return ind + `<div class="ttl">Contrast</div><div class="ml"><div>◀ ${'■'.repeat(S.contrast)}${'□'.repeat(9 - S.contrast)} ▶</div><div>AC to finish</div></div>`;
    if (m.prompt) return ind + `<div class="ml"><div>${m.prompt}</div></div>`;
    if (m.confirm) return ind + `<div class="ml"><div>${m.confirm}</div><div>[=]&nbsp; :Yes</div><div>[AC] :Cancel</div></div>`;
    if (c.cw) { const k = 4, top = Math.max(0, Math.min(m.items.length - k, Math.floor(m.sel / k) * k)); return ind + (m.title ? `<div class="ttl">${esc(m.title)}</div>` : '') + `<div class="ml" style="font-size:5.3cqw">${m.items.slice(top, top + k).map((it, i) => `<div class="${top + i === m.sel ? 'on' : ''}">${top + i + 1 < 10 ? `${top + i + 1} ` : '&nbsp; '}${it.on ? (it.on() ? '◉ ' : '○ ') : ''}${esc(it.l)}${it.sub ? '<em>▸</em>' : ''}</div>`).join('')}</div>`; }
    const p = m.items.slice(m.page * 8, m.page * 8 + 8), more = m.items.length > 8 ? (m.page ? '▲' : '▼') : '';
    return ind.replace('</div>', `<span class="hist">${more}</span></div>`) + (m.title ? `<div class="ttl">${esc(m.title)}</div>` : '') + `<div class="ml two" style="font-size:5.7cqw">${p.map((it, i) => `<div>${i + 1}:${esc(it.l)}</div>`).join('')}</div>`;
  }
  if (s) switch (s.t) {
    case 'home': return ind + `<div class="home">${[['×÷', 'Calculate'], ['▂▅▇', 'Statistics'], ['∩', 'Distribution'], ['▦', 'Table'], ['<i>i</i>', 'Complex'], ['↗', 'Vector']].map(([g, l], i) => `<div class="${i === s.sel ? 'on' : ''}"><b><small>${i + 1}</small> ${g}</b><span>${l}</span></div>`).join('')}</div>`;
    case 'data': { const cs = c.cols(), n = 3, top = Math.max(0, s.r - n + 1); return ind + `<div class="exp" style="padding:0"><table><tr><th></th>${cs.map(k => `<th>${k === 'f' ? (c.cw ? 'Freq' : 'FREQ') : c.cw ? k : k.toUpperCase()}</th>`).join('')}</tr>${Array.from({ length: n }, (_, i) => top + i).map(r => `<tr><td>${r + 1}</td>${cs.map((k, j) => `<td class="${r === s.r && j === s.c ? 'on' : ''}">${c.data[r] ? cell(c.data[r][k]) : '&nbsp;'}</td>`).join('')}</tr>`).join('')}</table></div>` + (c.row.length ? line : `<div class="foot">${c.data[s.r] ? cell(c.data[s.r][cs[s.c]]) : ''}</div>`); }
    case 'table': { const top = Math.max(0, Math.min(s.xs.length - 4, s.r - 1)), f = (k, x) => { const v = c.fval(k, x); return v === null ? '' : v === 'ERROR' ? v : cell(v.x); }, no = !c.fn.f.length && !c.fn.g.length; return ind + (no ? '<div class="ttl">f(x)/g(x): none yet. TOOLS, then 2</div>' : '') + `<div class="exp" style="padding:0"><table><tr><th></th><th>x</th><th>f(x)</th><th>g(x)</th></tr>${s.xs.slice(top, top + (no ? 3 : 4)).map((x, i) => `<tr><td>${top + i + 1}</td>${[cell(x), f('f', x), f('g', x)].map((h, j) => `<td class="${top + i === s.r && j === s.c ? 'on' : ''}">${h}</td>`).join('')}</tr>`).join('')}</table></div>`; }
    case 'form': case 'list': { const L = s.t === 'form' ? s.fields.map(f => f.l + ' : ' + (f.e ? '' : '') + Engine.dec(f.v, { num: ['Norm', 2] }).m + (Engine.dec(f.v, { num: ['Norm', 2] }).e === null ? '' : '×10^' + Engine.dec(f.v, { num: ['Norm', 2] }).e)) : [...s.xs.map((x, i) => `x${i + 1} : ${x}`), `x${s.xs.length + 1} :`]; if (s.run) L.push('Execute'); if (s.t === 'list') L.push('Execute: EXE again'); const top = Math.max(0, Math.min(L.length - 3, s.sel - 1)); return ind + `<div class="ttl">${esc(s.title)}</div><div class="ml" style="font-size:5.2cqw;line-height:1.25">${L.slice(top, top + 3).map((l, i) => `<div class="${top + i === s.sel ? 'on' : ''}">${esc(l)}</div>`).join('')}</div>` + line; }
    case 'vars': { const V = 'ABCDEFXYZ'; return ind + `<div class="ml two" style="font-size:4.7cqw;line-height:1.3">${[...V].map((v, i) => `<div class="${i === s.sel ? 'on' : ''}">${lower(v)}=${rowHTML(Engine.decRow(c.vars[v].x, { ...S, num: ['Norm', 2] }))}</div>`).join('')}</div>` + line; }
    case 'define': return ind + `<div class="exp"><span class="r">${s.k}(x)=</span>${rowHTML(c.row, cur)}</div>`;
    case 'results': return ind + (s.title ? `<div class="ttl">${esc(s.title)}</div>` : '') + `<div class="ml">${s.items.slice(s.top, s.top + 4).map(([l, r]) => `<div>${esc(l)}${l.endsWith(':') ? '' : '='}${rowHTML(r)}</div>`).join('')}</div>`;
    case 'value': return ind + `<div class="exp">${s.label}</div><div class="ans">${rowHTML(Engine.decRow(s.v.x, S))}</div>`;
  }
  if (c.phase === 'error') return ind + `<div class="ml"><div>${esc(c.msg)}</div><div>[AC]&nbsp; :Cancel</div><div>[◀][▶]:Goto</div></div>`;
  let a = ''; if (c.phase === 'result') a = c.tag ? esc(c.tag) : c.res ? resHTML(c.res, c.opts()) : '';
  return ind + `<div class="exp">${rowHTML(c.row, cur)}</div><div class="ans">${a}</div>`;
}
function draw() {
  const L = $('lcd'); L.innerHTML = screen(); L.classList.toggle('off', !calc.on);
  L.style.filter = calc.set.contrast === 5 ? '' : `contrast(${0.55 + calc.set.contrast * 0.09})`;
  const e = L.querySelector('.exp:not([style])'), a = L.querySelector('.ans');
  if (e) { // tall or long working shrinks first, then scrolls to the cursor
    for (const el of [a, e]) { if (!el) continue; const r = el === e ? e.firstElementChild : el; if (!r) continue; for (let k = 1; k > 0.6 && (el.scrollWidth > el.clientWidth + 1 || (el === e && e.scrollHeight > e.clientHeight + 1)); k -= 0.08) r.style.fontSize = k + 'em'; }
    const cu = e.querySelector('.cur'); if (cu) { const b = e.getBoundingClientRect(), q = cu.getBoundingClientRect(); if (q.right > b.right - 6) e.scrollLeft += q.right - b.right + 14; if (q.bottom > b.bottom) e.scrollTop += q.bottom - b.bottom + 4; }
  }
  $('live').textContent = calc.phase === 'error' ? calc.msg : a && calc.phase === 'result' ? 'Answer ' + a.textContent : '';
}

/* ---------- pressing keys ---------- */
let log = [], keyOf = {}, timer = 0;
const chip = k => { const d = keyOf[k]; if (!d) return esc(TXT[k] || k); return d[1].includes('k-f') ? 'a/b' : TXT[k] && (d[1].replace(/<[^>]+>/g, '').length < 4 && !/sup|sub/.test(d[1])) ? TXT[k] : bx(d[1]); };
function strip() { $('strip').innerHTML = log.length ? log.slice(-120).map(k => `<span class="chip ${k === 'shift' ? 's' : k === 'alpha' ? 'a' : ''}">${chip(k)}</span>`).join('') : '<span class="empty">Press a key and the steps appear here, ready to copy onto a worksheet.</span>'; $('strip').scrollTop = 1e6; }
function flash(k) { const b = document.querySelector(`[data-k="${CSS.escape(k)}"]`); if (!b) return; b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 260); }
let saveLog = [];
function save() { try { localStorage.setItem('lam-calc', JSON.stringify({ model, set: calc.set })); } catch (e) { } }
function press(k, quiet) { calc.press(k); log.push(k); saveLog.push(k); draw(); strip(); if (!quiet) flash(k); save(); }
function stop() { clearTimeout(timer); timer = 0; $('stop').hidden = true; document.querySelectorAll('.demo .now').forEach(b => b.classList.remove('now')); }
function play(i, btn) {
  stop(); const keys = (calc.cw ? DW : DC)[i][2].split(' '); if (matchMedia('(max-width:639px)').matches) $('calc').scrollIntoView({ block: 'start' });
  const keep = calc.set.contrast; calc.on = true; calc.reset(); calc.set.contrast = keep; if (calc.cw && keys[0] !== 'home') calc.press('1'); saveLog = []; log = []; draw(); strip(); btn.classList.add('now'); $('stop').hidden = false;
  let n = 0; const go = () => { if (n >= keys.length) { stop(); return; } press(keys[n++]); timer = setTimeout(go, 620); }; timer = setTimeout(go, 500);
}
function pick(id, set) {
  stop(); model = id; const M = MODELS[id]; root.dataset.model = id; calc = new Calc(M.kind); if (set && set.unit) Object.assign(calc.set, set); if (calc.cw) calc.press('1'); saveLog = []; log = [];
  const K = calc.cw ? CWK : id === 'c1' ? CL.map(g => g.map(d => TOP1[d[0]] || d)) : CL; keyOf = {};
  const lab = (t, a) => `<div class="lab${/^<([yp]>|w>(MODE|ON)$)/.test(t) ? ' two' : t.length > 9 && t.startsWith('<w>') || (t + (a || '')).length > 9 && t[0] === 'R' ? ' n' : ''}">${t ? (/^<[wyp]>/.test(t) ? `<span class="${t[1]}">${t.slice(3)}</span>` : `<span>${bx(t)}</span>`) : ''}${a ? `<u>${a}</u>` : ''}</div>`;
  $('keys').innerHTML = K.map(g => `<div class="pad">${g.map(d => { if (!d) return '<div></div>'; if (d === 'nav') return NAV; keyOf[d[0]] = d; return `<div class="cell">${lab(d[2] || '', d[3])}<button class="key ${d[4] || ''}" data-k="${d[0]}" aria-label="${esc(TXT[d[0]] || d[1].replace(/<[^>]+>/g, ''))}"><span>${bx(d[1])}</span></button></div>`; }).join('')}</div>`).join('');
  $('mname').textContent = M.short; for (const b of $('models').children) b.setAttribute('aria-pressed', b.dataset.m === id);
  $('demo').innerHTML = (calc.cw ? DW : DC).map(([t, w], i) => `<button data-d="${i}">${t}<span>${w}</span></button>`).join('');
  draw(); strip(); save();
}
$('models').innerHTML = Object.entries(MODELS).map(([k, m]) => `<button data-m="${k}">${m.tab}</button>`).join('');
$('models').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.m !== model) pick(b.dataset.m, null); };
$('keys').addEventListener('click', e => { const b = e.target.closest('.key'); if (b) { stop(); press(b.dataset.k); } });
$('demo').onclick = e => { const b = e.target.closest('button'); if (b) play(+b.dataset.d, b); };
$('stop').onclick = stop; $('clear').onclick = () => { log = []; strip(); };
$('copy').onclick = async () => {
  const alt = ALT[calc.cw ? 'w' : 'c'], plain = h => h.replace(/<sup>−1<\/sup>/, '⁻¹').replace(/<[^>]+>/g, ''); let mode = '';
  const t = log.map(k => { const d = keyOf[k], n = `[${TXT[k] || (d ? plain(d[1]) : k)}]`; let x = ''; if (mode && d) { const l = mode === 'shift' ? alt[k] || plain(d[2] || '').replace('w>', '') : d[3]; if (l) x = ` (${l})`; } mode = k === 'shift' || k === 'alpha' ? k : ''; return n + x; }).join(' ');
  let ok = true; try { await navigator.clipboard.writeText(t); } catch (e) { ok = false; } $('copy').textContent = ok ? 'Copied' : 'Copy blocked'; setTimeout(() => { $('copy').textContent = 'Copy'; }, 1600);
};
$('big').onclick = () => { const on = root.classList.toggle('solo'); $('big').textContent = on ? 'Back to normal view' : 'Big screen for projecting'; if (on) { root.requestFullscreen && root.requestFullscreen().catch(() => { }); } else if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); setTimeout(draw, 60); };
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && root.classList.contains('solo')) { root.classList.remove('solo'); $('big').textContent = 'Big screen for projecting'; } setTimeout(draw, 60); });
const KB = () => ({ Enter: ['exe'], '=': ['exe'], Backspace: ['del'], Escape: ['ac'], ArrowLeft: ['left'], ArrowRight: ['right'], ArrowUp: ['up'], ArrowDown: ['down'], '^': ['pow'], r: ['sqrt'], f: ['frac'], s: ['sin'], c: ['cos'], t: ['tan'], ',': ['shift', ')'], p: calc.cw ? ['shift', '7'] : ['shift', 'exp'], '!': calc.cw ? ['catalog', calc.verifying ? '3' : '2', '2'] : ['fact'], '%': calc.cw ? ['shift', 'catalog', '6'] : ['shift', '('] });
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const b = document.activeElement, onBtn = b && b.closest && b.closest('button,summary') && !b.closest('.calc');
  if (onBtn && (e.key === 'Enter' || e.key === ' ')) return; const ks = /^[0-9+\-*/().]$/.test(e.key) ? [e.key] : KB()[e.key]; if (!ks) return; e.preventDefault(); stop(); ks.forEach(k => press(k));
});
addEventListener('resize', () => draw());
let start = {}; try { start = JSON.parse(localStorage.getItem('lam-calc')) || {}; } catch (e) { }
pick(MODELS[start.model] ? start.model : 'c2', MODELS[start.model] ? start.set : null);
if (document.fonts) document.fonts.ready.then(draw);
const hot = window.claude && window.claude.hot; // a new version of the page puts the last keys back
if (hot && hot.snapshot) { hot.snapshot(() => ({ model, set: calc.set, keys: saveLog.slice(-400) })); if (hot.ready) hot.ready(d => { if (d && MODELS[d.model]) { pick(d.model, null); (d.keys || []).forEach(k => { calc.press(k); log.push(k); saveLog.push(k); }); draw(); strip(); } }); }
}
