// Customer billing and upstream cost (called from app.js): what waits to be
// billed, customers with their contracts and invoices, and what the
// suppliers' links cost. Uses the helpers of app.js; its own texts are in
// billing/i18n, read when the page is first opened.
(() => {
'use strict';
const {esc, nf, state, render, toast, failText} = window.T66;
const main = window.T66.t;
const BASE = new URL('./', document.currentScript.src).href;
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => [...(el || document).querySelectorAll(s)];
let EN = null, DICT = {}, LANG = '';
const t = (k, a) => {
  let s = DICT[k] ?? EN[k] ?? k;
  for (const x in a || {}) s = s.replaceAll('{' + x + '}', a[x]);
  return s;
};
async function texts() {
  const get = async c => (await fetch(BASE + 'i18n/' + c + '.json')).json();
  if (!EN) EN = await get('en');
  if (LANG === window.T66.LANG) return;
  LANG = window.T66.LANG;
  DICT = LANG === 'en' ? EN : await get(LANG).catch(() => ({}));
}

// The two books: customers are billed for product lines, suppliers are
// paid for links. The pages are the same over different calls.
const SELL = {key: 'sell', api: 'billing/', put: 'billing/customers', root: '', party: 'b.customer', parties: 'b.customers', wait: 'b.toissue', wait_n: 'b.wait_n', bill: 'b.invoice', bills: 'b.invoices', objs: 'b.products', add: 'b.newcust', objects: b => b.products || []};
const BUY = {key: 'buy', api: 'cost/', put: 'cost/suppliers', root: 'cost/', party: 'b.supplier', parties: 'b.suppliers', wait: 'b.tocheck', wait_n: 'b.check_n', bill: 'b.statement', bills: 'b.statements', objs: 'b.links', add: 'b.newsupp', objects: b => (b.links || []).map(l => l.name)};
let B = {customers: [], contracts: []};   // the book of the page on show

async function call(method, path, body) {
  const r = await fetch('/api/' + path, {method, headers: {'Content-Type': 'application/json'}, body: body && JSON.stringify(body)});
  const j = await r.json().catch(() => null);
  if (!r.ok) {
    const e = new Error(j?.code === 'billing_refused' ? j.error : failText(r, j || {}));
    e.raw = j?.error || '';
    throw e;
  }
  return j;
}
const get = p => call('GET', p);
const go = p => { state.bt = p; render(true); window.scrollTo(0, 0); };
const enc = encodeURIComponent;

// ------------------------------------------------------------ figures
const money = (a, x) => {
  if (a == null) return '—';
  const e = x.exponent || 0, v = a / 10 ** e;
  try { return new Intl.NumberFormat(LANG, {style: 'currency', currency: x.currency, minimumFractionDigits: e, maximumFractionDigits: e}).format(v); }
  catch (err) { return v.toFixed(e) + ' ' + x.currency; }
};
const price = (p, cur) => {
  try { return new Intl.NumberFormat(LANG, {style: 'currency', currency: cur, minimumFractionDigits: 0, maximumFractionDigits: 9}).format(+p); }
  catch (err) { return p + ' ' + cur; }
};
const dnum = s => new Intl.NumberFormat(LANG, {maximumFractionDigits: 9}).format(+s);
const UNIT = {kbps: 'kbps', mbps: 'Mbps', gbps: 'Gbps', mb: 'MB', gb: 'GB', tb: 'TB', gib: 'GiB', tib: 'TiB'};
// a measured figure is shown to three places; what is billed, as written
const shortQty = (s, u) => `${nf(+s, 3)} ${UNIT[u] || u}`;
const qty = (s, u) => s ? `${dnum(s)} ${UNIT[u] || u || ''}`.trim() : '';
// amounts of several currencies are listed, never added up
function sums(list, amount) {
  const by = new Map();
  for (const x of list) { const v = amount(x), c = x.invoice; if (v == null || !c) continue; const s = by.get(c.currency) || {a: 0, c}; s.a += v; by.set(c.currency, s); }
  return [...by.values()].map(s => esc(money(s.a, s.c))).join('<br>') || '—';
}
// normalises user-entered numbers the same way as billing.ParseMoney:
// "1,500" -> "1500", "1,500.25" -> "1500.25", "1.500,25" -> "1500.25",
// "12,50" -> "12.50", while keeping single-dot decimals like "1.500" intact.
function normNum(v) {
  let s = String(v ?? '').trim().replace(/[\s\u00a0\u202f'\u2019]/g, '');
  if (!s) return '';
  let neg = '';
  if (s[0] === '-') { neg = '-'; s = s.slice(1); }
  const hc = s.includes(','), hd = s.includes('.');
  if (hc && hd) {
    const lc = s.lastIndexOf(','), ld = s.lastIndexOf('.');
    if (lc > ld) {
      if (s.indexOf(',') === lc && /^\d{1,3}(\.\d{3})+$/.test(s.slice(0, lc))) s = s.slice(0, lc).replace(/\./g, '') + '.' + s.slice(lc + 1);
    } else if (s.indexOf('.') === ld && /^\d{1,3}(,\d{3})+$/.test(s.slice(0, ld))) {
      s = s.slice(0, ld).replace(/,/g, '') + s.slice(ld);
    }
  } else if (hc) {
    if (s.indexOf(',') !== s.lastIndexOf(',')) {
      if (/^\d{1,3}(,\d{3})+$/.test(s)) s = s.replace(/,/g, '');
    } else if (/^[1-9]\d{0,2},\d{3}$/.test(s)) {
      s = s.replace(',', '');
    } else {
      s = s.replace(',', '.');
    }
  } else if (hd && s.indexOf('.') !== s.lastIndexOf('.')) {
    if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  }
  return neg + s;
}
// moves the decimal point n places: 6 is 0.06 and back, without a float
function shiftDec(s, n) {
  s = normNum(s);
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  let [a, b = ''] = s.split('.');
  if (n > 0) { b = b.padEnd(n, '0'); a += b.slice(0, n); b = b.slice(n); }
  else { a = a.padStart(1 - n, '0'); b = a.slice(n) + b; a = a.slice(0, n); }
  a = a.replace(/^0+(?=\d)/, ''); b = b.replace(/0+$/, '');
  return b ? a + '.' + b : a;
}
const digits = c => { try { return new Intl.NumberFormat('en', {style: 'currency', currency: c}).resolvedOptions().maximumFractionDigits; } catch (e) { return 2; } };

// ------------------------------------------------------------ dates: a cycle is cut in the customer's own zone
const isoIn = (at, c) => {
  const d = new Date(at);
  if (c?.tz) { try { return new Intl.DateTimeFormat('sv-SE', {timeZone: c.tz, year: 'numeric', month: '2-digit', day: '2-digit'}).format(d); } catch (e) { /* fall through */ } }
  return new Date(d.getTime() + (c?.tz_seconds || 0) * 1000).toISOString().slice(0, 10);
};
const fday = iso => iso ? new Date(iso + 'T00:00:00Z').toLocaleDateString(LANG, {timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric'}) : '—';
const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const today = c => isoIn(Date.now(), c);
const span = (inv, c) => `${fday(isoIn(inv.from, c))} – ${fday(isoIn(new Date(inv.to) - 1, c))}`;
const when = s => s ? new Date(s).toLocaleString(LANG, {dateStyle: 'medium', timeStyle: 'short'}) : '';

// ------------------------------------------------------------ pieces
const cust = id => B.customers.find(c => c.id === id) || {id, name: id};
const contractOf = id => B.contracts.find(k => k.id === id);
const chip = (tone, text) => `<span class="lgst ${tone}">${esc(text)}</span>`;
const PAYTONE = {open: 'info', part: 'warn', paid: 'ok', over: 'warn', overdue: 'bad'};
const stateChip = r => r.status === 'frozen' ? chip(PAYTONE[r.pay] || 'info', t('b.pay.' + (r.pay || 'open'))) : chip('', t('b.st.' + r.status));
const kpi = (lab, n, d, tone) => `<div class="kpi"><div class="lab">${esc(lab)}</div><div class="n ${tone || ''}">${n}</div><div class="d muted">${d || '&nbsp;'}</div></div>`;
const kpis = list => `<div class="panel"><div class="kpis blkpis">${list.join('')}</div></div>`;
const back = (path, text) => `<button type="button" class="btn blback noprint" data-go="${esc(path)}">‹ ${esc(text)}</button>`;
const btn = (act, text, cls) => `<button type="button" class="btn ${cls || ''}" data-act="${act}">${esc(text)}</button>`;
const sub = (...x) => { const s = x.filter(Boolean).join(' · '); return s ? `<div class="blsub">${s}</div>` : ''; };
// table: heads are [text, class]; a row is {go, cells, tag}
const table = (heads, rows, none) => rows.length ? `<div class="blwrap"><table class="bltab lgtab bktab"><thead><tr>${heads.map(h => `<th class="${h[1] || ''}">${esc(h[0])}</th>`).join('')}</tr></thead><tbody>${rows.map(r =>
  `<tr ${r.go ? `data-go="${esc(r.go)}" tabindex="0" class="blclick"` : ''}>${r.cells.map((c, i) => `<td class="${heads[i][1] || ''}" data-l="${esc(heads[i][0])}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : `<div class="empty">${esc(none)}</div>`;
const panel = (title, body, tools, extra) => `<div class="panel bkpanel ${extra || ''}"><div class="blhead"><h2>${title}</h2><span class="grow"></span>${tools || ''}</div>${body}</div>`;

const problem = p => p.code === 'gap' ? t('b.p_gap', {i: p.item, w: p.who, n: nf(p.n || 0), of: nf(p.of || 0), p: nf(100 * (p.n || 0) / Math.max(1, p.of || 0), 1)})
  : p.code === 'none' ? t('b.p_none', {i: p.item, w: p.who}) : p.code === 'double' ? t('b.p_double', {w: p.who})
  : p.code === 'twice' ? t('b.p_twice', {i: p.item, w: p.who, n: nf(p.n || 0), of: nf(p.of || 0)}) : p.code;
// an invoice of an earlier version has its warnings as sentences only
const problems = inv => (inv.problems || []).length ? inv.problems.map(problem) : inv.warnings || [];
const problemBox = inv => { const p = problems(inv); return p.length ? `<div class="verdict warn">${p.map(x => `<div>${esc(x)}</div>`).join('')}</div>` : ''; };

const measureName = r => r.measure === 'percentile' ? t('b.m_percentile', {p: dnum(r.percentile || 95)}) : t('b.m_' + r.measure);
const ruleText = r => `${measureName(r)} · ${t('b.d_' + r.direction)}`;
function tierText(r, cur) {
  const u = UNIT[r.unit] || r.unit, ts = r.tiers || [];
  if (ts.length === 1) return `${price(ts[0].price, cur)} / ${u}`;
  let from = '0';
  return ts.map(x => { const s = x.upto ? `${dnum(from)}–${dnum(x.upto)} ${u}` : `> ${dnum(from)} ${u}`; from = x.upto || from; return `${s}: ${price(x.price, cur)}`; }).join(' · ') + ' / ' + u;
}
const lineText = l => l.kind === 'tax' ? `${t('b.tax')} ${dnum(shiftDec(l.price, 2) ?? 0)}%` : l.description;
function lineNote(l) {
  if (!l.measure) return l.prorated ? t('b.n_prorated', {f: dnum(l.prorated)}) : l.note || '';
  return [ruleText(l), t(l.measure === 'volume' ? 'b.n_used' : 'b.n_figure', {q: shortQty(l.figure, l.unit)}), l.minimum ? t('b.n_minimum', {q: qty(l.minimum, l.unit)}) : '', l.prorated ? t('b.n_prorated', {f: dnum(l.prorated)}) : ''].filter(Boolean).join(' · ');
}

// ------------------------------------------------------------ dialogs
// dlg shows a form; save runs before it closes, and what it throws is
// shown in the form. Resolves with what save returned, or null.
function dlg(title, body, o) {
  return new Promise(done => {
    const d = document.createElement('dialog');
    d.className = 'aedit lgdlg';
    d.setAttribute('aria-label', title);
    d.innerHTML = `<form method="dialog"><h2>${esc(title)}</h2>${body}<div class="afmsg" role="alert"></div><div class="afbtns">${o.left || ''}<span class="grow"></span>
      <button type="button" class="btn" data-x>${esc(main('nm.cancel'))}</button><button class="btn ${o.danger ? 'danger' : 'primary'}" type="submit">${esc(o.ok || main('src.save'))}</button></div></form>`;
    document.body.appendChild(d);
    let out = null;
    const f = $('form', d), ok = $('[type=submit]', d);
    $('[data-x]', d).onclick = () => d.close();
    d.onclose = () => { d.remove(); done(out); };
    f.onsubmit = async e => {
      e.preventDefault();
      ok.disabled = true; $('.afmsg', d).textContent = '';
      try { out = await o.save(Object.fromEntries(new FormData(f)), f) ?? true; d.close(); }
      catch (x) { $('.afmsg', d).textContent = x.message; ok.disabled = false; }
    };
    if (o.init) o.init(d, f);
    d.showModal();
  });
}
const field = (name, label, value, o = {}) => `<div class="afield ${o.wide ? 'afwide' : ''}"><label for="bk_${name}">${esc(label)}</label>${o.area
  ? `<textarea id="bk_${name}" name="${name}" rows="${o.area}" maxlength="${o.max || 500}" ${o.req ? 'required' : ''}>${esc(value ?? '')}</textarea>`
  : o.options ? `<select id="bk_${name}" name="${name}">${o.options.map(([v, s]) => `<option value="${esc(v)}" ${String(v) === String(value ?? '') ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>`
  : `<input id="bk_${name}" name="${name}" value="${esc(value ?? '')}" ${o.type ? `type="${o.type}"` : ''} ${o.attrs || ''} ${o.req ? 'required' : ''} maxlength="${o.max || 128}" placeholder="${esc(o.ph || '')}" autocomplete="off">`}${o.hint ? `<small class="muted">${esc(o.hint)}</small>` : ''}</div>`;
const askReason = (title, text, ok, danger, save) => dlg(title, `<p>${text}</p><div class="aform">${field('reason', t('b.reason'), '', {area: 3, wide: true, req: true})}</div>`,
  {ok, danger, save: v => { if (!v.reason.trim()) throw new Error(t('b.reasonreq')); return save(v.reason.trim()); }});

const CURRENCIES = ['CNY', 'USD', 'EUR', 'GBP', 'JPY', 'KRW', 'HKD', 'TWD', 'SGD', 'INR', 'BDT', 'PKR', 'IDR', 'VND', 'BRL', 'MXN', 'RUB', 'AED', 'SAR', 'EGP', 'AUD', 'CAD', 'CHF'];
const homeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
function nextId(list, pre) { let n = list.length + 1; while (list.some(x => x.id === pre + String(n).padStart(3, '0'))) n++; return pre + String(n).padStart(3, '0'); }

async function partyDialog(m, c) {
  const last = B.customers[B.customers.length - 1];
  const cur = c || {id: nextId(B.customers, m === SELL ? 'C' : 'S'), currency: last?.currency || 'CNY', tz: last ? last.tz || '' : homeZone(), tz_seconds: last?.tz_seconds ?? -new Date().getTimezoneOffset() * 60, tax_rate: last?.tax_rate, due_days: last?.due_days ?? 30};
  let zones = []; try { zones = Intl.supportedValuesOf('timeZone'); } catch (e) { /* an old browser: typed by hand */ }
  const off = (cur.tz_seconds || 0) / 3600;
  return dlg(c ? c.name : t(m.add), `<div class="aform">
    ${field('name', t('b.name'), cur.name, {req: true})}${field('id', t('b.id'), cur.id, {req: true, max: 64, attrs: `pattern="[A-Za-z0-9][A-Za-z0-9._\\-]*" ${c ? 'readonly' : ''}`, hint: c ? '' : t('b.idhint')})}
    ${field('currency', t('b.currency'), cur.currency, {req: true, max: 3, attrs: 'list="bkcur" pattern="[A-Za-z]{3}"'})}${field('tax', t('b.taxpct'), shiftDec(cur.tax_rate || '', 2) || '', {ph: '0', attrs: 'inputmode="decimal"'})}
    ${field('tz', t('b.tz'), cur.tz, {attrs: 'list="bkzones"', ph: `UTC${off < 0 ? '−' : '+'}${Math.abs(off)}`, max: 64, hint: t('b.tzhint')})}${field('due_days', t('b.duedays'), cur.due_days || '', {type: 'number', attrs: 'min="0" max="365"', ph: '—'})}
    ${field('contact', t('b.contact'), cur.contact)}${field('email', t('b.email'), cur.email, {type: 'email'})}
    ${field('tax_id', t('b.taxid'), cur.tax_id)}${field('note', main('blk.col_note'), cur.note, {max: 1000})}
    ${field('address', t('b.address'), cur.address, {area: 2, wide: true, max: 512})}
    ${c ? `<label class="afcheck afwide"><input type="checkbox" name="disabled" ${cur.disabled ? 'checked' : ''}>${esc(t('b.stopped'))}</label>` : ''}</div>
    <datalist id="bkcur">${CURRENCIES.map(x => `<option value="${x}">`).join('')}</datalist><datalist id="bkzones">${zones.map(z => `<option value="${esc(z)}">`).join('')}</datalist>`, {
    save: async v => {
      const tax = v.tax.trim() ? shiftDec(v.tax, -2) : '';
      if (tax === null) throw new Error(t('b.badnumber', {f: t('b.taxpct')}));
      const currency = v.currency.trim().toUpperCase();
      await call('POST', m.put, {...cur, name: v.name.trim(), id: v.id.trim(), currency, exponent: c && c.currency === currency ? c.exponent : digits(currency),
        tax_rate: tax === '0' ? '' : tax, tz: v.tz.trim(), due_days: +v.due_days || 0, contact: v.contact.trim(), email: v.email.trim(), tax_id: v.tax_id.trim(),
        note: v.note.trim(), address: v.address.trim(), disabled: !!v.disabled});
      toast(t('b.saved'));
      return v.id.trim();
    }});
}

async function issuerDialog(cur) {
  return dlg(t('b.issuer'), `<p class="muted">${esc(t('b.issuersub'))}</p><div class="aform">${field('name', t('b.issuername'), cur.name, {req: true, wide: true})}
    ${field('tax_id', t('b.taxid'), cur.tax_id)}${field('contact', t('b.contact'), cur.contact)}${field('address', t('b.address'), cur.address, {area: 2, wide: true, max: 512})}
    ${field('bank', t('b.bank'), cur.bank, {area: 3, wide: true, max: 1000})}${field('footer', t('b.footer'), cur.footer, {area: 2, wide: true, max: 1000})}</div>`,
  {save: async v => { await call('POST', 'billing/issuer', v); toast(t('b.saved')); }});
}

const payDialog = (m, r) => dlg(`${t('b.addpay')} · ${r.number}`, `<div class="aform">${field('text', `${t('b.amount')} (${r.invoice.currency})`, ((r.invoice.total - r.paid) / 10 ** r.invoice.exponent).toFixed(r.invoice.exponent), {req: true, attrs: 'inputmode="decimal"'})}
  ${field('on', t('b.payday'), today(r.customer), {type: 'date', req: true})}${field('note', main('blk.col_note'), '', {wide: true, max: 500})}</div>`,
  {save: async v => { await call('POST', m.api + 'payments', {number: r.number, text: v.text.trim(), on: v.on, note: v.note.trim()}); toast(t('b.saved')); }});

// ------------------------------------------------------------ the desk
const view = {};
const recRow = (m, r, pick, plain) => ({go: `${m.root}invoices/${enc(r.number)}`, cells: [
  `<b>${esc(r.number)}</b>${r.partial ? ' ' + chip('warn', t('b.partial')) : ''}`, ...(plain ? [] : [`${esc(r.customer?.name || r.invoice.customer)}${sub(esc(r.contract?.name || r.invoice.contract))}`]), esc(span(r.invoice, r.customer)),
  `<b>${esc(money(r.invoice.total, r.invoice))}</b>${r.status === 'frozen' && r.paid && r.paid !== r.invoice.total ? sub(esc(t('b.paidof', {a: money(r.paid, r.invoice)}))) : ''}`, r.due ? esc(fday(r.due)) : '<span class="muted">—</span>', stateChip(r), ...(pick ? [pick] : [])]});
const recHeads = (m, plain) => [[t('b.number')], ...(plain ? [] : [[t(m.party)]]), [t('b.cycle')], [t('b.total'), 'num'], [t('b.due')], ['', 'lgend']];
const openRow = (m, o, pick, plain) => {
  const c = cust(o.customer), k = contractOf(o.contract), inv = o.invoice, bad = inv ? problems(inv) : [];
  const share = inv && o.running ? Math.min(1, Math.max(0, (Date.now() - new Date(inv.from)) / (new Date(inv.to) - new Date(inv.from)))) : 0;
  return {go: `${m.root}preview/${enc(o.contract)}/${o.cycle}`, cells: [...(pick ? [pick] : []),
    ...(plain ? [] : [`<b>${esc(c.name)}</b>${sub(esc(k?.name || o.contract))}`]), `${inv ? esc(span(inv, c)) : esc(fday(o.cycle))}${o.running ? `<div class="blsub"><span class="lgbar"><i style="width:${share * 100}%"></i></span> ${nf(share * 100)}%</div>` : ''}`,
    inv ? `<b>${esc(money(inv.total, inv))}</b>` : '—', o.error ? chip('bad', o.error) : bad.length ? `${chip('warn', t('b.incomplete'))}${sub(esc(bad[0]) + (bad.length > 1 ? ' …' : ''))}` : chip(o.running ? 'info' : 'ok', t(o.running ? 'b.running' : 'b.ready'))]};
};
const openHeads = (m, pick, plain) => [...(pick ? [['']] : []), ...(plain ? [] : [[t(m.party)]]), [t('b.cycle')], [t('b.total'), 'num'], ['', 'lgend']];

view.desk = async (el, m) => {
  const d = await get('billing/desk');
  const ended = d.open.filter(o => !o.running), running = d.open.filter(o => o.running);
  const ok = o => o.invoice && o.invoice.complete && !o.error;
  const due = d.invoices.filter(r => ['open', 'part', 'overdue'].includes(r.pay)), late = due.filter(r => r.pay === 'overdue');
  const owed = r => r.invoice.total - r.paid;
  due.sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
  const step = (done, text, act, label) => `<li class="${done ? 'done' : ''}">${chip(done ? 'ok' : '', done ? '✓' : '·')} <span>${esc(text)}</span>${done ? '' : btn(act, label)}</li>`;
  el.innerHTML = (B.contracts.length ? kpis([
    kpi(t('b.toissue'), nf(ended.length), sums(ended, o => o.invoice?.total)), kpi(t('b.sofar'), sums(running, o => o.invoice?.total), esc(t('b.contracts_n', {n: nf(running.length)}))),
    kpi(t('b.receivable'), sums(due, owed), esc(t('b.invoices_n', {n: nf(due.length)}))), kpi(t('b.pay.overdue'), late.length ? sums(late, owed) : nf(0), esc(t('b.invoices_n', {n: nf(late.length)})), late.length ? 'bad' : '')])
    : panel(esc(t('b.start')), `<ol class="bksteps">${step(!!d.issuer.name, t('b.s_issuer'), 'issuer', t('b.edit'))}${step(B.products.length > 0, t('b.s_products'), 'products', main('nav.names'))}${step(B.customers.length > 0, t('b.s_customer'), 'party', t(m.add))}${step(false, t('b.s_contract'), 'contract', t('b.newcontract'))}</ol>`))
    + (B.contracts.length ? `${!d.issuer.name ? `<div class="lgnote">${esc(t('b.noissuer'))} ${btn('issuer', t('b.edit'), 'sm')}</div>` : ''}
    ${panel(esc(t('b.toissue')), table(openHeads(m, true), ended.map((o, i) => openRow(m, o, `<input type="checkbox" data-pick="${i}" ${ok(o) ? 'checked' : 'disabled'} aria-label="${esc(o.contract)}">`)), t('b.noneissue')),
      ended.some(ok) ? `<button type="button" class="btn primary" id="bkRun"></button>` : '')}
    ${panel(esc(t('b.receivable')), table([...recHeads(m), ['']], due.map(r => recRow(m, r, `<button type="button" class="btn sm" data-pay="${esc(r.number)}">${esc(t('b.addpay'))}</button>`)), t('b.nonedue')), d.issuer.name ? btn('issuer', t('b.issuer')) : '')}
    ${panel(esc(t('b.sofar')), table(openHeads(m), running.map(o => openRow(m, o)), t('b.nonerunning')) + (d.settled ? `<p class="blnote">${esc(t('b.settled', {t: when(d.settled)}))}</p>` : ''))}` : '');
  act(el, {issuer: async () => { if (await issuerDialog(d.issuer)) render(); }, products: () => { state.v = 'names'; state.lt = 'product'; render(true); },
    party: async () => { const id = await partyDialog(m); if (id) go('customers/' + enc(id)); },
    contract: async () => { const id = B.customers.length ? B.customers[0].id : await partyDialog(m); if (id) go('contracts/new/' + enc(id)); }});
  $$('[data-pay]', el).forEach(b => b.onclick = async e => { e.stopPropagation(); if (await payDialog(m, due.find(r => r.number === b.dataset.pay))) render(); });
  const run = $('#bkRun', el), picked = () => $$('[data-pick]', el).filter(x => x.checked).map(x => ended[+x.dataset.pick]);
  if (!run) return;
  const label = () => { const n = picked().length; run.textContent = t('b.issue_n', {n: nf(n)}); run.disabled = !n; };
  $$('[data-pick]', el).forEach(x => x.onchange = label);
  label();
  run.onclick = async () => {
    const list = picked();
    const r = await dlg(t('b.issue'), `<p>${esc(t('b.issueask', {n: nf(list.length)}))}</p><p><b>${sums(list, o => o.invoice.total)}</b></p>`, {ok: t('b.issue'),
      save: () => call('POST', 'billing/invoices/run', {cycles: list.map(o => ({contract: o.contract, cycle: o.cycle}))})});
    if (!r) return;
    const bad = r.results.filter(x => x.error);
    toast(t('b.issued_n', {n: nf(r.issued)}));
    if (bad.length) await dlg(t('b.notissued'), `<table class="bltab"><tbody>${bad.map(x => `<tr><td>${esc(x.contract)}</td><td>${esc(x.cycle)}</td><td>${esc(x.error)}</td></tr>`).join('')}</tbody></table>`, {ok: t('b.ok'), save: async () => true});
    render();
  };
};
const act = (el, map) => $$('[data-act]', el).forEach(b => b.onclick = async e => {
  e.stopPropagation();
  b.disabled = true;
  try { await map[b.dataset.act]?.(b); } catch (x) { toast(x.message); } finally { b.disabled = false; }
});

// ------------------------------------------------------------ customers and suppliers
const keep = {q: '', st: '', iq: ''};   // what the lists were narrowed to, while the program runs
function partyRows(m, d) {
  return B.customers.map(c => {
    const ks = B.contracts.filter(k => k.customer === c.id), open = d.open.filter(o => o.customer === c.id), recs = d.invoices.filter(r => r.invoice.customer === c.id);
    return {c, ks, open: open.filter(o => o.running), wait: open.filter(o => !o.running), due: recs.filter(r => ['open', 'part', 'overdue'].includes(r.pay))};
  });
}
const partyTable = (m, rows) => table([[t(m.party)], [t('b.contracts')], [t('b.sofar'), 'num'], [t(m === SELL ? 'b.receivable' : 'b.payable'), 'num'], ['', 'lgend']], rows.map(x => ({go: `${m.root}customers/${enc(x.c.id)}`, cells: [
  `<b>${esc(x.c.name)}</b>${sub(esc(x.c.id), esc(x.c.currency))}`, x.ks.length ? x.ks.map(k => `<div>${esc(k.name)}</div>`).slice(0, 3).join('') + (x.ks.length > 3 ? `<div class="blsub">+${nf(x.ks.length - 3)}</div>` : '') : `<span class="muted">${esc(t('b.nocontract'))}</span>`,
  sums(x.open, o => o.invoice?.total), x.due.length ? sums(x.due, r => r.invoice.total - r.paid) : '—',
  x.c.disabled ? chip('', t('b.stopped')) : x.due.some(r => r.pay === 'overdue') ? chip('bad', t('b.pay.overdue')) : x.wait.length ? chip('warn', t(m.wait_n, {n: nf(x.wait.length)})) : '']})), t('b.nomatch'));

view.customers = async (el, m, id) => {
  if (id) return partyPage(el, m, id);
  const d = await get(m.api + 'desk');
  const billed = new Set(B.contracts.filter(k => !k.disabled).flatMap(k => (k.items || []).flatMap(i => i.objects)));
  const loose = m.objects(B).filter(o => !billed.has(o));
  const draw = () => {
    const q = keep.q.trim().toLowerCase();
    $('#bkList', el).innerHTML = partyTable(m, partyRows(m, d).filter(x => !q || [x.c.name, x.c.id, x.c.contact, x.c.note, ...x.ks.flatMap(k => [k.id, k.name, ...(k.items || []).flatMap(i => i.objects)])].some(s => (s || '').toLowerCase().includes(q))));
    links($('#bkList', el));
  };
  el.innerHTML = `<div class="bltool"><input id="bkQ" type="search" placeholder="${esc(main('bill.search'))}" aria-label="${esc(main('bill.search'))}" value="${esc(keep.q)}"><span class="grow"></span>${btn('new', t(m.add), 'primary')}</div>
    <div class="panel">${loose.length && B.contracts.length ? `<div class="lgnote">${esc(t('b.unbilled', {n: nf(loose.length)}))} ${loose.slice(0, 8).map(o => `<b>${esc(o)}</b>`).join(', ')}${loose.length > 8 ? ' …' : ''}</div>` : ''}<div id="bkList">${B.customers.length ? '' : `<div class="empty">${esc(t('b.nocust'))}</div>`}</div></div>`;
  if (B.customers.length) { draw(); $('#bkQ', el).oninput = e => { keep.q = e.target.value; draw(); }; }
  act(el, {new: async () => { const nid = await partyDialog(m); if (nid) go(`${m.root}customers/${enc(nid)}`); }});
};

async function partyPage(el, m, id) {
  const c = B.customers.find(x => x.id === id);
  if (!c) { el.innerHTML = back(m.root + (m === SELL ? 'customers' : 'margin'), t(m.parties)) + `<div class="panel"><div class="empty">${esc(t('b.gone'))}</div></div>`; return; }
  const [d, all] = await Promise.all([get(m.api + 'desk'), get(m.api + 'invoices')]);
  const x = partyRows(m, d).find(r => r.c.id === id), recs = all.filter(r => r.invoice.customer === id).sort((a, b) => b.invoice.from.localeCompare(a.invoice.from) || b.version - a.version);
  const last = recs.find(r => r.status === 'frozen');
  const facts = [c.contact, c.email, c.address, c.tax_id && `${t('b.taxid')} ${c.tax_id}`, c.note].filter(Boolean);
  el.innerHTML = `${back(m.root + (m === SELL ? 'customers' : 'margin'), t(m.parties))}
    ${panel(`${esc(c.name)} ${c.disabled ? chip('', t('b.stopped')) : ''}`, `<div class="muted">${esc([c.id, c.currency, c.tax_rate ? `${t('b.tax')} ${dnum(shiftDec(c.tax_rate, 2))}%` : '', c.tz || `UTC${c.tz_seconds < 0 ? '−' : '+'}${Math.abs(c.tz_seconds / 3600)}`, c.due_days ? t('b.duein', {n: nf(c.due_days)}) : ''].filter(Boolean).join(' · '))}</div>${facts.length ? `<div class="muted">${facts.map(esc).join(' · ')}</div>` : ''}`, btn('edit', t('b.edit')))}
    ${kpis([kpi(t('b.sofar'), sums(x.open, o => o.invoice?.total), esc(t('b.contracts_n', {n: nf(x.open.length)}))), kpi(t(m.wait), nf(x.wait.length), sums(x.wait, o => o.invoice?.total)),
      kpi(t(m === SELL ? 'b.receivable' : 'b.payable'), x.due.length ? sums(x.due, r => r.invoice.total - r.paid) : '—', esc(t('b.invoices_n', {n: nf(x.due.length)})), x.due.some(r => r.pay === 'overdue') ? 'bad' : ''), kpi(t('b.lastbill'), last ? esc(money(last.invoice.total, last.invoice)) : '—', last ? esc(span(last.invoice, c)) : '')])}
    ${panel(esc(t('b.contracts')), table([[t('b.contract')], [t(m.objs)], [t('b.term')], [t('b.sofar'), 'num'], ['', 'lgend']], x.ks.map(k => ({go: `${m.root}contracts/${enc(k.id)}`, cells: [
      `<b>${esc(k.name)}</b>${sub(esc(k.id))}`, `${esc([...new Set((k.items || []).flatMap(i => i.objects))].join(', ') || '—')}${sub(...(k.items || []).slice(0, 1).map(i => esc(ruleText(i.rule))))}`, esc(termOf(k)), sums(x.open.filter(o => o.contract === k.id), o => o.invoice?.total), contractChip(k, c)]})), t('b.nocontract')), btn('contract', t('b.newcontract'), x.ks.length ? '' : 'primary'))}
    ${x.wait.length ? panel(esc(t(m.wait)), table(openHeads(m), x.wait.map(o => openRow(m, o)), '')) : ''}
    ${panel(esc(t(m.bills)), table(recHeads(m), recs.map(r => recRow(m, r)), t('b.nobills')))}`;
  act(el, {edit: async () => { if (await partyDialog(m, c)) render(); }, contract: () => go(`${m.root}contracts/new/${enc(id)}`)});
}
const termOf = k => `${fday(k.start)} – ${k.end ? fday(addDays(k.end, -1)) : t('b.noend')}`;
const contractChip = (k, c) => { const d = today(c); return k.disabled ? chip('', t('b.stopped')) : k.end && k.end <= d ? chip('', t('b.ended')) : k.start > d ? chip('info', t('b.notyet')) : chip('ok', t('b.inforce')); };

// ------------------------------------------------------------ contracts
view.contracts = async (el, m, id, arg) => {
  if (id === 'new') return contractForm(el, m, null, arg);
  const k = contractOf(id);
  if (!k) { el.innerHTML = back(m.root + 'customers', t(m.parties)) + `<div class="panel"><div class="empty">${esc(t('b.gone'))}</div></div>`; return; }
  if (arg === 'edit') return contractForm(el, m, k);
  const c = cust(k.customer), [d, recs] = await Promise.all([get(m.api + 'desk'), get(m.api + 'invoices?contract=' + enc(id))]);
  const open = d.open.filter(o => o.contract === id);
  recs.sort((a, b) => b.invoice.from.localeCompare(a.invoice.from) || b.version - a.version);
  const r1 = i => `<b>${esc(i.name)}</b>${sub(esc(i.objects.join(', ')), i.objects.length > 1 ? esc(t('b.c_' + i.combine)) : '')}`;
  el.innerHTML = `${back(`${m.root}customers/${enc(c.id)}`, c.name)}
    ${panel(`${esc(k.name)} ${contractChip(k, c)}`, `<div class="muted">${esc([k.id, termOf(k), t('b.cyclefrom', {n: nf(k.cycle_day || 1)})].join(' · '))}</div>
      ${table([[t('b.line')], [t('b.how')], [t('b.price')], [t('b.minimum'), 'num'], [t('b.rounding')]], (k.items || []).map(i => ({cells: [r1(i), `${esc(ruleText(i.rule))}${i.prorate ? sub(esc(t('b.prorate'))) : ''}`,
        `${esc(tierText(i.rule, c.currency))}${(i.rule.tiers || []).length > 1 ? sub(esc(t('b.t_' + i.rule.tier_mode))) : ''}`, i.rule.minimum ? esc(qty(i.rule.minimum, i.rule.unit)) : '—', esc(roundText(i.rule))]})), t('b.noitems'))}
      ${(k.fees || []).length ? `<h3 class="blh3">${esc(t('b.fees'))}</h3>${table([[t('b.name')], [t('b.amount'), 'num'], ['']], k.fees.map(f => ({cells: [esc(f.name), esc(price(f.amount, c.currency)), esc([t(f.once ? 'b.once' : 'b.monthly'), f.prorate && !f.once ? t('b.prorate') : ''].filter(Boolean).join(' · '))]})), '')}` : ''}
      ${(k.adjust || []).length ? `<h3 class="blh3">${esc(t('b.adjusts'))}</h3>${table([[t('b.name')], [t('b.amount'), 'num']], k.adjust.map(a => ({cells: [esc(a.name), esc(a.kind === 'percent' ? `${a.value.replace('-', '−')}%` : price(a.value, c.currency))]})), '')}` : ''}`, btn('edit', t('b.edit')))}
    ${panel(esc(t('b.cycles')), `${open.length ? table(openHeads(m, false, true), open.map(o => openRow(m, o, '', true)), '') : ''}<form class="blctl" id="bkAt"><label class="bllab">${esc(t('b.dayin'))} <input type="date" required min="${esc(k.start)}" name="at" value="${esc(open[0]?.cycle || recs[0]?.cycle || k.start)}"></label><button class="btn">${esc(t('b.preview'))}</button></form>`)}
    ${panel(esc(t(m.bills)), table(recHeads(m, true), recs.map(r => recRow(m, r, '', true)), t('b.nobills')))}`;
  act(el, {edit: () => go(`${m.root}contracts/${enc(id)}/edit`)});
  $('#bkAt', el).onsubmit = e => { e.preventDefault(); go(`${m.root}preview/${enc(id)}/${e.target.elements.at.value}`); };
};
const roundText = r => t('b.r_' + r.round) + ' · ' + t('b.places', {n: nf(r.decimals || 0)});

const RATES = ['mbps', 'gbps', 'kbps'], VOLUMES = ['gb', 'tb', 'gib', 'tib', 'mb'];
// the form works on a copy of the contract; every field names its place in it
function contractForm(el, m, k0, custId) {
  const c = cust(k0 ? k0.customer : custId), places = c.exponent ?? 2;
  const newItem = () => ({name: '', objects: [], combine: 'pool', prorate: true, rule: {measure: 'percentile', percentile: '95', direction: 'greater', unit: 'mbps', round: 'nearest', decimals: 2, tier_mode: 'graduated', tiers: [{price: ''}]}});
  const k = k0 ? structuredClone(k0) : {id: nextId(B.contracts, m === SELL ? 'K' : 'P'), customer: c.id, name: '', start: today(c).slice(0, 8) + '01', cycle_day: 1, items: [newItem()], fees: [], adjust: []};
  k.items ||= []; k.fees ||= []; k.adjust ||= [];
  const objs = m.objects(B), mine = new Set((k0?.items || []).flatMap(i => i.objects)), used = new Map();
  B.contracts.filter(x => x.id !== k.id && !x.disabled).forEach(x => (x.items || []).forEach(i => i.objects.forEach(o => used.set(o, x.id))));
  const opt = (list, v) => list.map(([a, s]) => `<option value="${esc(a)}" ${String(a) === String(v ?? '') ? 'selected' : ''}>${esc(s)}</option>`).join('');
  const inp = (path, v, o = {}) => `<input data-f="${path}" value="${esc(v ?? '')}" ${o.type ? `type="${o.type}"` : ''} ${o.num ? 'inputmode="decimal"' : ''} ${o.req ? 'required' : ''} ${o.attrs || ''} maxlength="${o.max || 128}" placeholder="${esc(o.ph || '')}" aria-label="${esc(o.lab || '')}" autocomplete="off">`;
  const sel = (path, list, v, lab) => `<select data-f="${path}" aria-label="${esc(lab || '')}">${opt(list, v)}</select>`;
  const fld = (lab, html, cls) => `<label class="afield ${cls || ''}"><span>${esc(lab)}</span>${html}</label>`;
  const item = (it, i) => {
    const p = `items.${i}`, r = it.rule, vol = r.measure === 'volume', u = UNIT[r.unit], many = r.tiers.length > 1;
    let from = '0';
    const names = [...new Set([...objs, ...it.objects])];
    return `<fieldset class="bkitem"><legend>${esc(t('b.line'))} ${nf(i + 1)}</legend><button type="button" class="btn sm bkrm" data-rm="items.${i}">${esc(t('b.remove'))}</button>
      <div class="aform bkform">${fld(t('b.linename'), inp(p + '.name', it.name, {req: true, ph: t('b.lineph')}), 'bk2')}
      ${it.objects.length > 1 ? fld(t('b.combine'), sel(p + '.combine', ['pool', 'separate'].map(x => [x, t('b.c_' + x)]), it.combine)) : ''}
      <div class="afwide"><div class="bklab">${esc(t(m.objs))}</div><div class="bkobjs">${names.map(o => `<label class="afcheck"><input type="checkbox" data-obj="${i}" value="${esc(o)}" ${it.objects.includes(o) ? 'checked' : ''}> ${esc(o)}${used.has(o) && !mine.has(o) ? ` <span class="muted">(${esc(used.get(o))})</span>` : ''}</label>`).join('') || `<span class="muted">${esc(t(m === SELL ? 'b.noproducts' : 'b.nolinks'))}</span>`}</div></div>
      ${fld(t('b.measure'), sel(p + '.rule.measure', ['percentile', 'peak', 'avg', 'volume'].map(x => [x, x === 'percentile' ? t('b.percentile') : t('b.m_' + x)]), r.measure))}
      ${r.measure === 'percentile' ? fld(t('b.pct'), inp(p + '.rule.percentile', r.percentile || '95', {num: true, req: true})) : ''}
      ${fld(t('b.direction'), sel(p + '.rule.direction', (vol ? ['total', 'in', 'out', 'greater'] : ['greater', 'max', 'in', 'out', 'total']).concat(vol && r.direction === 'max' ? ['max'] : []).map(x => [x, t('b.d_' + x)]), r.direction))}
      ${fld(t('b.unit'), sel(p + '.rule.unit', (vol ? VOLUMES : RATES).map(x => [x, UNIT[x]]), r.unit))}
      ${fld(`${t('b.minimum')} (${u})`, inp(p + '.rule.minimum', r.minimum, {num: true, ph: '—'}))}
      <div class="afield"><span>${esc(t('b.rounding'))}</span><div class="bkpair">${sel(p + '.rule.round', ['nearest', 'up', 'down'].map(x => [x, t('b.r_' + x)]), r.round, t('b.rounding'))}${sel(p + '.rule.decimals', [...new Set([0, 1, 2, 3, r.decimals || 0])].map(x => [x, t('b.places', {n: nf(x)})]), r.decimals || 0, t('b.rounding'))}</div></div>
      <div class="afwide"><div class="bklab">${esc(t('b.price'))} (${esc(c.currency)} / ${u})</div>${r.tiers.map((x, n) => {
        const last = n === r.tiers.length - 1, start = from; from = x.upto || from;
        return `<div class="bktier">${many ? `<span class="muted">${esc(last ? t('b.above', {q: `${dnum(start || 0)} ${u}`}) : t('b.upto', {q: dnum(start || 0)}))}</span>${last ? '' : `${inp(`${p}.rule.tiers.${n}.upto`, x.upto, {num: true, req: true, lab: t('b.upto', {q: ''})})}<span class="muted">${u}</span>`}` : ''}
          ${inp(`${p}.rule.tiers.${n}.price`, x.price, {num: true, req: true, ph: t('b.price'), lab: t('b.price')})}${many ? `<button type="button" class="btn sm" data-rm="${p}.rule.tiers.${n}" aria-label="${esc(t('b.remove'))}">×</button>` : ''}</div>`; }).join('')}
        <div class="bktier"><button type="button" class="btn sm" data-tier="${i}">${esc(t('b.addtier'))}</button>${many ? sel(p + '.rule.tier_mode', ['graduated', 'volume'].map(x => [x, t('b.t_' + x)]), r.tier_mode, t('b.price')) : ''}</div></div>
      ${vol ? '' : `<label class="afcheck afwide"><input type="checkbox" data-f="${p}.prorate" ${it.prorate ? 'checked' : ''}>${esc(t('b.prorate'))}</label>`}</div></fieldset>`;
  };
  // a discount is typed as a positive figure, with what it is beside it
  const adjKind = a => a.kind + (String(a.value).startsWith('-') || (a.value === '' && a.off) ? '-' : '+');
  const draw = () => {
    const fresh = !k0;
    $('#bkForm', el).innerHTML = `<div class="panel bkpanel"><div class="aform bkform">${fld(t('b.contractname'), inp('name', k.name, {req: true}))}${fld(t('b.id'), inp('id', k.id, {req: true, max: 64, attrs: `pattern="[A-Za-z0-9][A-Za-z0-9._\\-]*" ${fresh ? '' : 'readonly'}`}))}
      ${fld(t('b.firstday'), inp('start', k.start, {type: 'date', req: true}))}${fld(t('b.lastday'), inp('_last', k.end ? addDays(k.end, -1) : '', {type: 'date'}))}
      ${fld(t('b.cycleday'), inp('cycle_day', k.cycle_day || 1, {type: 'number', req: true, attrs: 'min="1" max="28"'}))}${fresh ? '' : `<label class="afcheck"><input type="checkbox" data-f="disabled" ${k.disabled ? 'checked' : ''}>${esc(t('b.stopped'))}</label>`}</div></div>
      ${panel(esc(t('b.lines')), k.items.map(item).join('') || `<p class="muted">${esc(t('b.noitems'))}</p>`, `<button type="button" class="btn" data-add="items">${esc(t('b.addline'))}</button>`)}
      ${panel(esc(t('b.fees')), k.fees.map((f, i) => `<div class="bkrow">${inp(`fees.${i}.name`, f.name, {req: true, ph: t('b.name'), lab: t('b.name')})}${inp(`fees.${i}.amount`, f.amount, {req: true, num: true, ph: `${t('b.amount')} (${c.currency})`, lab: t('b.amount')})}
        ${sel(`fees.${i}.once`, [['', t('b.monthly')], ['1', t('b.once')]], f.once ? '1' : '', t('b.fees'))}${f.once ? '<span></span>' : `<label class="afcheck"><input type="checkbox" data-f="fees.${i}.prorate" ${f.prorate ? 'checked' : ''}>${esc(t('b.prorate'))}</label>`}<button type="button" class="btn sm" data-rm="fees.${i}" aria-label="${esc(t('b.remove'))}">×</button></div>`).join('') || `<p class="muted">${esc(t('b.nofees'))}</p>`, `<button type="button" class="btn" data-add="fees">${esc(t('b.addfee'))}</button>`)}
      ${panel(esc(t('b.adjusts')), k.adjust.map((a, i) => `<div class="bkrow">${inp(`adjust.${i}.name`, a.name, {req: true, ph: t('b.name'), lab: t('b.name')})}${inp(`adjust.${i}._abs`, String(a.value).replace('-', ''), {req: true, num: true, ph: t('b.amount'), lab: t('b.amount')})}
        ${sel(`adjust.${i}._kind`, [['percent-', t('b.offpct')], ['percent+', t('b.onpct')], ['amount-', `${t('b.offamt')} (${c.currency})`], ['amount+', `${t('b.onamt')} (${c.currency})`]], adjKind(a), t('b.adjusts'))}<span></span><button type="button" class="btn sm" data-rm="adjust.${i}" aria-label="${esc(t('b.remove'))}">×</button></div>`).join('') || `<p class="muted">${esc(t('b.noadj'))}</p>`, `<button type="button" class="btn" data-add="adjust">${esc(t('b.addadj'))}</button>`)}`;
  };
  const home = k0 ? `${m.root}contracts/${enc(k0.id)}` : `${m.root}customers/${enc(c.id)}`;
  el.innerHTML = `${back(home, k0 ? k0.name : c.name)}<h2 class="bktitle">${esc(k0 ? `${t('b.edit')} · ${k0.name}` : `${t('b.newcontract')} · ${c.name}`)}</h2>
    <form id="bkEdit"><div id="bkForm"></div><div class="afmsg" role="alert"></div><div class="afbtns bksave"><button type="button" class="btn" data-go="${esc(home)}">${esc(main('nm.cancel'))}</button><button class="btn primary" type="submit">${esc(main('src.save'))}</button></div></form>`;
  draw();
  const form = $('#bkEdit', el), msg = s => { $('.afmsg', form).textContent = s; };
  const REDRAW = /measure$|\.unit$|\.once$/, FIGURES = ['price', 'upto', 'minimum', 'amount', 'percentile'];
  // the form is drawn again with the cursor where it was
  const redraw = x => { const q = x.dataset.f ? `[data-f="${x.dataset.f}"]` : `[data-obj="${x.dataset.obj}"][value="${CSS.escape(x.value)}"]`; draw(); $(q, el)?.focus(); };
  const tierText = (tiers, n, u) => { const q = dnum(tiers[n - 1]?.upto || 0); return n === tiers.length - 1 ? t('b.above', {q: `${q} ${u}`}) : t('b.upto', {q}); };
  form.oninput = form.onchange = e => {
    const x = e.target, path = x.dataset.f, val = x.type === 'checkbox' ? x.checked : x.value.trim();
    if (x.dataset.obj) {
      const it = k.items[+x.dataset.obj];
      it.objects = val ? [...new Set([...it.objects, x.value])] : it.objects.filter(o => o !== x.value);
      if (e.type === 'change') redraw(x);
      return;
    }
    if (!path) return;
    const keys = path.split('.'), leaf = keys.pop(), at = keys.reduce((o, n) => o[n], k);
    if (leaf === '_last') k.end = val ? addDays(val, 1) : '';
    else if (leaf === '_abs' || leaf === '_kind') {
      const abs = leaf === '_abs' ? normNum(val).replace(/^-/, '') : String(at.value).replace('-', ''), kind = leaf === '_kind' ? val : adjKind(at);
      at.kind = kind.slice(0, -1); at.off = kind.endsWith('-'); at.value = abs === '' ? '' : (at.off ? '-' : '') + abs;
    } else at[leaf] = leaf === 'cycle_day' || leaf === 'decimals' ? +val : leaf === 'once' ? val === '1' : FIGURES.includes(leaf) ? normNum(val) : val;
    // what will be saved is what stands in the box
    if (e.type === 'change' && FIGURES.includes(leaf)) x.value = at[leaf];
    else if (e.type === 'change' && leaf === '_abs') x.value = String(at.value).replace('-', '');
    if (leaf === 'measure') { const vol = val === 'volume'; if (vol !== VOLUMES.includes(at.unit)) { at.unit = vol ? 'gb' : 'mbps'; at.direction = vol ? 'total' : 'greater'; } }
    // a tier's end is where the next begins; drawing the form here would take
    // the button away that the click which left the field was meant for
    if (leaf === 'upto') { const n = +keys[4] + 1, rule = k.items[+keys[1]].rule; x.closest('.bktier').nextElementSibling.querySelector('span').textContent = tierText(rule.tiers, n, UNIT[rule.unit]); }
    if (e.type === 'change' && REDRAW.test(path)) redraw(x);
  };
  form.addEventListener('click', e => {
    const b = e.target.closest('[data-add],[data-rm],[data-tier]');
    if (!b) return;
    if (b.dataset.add) k[b.dataset.add].push({items: newItem, fees: () => ({name: '', amount: '', once: false, prorate: true}), adjust: () => ({name: '', kind: 'percent', value: '', off: true})}[b.dataset.add]());
    else if (b.dataset.tier) { const ts = k.items[+b.dataset.tier].rule.tiers; ts.splice(ts.length - 1, 0, {upto: '', price: ts[ts.length - 1].price}); }
    else { const keys = b.dataset.rm.split('.'), n = +keys.pop(), list = keys.reduce((o, x) => o[x], k); list.splice(n, 1); if (keys.includes('tiers')) delete list[list.length - 1].upto; }
    draw();
  });
  form.onsubmit = async e => {
    e.preventDefault(); msg('');
    const ids = new Set([...k.items, ...k.fees, ...k.adjust].map(x => x.id).filter(Boolean));
    const name = (x, pre) => { if (!x.id) { let n = 1; while (ids.has(pre + n)) n++; x.id = pre + n; ids.add(x.id); } return x.id; };
    if (k.items.some(i => !i.objects.length)) return msg(t('b.pickobject'));
    const body = {...k, items: k.items.map(i => ({...i, id: name(i, 'i'), prorate: i.rule.measure === 'volume' ? false : !!i.prorate, rule: {...i.rule, id: i.rule.id || 'r' + i.id, exponent: places, minimum: i.rule.minimum || undefined, percentile: i.rule.measure === 'percentile' ? i.rule.percentile : undefined}})),
      fees: k.fees.map(f => ({id: name(f, 'f'), name: f.name, amount: f.amount, once: !!f.once, prorate: !f.once && !!f.prorate})), adjust: k.adjust.map(a => ({id: name(a, 'a'), name: a.name, kind: a.kind, value: a.value}))};
    const ok = $('[type=submit]', form); ok.disabled = true;
    try { await call('POST', m.api + 'contracts', body); toast(t('b.saved')); go(`${m.root}contracts/${enc(k.id)}`); }
    catch (x) { msg(x.message); ok.disabled = false; }
  };
}

// ------------------------------------------------------------ invoices
view.invoices = async (el, m, number) => {
  if (number) return invoicePage(el, m, await get(`${m.api}invoice?number=${enc(number)}`));
  const recs = (await get(m.api + 'invoices')).sort((a, b) => b.invoice.from.localeCompare(a.invoice.from) || b.number.localeCompare(a.number));
  const kinds = {'': () => true, due: r => ['open', 'part', 'overdue'].includes(r.pay), overdue: r => r.pay === 'overdue', paid: r => r.pay === 'paid' || r.pay === 'over', void: r => r.status !== 'frozen'};
  const lab = {'': main('fd.all'), due: t('b.pay.open'), overdue: t('b.pay.overdue'), paid: t('b.pay.paid'), void: t('b.withdrawn')};
  const shown = () => { const q = keep.iq.trim().toLowerCase(); return recs.filter(r => kinds[keep.st](r) && (!q || [r.number, r.customer?.name, r.invoice.customer, r.contract?.name, r.invoice.contract].some(s => (s || '').toLowerCase().includes(q)))); };
  const draw = () => {
    const list = shown();
    $('#bkList', el).innerHTML = table(recHeads(m), list.slice(0, 500).map(r => recRow(m, r)), recs.length ? t('b.nomatch') : t('b.nobills')) + (list.length ? `<p class="blnote">${esc(t('b.invoices_n', {n: nf(list.length)}))} · ${sums(list.filter(r => r.status === 'frozen'), r => r.invoice.total)}</p>` : '');
    $$('[data-st]', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.st === keep.st));
    links($('#bkList', el));
  };
  el.innerHTML = `<div class="bltool"><div class="seg" role="group">${Object.keys(kinds).map(s => `<button type="button" data-st="${s}">${esc(lab[s])} <span class="muted">${nf(recs.filter(kinds[s]).length)}</span></button>`).join('')}</div>
    <input id="bkIQ" type="search" placeholder="${esc(main('bill.search'))}" aria-label="${esc(main('bill.search'))}" value="${esc(keep.iq)}"><span class="grow"></span>${recs.length ? btn('csv', main('bill.export')) : ''}</div><div class="panel" id="bkList"></div>`;
  draw();
  $$('[data-st]', el).forEach(b => b.onclick = () => { keep.st = b.dataset.st; draw(); });
  $('#bkIQ', el).oninput = e => { keep.iq = e.target.value; draw(); };
  act(el, {csv: () => {
    const dec = (a, i) => (a / 10 ** i.exponent).toFixed(i.exponent), cell = v => { v = String(v ?? ''); if (/^[=+\-@\t]/.test(v) && !/^-?[\d.]+$/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v; };
    const rows = [['number', 'customer_id', 'customer', 'contract', 'from', 'to', 'currency', 'net', 'tax', 'total', 'paid', 'due', 'status', 'issued'], ...shown().map(r => [r.number, r.invoice.customer, r.customer?.name, r.invoice.contract, isoIn(r.invoice.from, r.customer), isoIn(new Date(r.invoice.to) - 1, r.customer),
      r.invoice.currency, dec(r.invoice.adjusted, r.invoice), dec(r.invoice.tax, r.invoice), dec(r.invoice.total, r.invoice), dec(r.paid, r.invoice), r.due, r.status === 'frozen' ? r.pay : r.status, r.frozen_at])];
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n')], {type: 'text/csv'}));
    a.download = `${m === SELL ? 'invoices' : 'statements'}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }});
};

view.preview = async (el, m, id, cycle) => {
  const k = contractOf(id);
  if (!k) return view.contracts(el, m, id);
  const p = await get(`${m.api}invoices/preview?contract=${enc(id)}&at=${enc(cycle)}`), c = cust(k.customer);
  return invoicePage(el, m, {invoice: p.invoice, points: p.points, customer: c, contract: k, running: p.running, cycle: isoIn(p.invoice.from, c)});
};

function invoicePage(el, m, r) {
  const inv = r.invoice, c = r.customer || cust(inv.customer), k = r.contract || {}, kept = !!r.number, stands = r.status === 'frozen';
  const is = m === SELL ? r.issuer || {} : {};
  const lines = inv.lines.filter(l => l.kind === 'item' || l.kind === 'fee'), adj = inv.lines.filter(l => l.kind === 'adjust'), tax = inv.lines.filter(l => l.kind === 'tax');
  const row = (a, b, cls) => `<tr class="${cls || ''}"><td colspan="3">${esc(a)}</td><td class="num">${esc(b)}</td></tr>`;
  const text = s => esc(s || '').replaceAll('\n', '<br>');
  const state = !kept ? chip(r.running ? 'info' : '', t(r.running ? 'b.running' : 'b.preview')) : stateChip(r);
  el.innerHTML = `${back(k.id ? `${m.root}contracts/${enc(k.id)}` : m.root + 'invoices', k.name || t(m.bills))}
    <div class="bkacts noprint">${!kept && !r.running ? btn('issue', t(m === SELL ? 'b.issue' : 'b.keepit'), 'primary') : ''}${stands && r.pay !== 'paid' ? btn('pay', t('b.addpay'), 'primary') : ''}${kept ? btn('print', t('b.print')) : ''}
      ${kept ? `<a class="btn" href="/api/${m.api}invoice?number=${enc(r.number)}&format=csv">CSV</a><a class="btn" href="/api/${m.api}invoice?number=${enc(r.number)}&format=samples">${esc(t('b.samples'))}</a>` : ''}<span class="grow"></span>
      ${stands ? btn('revise', t('b.revise')) + btn('void', t('b.void'), 'danger') : ''}</div>
    ${r.running ? `<div class="lgnote noprint">${esc(t('b.runningnote', {d: fday(isoIn(new Date(inv.to) - 1, c))}))}</div>` : ''}
    <div class="panel bkinv"><header><div>${is.name ? `<h3>${esc(is.name)}</h3><div>${text(is.address)}</div><div>${is.tax_id ? esc(`${t('b.taxid')} ${is.tax_id}`) : ''}</div><div>${text(is.contact)}</div>` : ''}</div>
      <div class="bkno"><h2>${esc(t(m.bill))} <span class="noprint">${state}</span></h2><dl>${[[t('b.number'), r.number], [t('b.issuedon'), r.frozen_at && fday(isoIn(r.frozen_at, c))], [t('b.cycle'), span(inv, c)], [t('b.due'), r.due && fday(r.due)], [t('b.contract'), k.name]].filter(x => x[1]).map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl></div></header>
    <section><small>${esc(t(m === SELL ? 'b.billto' : 'b.supplier'))}</small><b>${esc(c.name)}</b><div>${text(c.address)}</div><div>${esc([c.contact, c.email].filter(Boolean).join(' · '))}</div><div>${c.tax_id ? esc(`${t('b.taxid')} ${c.tax_id}`) : ''}</div></section>
    ${!inv.complete ? problemBox(inv) : ''}${r.status === 'void' || r.status === 'superseded' ? `<div class="verdict warn">${esc(t('b.st.' + r.status))}${r.void?.reason ? ` · ${esc(r.void.reason)}` : ''}</div>` : ''}${r.reason ? `<div class="verdict">${esc(t('b.reason'))}: ${esc(r.reason)}</div>` : ''}
    <table class="bltab"><thead><tr><th>${esc(t('b.line'))}</th><th class="num">${esc(t('b.qty'))}</th><th class="num">${esc(t('b.price'))}</th><th class="num">${esc(t('b.amount'))}</th></tr></thead><tbody>
      ${lines.map((l, i) => { const [q, u] = (l.quantity || '').split(' '); return `<tr><td><b>${esc(lineText(l))}</b>${sub(l.object && !l.description.includes(l.object) ? esc(l.object) : '', i && lines[i - 1].ref === l.ref && lines[i - 1].object === l.object ? '' : esc(lineNote(l)))}</td><td class="num">${esc(qty(q, u))}</td><td class="num">${l.price ? esc(price(l.price, inv.currency)) : ''}</td><td class="num">${esc(money(l.amount, inv))}</td></tr>`; }).join('') || `<tr><td colspan="4" class="muted">${esc(t('b.noamount'))}</td></tr>`}
      </tbody><tfoot>${adj.length || tax.length ? row(t('b.subtotal'), money(inv.subtotal, inv)) : ''}${adj.map(l => row(l.description, money(l.amount, inv))).join('')}${adj.length && tax.length ? row(t('b.beforetax'), money(inv.adjusted, inv)) : ''}${tax.map(l => row(lineText(l), money(l.amount, inv))).join('')}
      ${row(t(r.running ? 'b.sofar' : 'b.total'), money(inv.total, inv), 'bktotal')}${stands && r.paid ? row(t('b.pay.paid'), money(-r.paid, inv)) + row(t('b.balance'), money(inv.total - r.paid, inv), 'bktotal') : ''}</tfoot></table>
    ${is.bank ? `<section><small>${esc(t('b.payto'))}</small><div>${text(is.bank)}</div></section>` : ''}${is.footer ? `<footer>${text(is.footer)}</footer>` : ''}</div>
    <div id="bkPays"></div>${m === BUY ? '<div id="bkRecon"></div>' : ''}
    ${(r.points || []).length ? panel(esc(t('b.measured')), r.points.slice(0, 12).map(p => chart(p, k, c)).join('') + (r.sha256 ? `<p class="blnote bksha">SHA-256 ${esc(r.sha256)}${r.by ? ' · ' + esc(r.by) : ''}</p>` : '')) : ''}`;
  const issue = async o => call('POST', m.api + 'invoices/freeze', {contract: k.id, at: r.cycle, ...o});
  const done = rec => { toast(t('b.saved')); go(`${m.root}invoices/${enc(rec.number)}`); };
  act(el, {
    print: () => window.print(),
    pay: async () => { if (await payDialog(m, r)) render(); },
    issue: async () => {
      const head = `${esc(c.name)} · ${esc(span(inv, c))}<br><b>${esc(money(inv.total, inv))}</b>`;
      const rec = inv.complete ? await dlg(t('b.issue'), `<p>${head}</p>`, {ok: t('b.issue'), save: () => issue({})})
        : await askReason(t('b.partialtitle'), `${head}<br><br>${problems(inv).map(esc).join('<br>')}<br><br>${esc(t('b.partialask'))}`, t('b.issue'), false, reason => issue({partial: true, reason}));
      if (rec) done(rec);
    },
    // a new version is worked out again: say first what would change
    revise: async () => {
      const p = await get(`${m.api}invoices/preview?contract=${enc(inv.contract)}&at=${enc(r.cycle)}`);
      const rec = await askReason(`${t('b.revise')} · ${r.number}`, `${esc(t('b.revisehelp'))}<br><b>${esc(money(inv.total, inv))} → ${esc(money(p.invoice.total, p.invoice))}</b>${problems(p.invoice).map(x => `<br>${esc(x)}`).join('')}`, t('b.revise'), false, reason => call('POST', m.api + 'invoices/freeze', {contract: inv.contract, at: r.cycle, revise: true, partial: !p.invoice.complete, reason}));
      if (rec) done(rec);
    },
    void: async () => { if (await askReason(`${t('b.void')} · ${r.number}`, esc(t('b.voidhelp')), t('b.void'), true, reason => call('POST', m.api + 'invoices/void', {number: r.number, reason}))) { toast(t('b.saved')); render(); } }});
  if (stands) payments($('#bkPays', el), m, r);
  if (m === BUY) recon($('#bkRecon', el), r, c);
}

async function payments(box, m, r) {
  const list = (await get(m.api + 'desk')).payments.filter(p => p.contract === r.invoice.contract && p.cycle === r.cycle);
  if (!list.length || !box.isConnected) return;
  box.innerHTML = panel(esc(t('b.payments')), table([[t('b.payday')], [t('b.amount'), 'num'], [main('blk.col_note')], [t('b.actor')], ['', 'lgend']], list.map(p => ({cells: [esc(fday(p.on)), `<b>${esc(money(p.amount, r.invoice))}</b>`, esc(p.note || ''), esc(p.by), `<button type="button" class="btn sm" data-del="${esc(p.id)}">${esc(t('b.remove'))}</button>`]})), ''), '', 'noprint');
  $$('[data-del]', box).forEach(b => b.onclick = async () => {
    if (await askReason(t('b.removepay'), esc(t('b.removepaysub')), t('b.remove'), true, reason => call('DELETE', `${m.api}payments?id=${enc(b.dataset.del)}&reason=${enc(reason)}`))) render();
  });
}

// what the supplier billed for the cycle, beside what the counters say
function recon(box, r, c) {
  const inv = r.invoice, cyc = r.cycle || isoIn(inv.from, c), x = (B.recons || []).find(y => y.contract === inv.contract && y.cycle === cyc);
  const d = x ? x.amount - inv.total : 0, p = x && inv.total ? d / inv.total * 100 : 0;
  box.innerHTML = panel(esc(t('b.recon')), x ? `<div class="kpis blkpis">${kpi(t('b.theirs'), esc(money(x.amount, inv)), esc([x.figure && `${t('b.theirfigure')} ${x.figure}`, x.note].filter(Boolean).join(' · ')))}${kpi(t('b.ours'), esc(money(inv.total, inv)))}
    ${kpi(t('b.diff'), esc(money(d, inv)), `${nf(p, 2)}%`, Math.abs(p) >= 5 ? 'bad' : '')}</div>` : `<p class="muted">${esc(t('b.reconsub'))}</p>`, btn('recon', x ? t('b.edit') : t('b.enter')), 'noprint');
  act(box, {recon: async () => {
    if (await dlg(t('b.recon'), `<div class="aform">${field('text', `${t('b.theirs')} (${inv.currency})`, x ? (x.amount / 10 ** inv.exponent).toFixed(inv.exponent) : '', {req: true, attrs: 'inputmode="decimal"'})}${field('figure', t('b.theirfigure'), x?.figure, {max: 32, ph: '412.5 Mbps'})}${field('note', main('blk.col_note'), x?.note, {wide: true, max: 500})}</div>`,
      {save: async v => { await call('POST', 'cost/recon', {contract: inv.contract, cycle: cyc, text: v.text.trim(), figure: v.figure.trim(), note: v.note.trim()}); toast(t('b.saved')); }})) render();
  }});
}

// the 5-minute rates behind a line, with the figure they were billed at
const bps = v => window.T66.fmtBps(v);
function chart(p, k, c) {
  const W = innerWidth < 700 ? 420 : 960, H = 170, L = 4, R = 4, T = 16, BT = 20, n = p.in.length;
  if (!n) return '';
  const it = (k.items || []).find(i => p.objects.every(o => i.objects.includes(o))), rule = it?.rule || {}, d = rule.direction || 'total';
  const top = d === 'max' ? p.in.map((v, i) => Math.max(v, p.out[i])) : null;
  const series = d === 'in' ? [['b.d_in', p.in, 'var(--c1)']] : d === 'out' ? [['b.d_out', p.out, 'var(--c2)']] : d === 'total' ? [['b.d_total', p.total, 'var(--c1)']] : [['b.d_in', p.in, 'var(--c1)'], ['b.d_out', p.out, 'var(--c2)']];
  let max = 1; for (const [, s] of series) for (const v of s) if (v > max) max = v;
  const x = i => L + (W - L - R) * i / Math.max(1, n - 1), y = v => T + (H - T - BT) * (1 - v / max);
  const rank = s => { const a = s.filter(v => v >= 0).sort((e, f) => e - f); return a.length ? a[Math.max(0, Math.ceil(+rule.percentile * a.length / 100) - 1)] : null; };
  const pc = rule.measure === 'percentile', marks = !pc ? [] : top ? [['b.d_max', rank(top), 'var(--c3)']] : series.map(([a, s, col]) => [a, rank(s), col]);
  // one stroke for each pixel column at most: the month has 8 928 points
  const step = Math.max(1, Math.floor(n / W));
  const path = s => { let o = '', pen = false; for (let i = 0; i < n; i += step) { let v = -1; for (let j = i; j < Math.min(n, i + step); j++) if (s[j] > v) v = s[j]; if (v < 0) { pen = false; continue; } o += (pen ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); pen = true; } return o; };
  const gaps = p.in.filter(v => v < 0).length;
  return `<figure class="bkfig"><figcaption><b>${esc(p.objects.join(', '))}</b> ${series.map(([a, , col]) => `<span class="bkkey"><i style="border-color:${col}"></i>${esc(t(a))}</span>`).join('')}${marks.filter(q => q[1] != null).map(([a, v]) => `<span class="muted">${esc(t('b.m_percentile', {p: dnum(rule.percentile)}))} · ${esc(t(a))} ${bps(v)}</span>`).join('')}${gaps ? chip('warn', t('b.gaps', {n: nf(gaps)})) : ''}</figcaption>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(p.objects.join(', '))}">${[0, .5, 1].map(f => `<line x1="${L}" x2="${W - R}" y1="${y(max * f)}" y2="${y(max * f)}" stroke="var(--line)"/><text x="${L}" y="${y(max * f) - 3}" fill="var(--ink-3)" font-size="11">${f ? bps(max * f) : ''}</text>`).join('')}
    ${series.map(([, s, col]) => `<path d="${path(s)}" fill="none" stroke="${col}" stroke-width="1.3"/>`).join('')}${marks.filter(q => q[1] != null).map(([, v, col]) => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="${col}" stroke-dasharray="6 4" stroke-width="1.6"/>`).join('')}
    <text x="${L}" y="${H - 5}" fill="var(--ink-3)" font-size="11">${esc(fday(isoIn(p.from, c)))}</text><text x="${W - R}" y="${H - 5}" text-anchor="end" fill="var(--ink-3)" font-size="11">${esc(fday(isoIn(new Date(p.to) - 1, c)))}</text></svg></figure>`;
}

// ------------------------------------------------------------ upstream cost
let marginMonth = '';
view.margin = async (el, m) => {
  const now = new Date();
  marginMonth ||= new Date(Date.UTC(now.getFullYear(), now.getMonth() - 1, 1)).toISOString().slice(0, 7);
  const [d, led] = await Promise.all([get('cost/desk'), get('ledger?kind=iface').catch(() => null)]);
  const ifs = new Map((led?.rows || []).map(r => [r.key, r])), ifKey = l => `${l.exporter}/${l.ifindex}`;
  const ifText = l => { const r = ifs.get(ifKey(l)), a = r?.attrs || {}; return r ? [r.name && !r.name.startsWith('#') ? r.name : r.auto, `${r.device || l.exporter} #${l.ifindex}`, a.isp, a.circuit].filter(Boolean).join(' · ') : `${l.exporter} #${l.ifindex}`; };
  el.innerHTML = `${panel(esc(t('b.margin')), '<div id="bkMargin"></div>', `<label class="bllab">${esc(t('b.month'))} <input type="month" id="bkMonth" value="${marginMonth}"></label>`)}
    ${panel(esc(t('b.suppliers')), B.customers.length ? partyTable(m, partyRows(m, d)) : `<div class="empty">${esc(t('b.nosupp'))}</div>`, btn('new', t('b.newsupp')))}
    ${panel(esc(t('b.links')), table([[t('b.name')], [main('nm.k_iface')], [t('b.contract')], ['', 'lgend']], B.links.map(l => ({cells: [`<b>${esc(l.name)}</b>${sub(esc(l.note || ''))}`, esc(ifText(l)),
      esc(B.contracts.filter(k => (k.items || []).some(i => i.objects.includes(l.name))).map(k => k.name).join(', ') || '—'), `<button type="button" class="btn sm" data-link="${esc(l.name)}">${esc(t('b.edit'))}</button> <button type="button" class="btn sm" data-unlink="${esc(l.name)}">${esc(t('b.remove'))}</button>`]})), t('b.nolinks')), btn('link', t('b.newlink')))}
    ${B.contracts.length ? `<p>${`<button type="button" class="btn" data-go="cost/invoices">${esc(t('b.allstatements'))}</button>`}</p>` : ''}`;
  const linkDialog = async l => {
    const known = new Set([...ifs.keys(), ...(B.interfaces || []).map(ifKey)]);
    const list = [...known].map(key => { const i = key.lastIndexOf('/'); return [key, ifText({exporter: key.slice(0, i), ifindex: +key.slice(i + 1)})]; }).sort((a, b) => a[1].localeCompare(b[1]));
    if (l && !known.has(ifKey(l))) list.unshift([ifKey(l), ifText(l)]);
    if (await dlg(l ? l.name : t('b.newlink'), `<p class="muted">${esc(t('b.linkhelp'))}</p><div class="aform">${field('name', t('b.name'), l?.name, {req: true, max: 64, attrs: l ? 'readonly' : ''})}${field('key', main('nm.k_iface'), l ? ifKey(l) : '', {options: list.length ? list : [['', '—']]})}${field('note', main('blk.col_note'), l?.note, {wide: true, max: 500})}</div>`,
      {save: async v => { if (!v.key) throw new Error(t('b.pickif')); const i = v.key.lastIndexOf('/'); await call('POST', 'cost/links', {name: v.name.trim(), exporter: v.key.slice(0, i), ifindex: +v.key.slice(i + 1), note: v.note.trim()}); toast(t('b.saved')); }})) render();
  };
  act(el, {new: async () => { const id = await partyDialog(m); if (id) go('cost/customers/' + enc(id)); }, link: () => linkDialog()});
  $$('[data-link]', el).forEach(b => b.onclick = () => linkDialog(B.links.find(l => l.name === b.dataset.link)));
  $$('[data-unlink]', el).forEach(b => b.onclick = async () => { if (await dlg(`${t('b.remove')} · ${b.dataset.unlink}`, `<p>${esc(t('b.removehelp'))}</p>`, {ok: t('b.remove'), danger: true, save: () => call('DELETE', 'cost/links?name=' + enc(b.dataset.unlink))})) render(); });
  const load = async () => {
    const box = $('#bkMargin', el);
    box.innerHTML = `<div class="empty">${esc(main('bill.loading'))}</div>`;
    let r;
    // the cycles that began in the month, whatever day they start on
    try { r = await get('cost/margin?at=' + marginMonth + '-28'); } catch (x) { box.innerHTML = `<div class="empty">${esc(x.message)}</div>`; return; }
    const cur = {currency: r.currency, exponent: r.exponent};
    if (!r.currency) { box.innerHTML = `<div class="empty">${esc(t('b.nomargin'))}</div>`; return; }
    const pct = r.revenue ? r.margin / r.revenue * 100 : null;
    box.innerHTML = `<div class="kpis blkpis">${kpi(t('b.revenue'), esc(money(r.revenue, cur)), esc(t('b.beforetax')))}${kpi(t('b.cost'), esc(money(r.cost, cur)), r.cost_complete ? esc(t('b.beforetax')) : esc(t('b.incomplete')))}${kpi(t('b.margin'), esc(money(r.margin, cur)), pct == null ? '' : `${nf(pct, 1)}%`, r.margin < 0 ? 'bad' : '')}${r.unallocated ? kpi(t('b.unallocated'), esc(money(r.unallocated, cur)), esc(t('b.unallocsub'))) : ''}</div>
      ${(r.other || []).length ? `<div class="verdict warn">${esc(t('b.notadded'))} ${esc(r.other.join('; '))}</div>` : ''}
      ${table([[t('b.customer')], [t('b.revenue'), 'num'], [t('b.share'), 'num'], [t('b.allocated'), 'num'], [t('b.margin'), 'num']], r.rows.map(x => ({go: `customers/${enc(x.customer)}`, cells: [`<b>${esc(x.name || x.customer)}</b> ${x.complete ? '' : chip('warn', t('b.incomplete'))}${x.kept < x.contracts ? sub(esc(t('b.estimate'))) : ''}`, esc(money(x.revenue, cur)),
        `<span class="lgbar"><i style="width:${Math.min(100, x.share * 100).toFixed(1)}%"></i></span> ${nf(x.share * 100, 1)}%`, esc(money(x.cost, cur)), `<b class="${x.margin < 0 ? 'bkneg' : ''}">${esc(money(x.margin, cur))}</b>`]})), t('b.nocust'))}<p class="blnote">${esc(t('b.marginhelp'))}</p>`;
    links(box);
  };
  $('#bkMonth', el).onchange = e => { if (e.target.value) { marginMonth = e.target.value; load(); } };
  load();
};

// ------------------------------------------------------------ audit
view.audit = async (el, m) => {
  const [v, es] = await Promise.all([get(m.api + 'verify'), get(m.api + 'audit?limit=200')]);
  const KINDS = {customer: m.party, contract: 'b.contract', invoice: m.bill, payment: 'b.payment', issuer: 'b.issuer', link: 'b.link', recon: 'b.recon'};
  const ACTS = {put: ['', 'b.a_put'], delete: ['bad', 'b.a_delete'], void: ['bad', 'b.a_void'], freeze: ['ok', 'b.a_freeze'], revise: ['warn', 'b.a_revise']};
  el.innerHTML = `<div class="bltool"><div class="seg" role="group"><button type="button" data-go="audit" aria-pressed="${m === SELL}">${esc(t('b.customers'))}</button><button type="button" data-go="cost/audit" aria-pressed="${m === BUY}">${esc(t('b.suppliers'))}</button></div><span class="grow"></span>${chip(v.ok ? 'ok' : 'bad', t(v.ok ? 'b.verified' : 'b.unverified'))}</div>
    <div class="panel">${v.ok ? '' : `<div class="verdict warn">${(v.problems || []).map(x => `<div>${esc(x)}</div>`).join('')}</div>`}${table([[t('b.time')], [t('b.actor')], [t('b.object')], [t('b.action')]], es.map(e => ({cells: [esc(when(e.at)), `${esc(e.actor)}${sub(esc(e.from || ''))}`,
      `${esc(KINDS[e.kind] ? t(KINDS[e.kind]) : e.kind)}${e.object === e.kind ? '' : ` <b>${esc(e.object)}</b>`}${sub(esc(e.detail?.reason || ''))}`, ACTS[e.action] ? chip(ACTS[e.action][0], t(ACTS[e.action][1])) : esc(e.action)]})), t('b.noaudit'))}</div>`;
};

// ------------------------------------------------------------ the page
const links = el => $$('[data-go]', el).forEach(r => {
  r.onclick = e => { if (!e.target.closest('a,input,label') && (r.tagName === 'BUTTON' || !e.target.closest('button'))) go(r.dataset.go); };
  if (r.tagName === 'TR') r.onkeydown = e => { if (e.key === 'Enter' && e.target === r) go(r.dataset.go); };
});
async function page(el, path) {
  await texts();
  let [name, ...args] = path.split('/').map(decodeURIComponent), m = SELL;
  if (name === 'cost') { m = BUY; name = args.shift() || 'margin'; if (name === 'customers' && !args.length) name = 'margin'; }
  if (!view[name]) name = 'desk';
  if (name === 'contracts' && !args.length) name = 'customers';
  const box = document.createElement('div');
  box.className = 'bk';
  try {
    B = await get(m.api + 'book');
    await view[name](box, m, ...args);
  } catch (x) { box.innerHTML = `${back(m.root, m === SELL ? t('b.desk') : t('b.cost'))}<div class="panel"><div class="empty">${esc(x.message)}</div></div>`; }
  links(box);
  el.replaceChildren(box);
}
window.T66.billingPage = page;
})();
