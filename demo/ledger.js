// The ledger page (called from app.js): the operator's devices, interfaces
// and circuits, networks, addresses and product lines, each beside what
// the traffic says about it. Uses the helpers of app.js.
(() => {
'use strict';
const {esc, t, nf, fmtBytes, fmtBps, adm, failText, toast, country, worldMap, state, render, statusChanged} = window.T66;
const $ = (s, el) => (el || document).querySelector(s);
const TABS = ['device', 'iface', 'net', 'host', 'product', 'history'];
const STATES = ['ok', 'silent', 'unregistered', 'unexpected'];
const TONE = {ok: 'ok', silent: 'warn', unregistered: 'info', unexpected: 'bad'};
const PAGE = 100;
// what the page shows: kept while the program runs, not in the address
const ui = {q: '', st: '', sort: '', off: 0, racks: false};
let cur = null;  // the last answer of /api/ledger

const LANG = () => window.T66.LANG;
const lab = f => t({name: 'nm.name', room: 'rk.room', rack: 'rk.rack', isp: 'rk.isp', circuit: 'rk.circuit', status: 'col.status',
  note: 'blk.col_note', community: 'nm.community', vip: 'bill.vip_list', billing: 'bill.method', price: 'bill.price', commit: 'lg.f_commit', tiers: 'bill.tiered'}[f] || 'lg.f_' + f);
const statusName = s => t('lg.v_' + s);
const when = ms => ms ? new Intl.DateTimeFormat(LANG(), {month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit'}).format(new Date(ms)) : '—';
const ago = ms => {
  if (!ms) return '—';
  const m = Math.max(0, Math.round((Date.now() - ms) / 60000));
  const f = new Intl.RelativeTimeFormat(LANG(), {numeric: 'auto', style: 'short'});
  return m < 60 ? f.format(-m, 'minute') : m < 2880 ? f.format(-Math.round(m / 60), 'hour') : f.format(-Math.round(m / 1440), 'day');
};
const chip = r => r.state ? `<span class="lgst ${TONE[r.state]}">${esc(t('lg.s_' + r.state))}</span>` : '';
const sub = (...x) => { const s = x.filter(Boolean).join(' · '); return s ? `<div class="blsub">${s}</div>` : ''; };
const meter = (share, tone) => `<span class="lgbar"><i class="${tone || ''}" style="width:${Math.min(100, Math.max(1, share * 100))}%"></i></span>`;
const speedOf = v => { const m = /^([\d.]+)([kmgt]?)$/i.exec(v || ''); return m ? m[1] * ({k: 1e3, m: 1e6, g: 1e9, t: 1e12}[m[2].toLowerCase()] || 1) : 0; };
const call = async (method, path, body) => {
  const r = await fetch('/api/' + path, {method, headers: {'Content-Type': 'application/json'}, body: body && JSON.stringify(body)});
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.code === 'bad_field' ? badField(j) : j.code === 'in_contract' ? t('lg.contract_sub', {id: (/contract (\S+)/.exec(j.error) || [])[1] || ''}) : failText(r, j)); e.code = j.code; throw e; }
  return j;
};
const badField = x => t('lg.bad_field', {f: lab(x.field), v: x.value}) + (x.takes ? ` (${x.field === 'status' ? x.takes.split(', ').map(statusName).join(', ') : x.takes})` : '');
const ifName = r => { const no = '#' + r.key.slice(r.key.lastIndexOf('/') + 1); return r.name && r.name !== no ? r.name : r.auto || no; };
const reportText = e => e.code === 'changed' ? t('lg.changed') : e.message;

// ---- the lists
const COLS = {
  device: () => [[t('nm.k_device'), 'name'], [t('lg.place')], [t('lg.f_model')], [t('nm.k_iface'), '', 'num'], [t('lg.traffic', {d: nf(1)}), 'wire', 'num'], [t('col.last'), 'last'], ['']],
  iface: () => [[t('nm.k_iface'), 'name'], [t('rk.isp')], [t('lg.f_speed'), '', 'num'], [t('lg.p95'), '', 'num'], [t('lg.traffic', {d: nf(1)}), 'wire', 'num'], ['']],
  net: () => [[t('nm.k_net'), 'name'], [t('lg.f_site')], [t('lg.used'), 'used'], [t('lg.traffic', {d: nf(cur.days)}), 'wire', 'num'], ['']],
  host: () => [[t('nm.address'), 'name'], [t('nm.k_net')], [t('lg.f_owner')], [t('lg.traffic', {d: nf(cur.days)}), 'wire', 'num'], [t('col.last'), 'last'], ['']],
  product: () => [[t('bill.g_product'), 'name'], [t('nm.address')], [t('bill.method')], [t('lg.traffic', {d: nf(cur.days)}), 'wire', 'num'], ['']],
};
const methodText = a => !a.billing ? '' : [a.billing === '95' ? t('bill.m_95') : a.billing === 'volume' ? t('bill.m_volume') : a.billing, a.price || (a.tiers ? t('bill.tiered') : ''),
  a.commit || a.included ? t('bill.commit') + ' ' + (a.commit || a.included) : ''].filter(Boolean).map(esc).join(' · ');
const CELLS = {
  device: r => { const a = r.attrs || {}; return [
    `<b>${esc(r.name || r.key)}</b>${sub(`<code>${esc(r.key)}</code>`, a.owner && esc(a.owner))}`,
    a.site || a.room || a.rack ? `${esc([a.site, a.room].filter(Boolean).join(' / ') || t('rk.rack_n', {x: a.rack}))}${sub((a.site || a.room) && a.rack && esc(t('rk.rack_n', {x: a.rack})), a.u && 'U' + esc(a.u))}` : '<span class="muted">—</span>',
    a.vendor || a.model ? `${esc([a.vendor, a.model].filter(Boolean).join(' '))}${sub(a.serial && esc(a.serial))}` : '<span class="muted">—</span>',
    r.ifaces ? nf(r.ifaces) : '<span class="muted">—</span>', r.wire ? fmtBytes(r.wire) : '—', esc(ago(r.last))]; },
  iface: r => {
    const a = r.attrs || {}, i = r.key.lastIndexOf('/'), sp = speedOf(a.speed) || r.speed || 0, com = speedOf(a.commit), cap = com || sp, hi = Math.max(r.p95_in || 0, r.p95_out || 0),
      tone = com ? (hi > com ? 'warn' : '') : hi > .95 * cap ? 'bad' : hi > .8 * cap ? 'warn' : '';
    return [`<b>${esc(ifName(r))}</b>${sub(`${esc(r.device || r.key.slice(0, i))} #${esc(r.key.slice(i + 1))}`, a.tag && esc(a.tag))}`,
      a.isp || a.circuit ? `${esc(a.isp || '—')}${sub(a.circuit && `<code>${esc(a.circuit)}</code>`)}` : '<span class="muted">—</span>',
      sp ? `${fmtBps(sp)}${sub(a.commit && esc(t('lg.f_commit')) + ' ' + fmtBps(speedOf(a.commit)))}` : '—',
      r.samples ? `${esc(t('if.in'))} ${fmtBps(r.p95_in || 0)}<br>${esc(t('if.out'))} ${fmtBps(r.p95_out || 0)}${cap ? `<div class="blsub">${meter(hi / cap, tone)} ${nf(hi / cap * 100)}%</div>` : ''}` : '<span class="muted">—</span>',
      r.wire ? fmtBytes(r.wire) : '—'];
  },
  net: r => { const a = r.attrs || {}; return [
    `<b>${esc(r.name || r.key)}</b>${sub(`<code>${esc(r.key)}</code>`, a.country && esc(country(a.country)))}`,
    a.site || a.vlan || a.owner ? `${esc(a.site || '')}${sub(a.vlan && 'VLAN ' + esc(a.vlan), a.owner && esc(a.owner))}` : '<span class="muted">—</span>',
    r.size ? `${meter((r.used || 0) / r.size)} ${esc(t('lg.used_n', {n: nf(r.used || 0), m: nf(r.size)}))}` : nf(r.used || 0),
    r.wire ? fmtBytes(r.wire) : '—']; },
  host: r => { const a = r.attrs || {}; return [
    `<b>${esc(r.name || r.key)}</b>${sub(r.name && `<code>${esc(r.key)}</code>`, a.role && esc(a.role))}`,
    `${esc(r.net || '—')}${sub(r.product && esc(r.product))}`, esc(a.owner || '—'), r.wire ? fmtBytes(r.wire) : '—', esc(ago(r.last))]; },
  product: r => { const a = r.attrs || {}; return [
    `<b>${esc(r.key)}</b>${sub(r.pool && esc(t('bill.pool_of', {n: r.pool})))}`,
    `${esc(t('bill.members_n', {n: nf(r.size || 0)}))}${(r.used || 0) < r.size ? ` <span class="lgst warn">${esc(t('lg.s_ok'))} ${esc(t('lg.used_n', {n: nf(r.used || 0), m: nf(r.size)}))}</span>` : ''}${sub(`<code>${esc((a.vip || '').split(',').slice(0, 3).join(', '))}${(a.vip || '').split(',').length > 3 ? ' …' : ''}</code>`)}`,
    r.contract ? `<span class="tag">${esc(t('lg.contract', {id: r.contract}))}</span>` : methodText(a) || '<span class="muted">—</span>', r.wire ? fmtBytes(r.wire) : '—']; },
};

async function view(el) {
  if (!TABS.includes(state.lt)) state.lt = 'device';
  const kind = state.lt;
  composing = false;
  el.innerHTML = `<div class="seg settabs" role="tablist">${TABS.filter(k => k !== 'history' || adm()).map(k =>
    `<button role="tab" data-lgtab="${k}" aria-selected="${kind === k}">${esc(t('lg.t_' + k))}</button>`).join('')}</div><div id="lgBody"></div>`;
  el.querySelectorAll('[data-lgtab]').forEach(b => b.onclick = () => { state.lt = b.dataset.lgtab; Object.assign(ui, {q: '', st: '', sort: '', off: 0}); render(true); });
  if (kind === 'history') return history(el);
  await list(el, kind);
}

const load = (kind, extra) => call('GET', 'ledger?' + new URLSearchParams({kind, ...extra}));

let turn = 0;           // only the answer to the last question is shown
let composing = false;  // an input method is at work in the search box
async function list(el, kind) {
  const box = $('#lgBody', el), n = ++turn;
  let d;
  try { d = await load(kind, {q: ui.q, state: ui.st, sort: ui.sort, limit: ui.racks && kind === 'device' ? 5000 : PAGE, offset: ui.off}); }
  catch (e) { if (n === turn) box.innerHTML = `<div class="panel"><div class="empty">${esc(e.message)}</div></div>`; return; }
  // while a word is being composed the box is not taken away; the end of the
  // composition asks again
  if (state.lt !== kind || n !== turn || composing) return;
  // what was typed since the question was asked stays, with the cursor
  const q0 = $('#lgQ', box), typing = q0 && document.activeElement === q0, typed = q0 ? q0.value : ui.q, at = q0 ? q0.selectionStart : 0;
  cur = d;
  const c = d.counts, all = Object.values(c).reduce((x, y) => x + y, 0), racks = ui.racks && kind === 'device';
  const cols = COLS[kind]();
  box.innerHTML = `<div class="bltool">
      <div class="seg" role="group" aria-label="${esc(t('col.status'))}">${['', ...STATES.filter(s => c[s] || ui.st === s)].map(s =>
        `<button data-lgst="${s}" aria-pressed="${ui.st === s}">${esc(s ? t('lg.s_' + s) : t('fd.all'))} <span class="muted">${nf(s ? c[s] || 0 : all)}</span></button>`).join('')}</div>
      <input id="lgQ" type="search" placeholder="${esc(t('tui.page.search'))}" aria-label="${esc(t('tui.page.search'))}" value="${esc(typed)}">
      <span class="grow"></span>
      ${kind === 'device' ? `<div class="seg" role="group">${[[false, 'lg.list'], [true, 'rk.rack']].map(([v, k]) => `<button data-lgrack="${v ? 1 : ''}" aria-pressed="${ui.racks === v}">${esc(t(k))}</button>`).join('')}</div>` : ''}
      ${adm() ? `<button class="btn" id="lgImport">${esc(t('lg.import'))}</button><a class="btn" href="/api/ledger/export?kind=${kind}">${esc(t('bill.export'))}</a><button class="btn primary" id="lgAdd">${esc(t('nm.add'))}</button>` : ''}</div>
    <div class="panel">
      ${ui.st === 'unregistered' && d.total && adm() && ['device', 'iface'].includes(kind) ? `<div class="lgnote">${esc(t('lg.new_sub'))} <button class="btn sm" id="lgAll">${esc(t('lg.register_all', {n: nf(d.total)}))}</button></div>` : ''}
      ${d.more_seen ? `<div class="lgnote">${esc(t('lg.more_seen'))}</div>` : ''}
      ${racks ? rackView(d.rows) : d.rows.length ? `<div class="blwrap"><table class="bltab lgtab"><thead><tr>${cols.map(([n, s, cl]) => `<th class="${cl || ''}" ${s ? `aria-sort="${ui.sort === s ? 'descending' : 'none'}"` : ''}>${s ? `<button type="button" class="lgsort" data-lgsort="${s}">${esc(n)}${ui.sort === s ? ' ▼' : ''}</button>` : esc(n)}</th>`).join('')}</tr></thead><tbody>
        ${d.rows.map((r, i) => `<tr class="blclick ${r.state === 'unregistered' ? 'lgnew' : ''}" data-lgrow="${i}" tabindex="0">${CELLS[kind](r).map((h, j) => `<td class="${cols[j][2] || ''}" data-l="${esc(cols[j][0])}">${h}</td>`).join('')}
          <td class="nw lgend">${r.attrs?.status && r.attrs.status !== 'active' ? `<span class="tag">${esc(statusName(r.attrs.status))}</span> ` : ''}${chip(r)}</td></tr>`).join('')}</tbody></table></div>`
        : `<div class="empty">${esc(t(ui.q || ui.st ? 'lg.no_match' : 'lg.empty'))}</div>`}
      ${!racks && d.total > PAGE ? `<div class="blctl"><button class="btn sm" id="lgPrev" ${ui.off ? '' : 'disabled'}>${esc(t('bill.prev_page'))}</button>
        <span class="muted">${esc(t('bill.page_info', {a: nf(ui.off + 1), b: nf(ui.off + d.rows.length), n: nf(d.total)}))}</span>
        <button class="btn sm" id="lgNext" ${ui.off + d.rows.length < d.total ? '' : 'disabled'}>${esc(t('bill.next_page'))}</button></div>` : ''}
      <p class="blnote">${esc(t('lg.note', {d: nf(d.days)}))}</p></div>
    ${kind === 'product' ? '<div id="lgPools"></div>' : ''}
    ${adm() ? `<details class="nmadv lgtext"><summary>${esc(t('nm.advanced'))}</summary><div id="lgText"></div></details>` : ''}`;
  const again = () => list(el, kind);
  box.querySelectorAll('[data-lgst]').forEach(b => b.onclick = () => { ui.st = b.dataset.lgst; ui.off = 0; again(); });
  box.querySelectorAll('[data-lgrack]').forEach(b => b.onclick = () => { ui.racks = !!b.dataset.lgrack; ui.off = 0; again(); });
  box.querySelectorAll('[data-lgsort]').forEach(b => b.onclick = () => { ui.sort = ui.sort === b.dataset.lgsort ? '' : b.dataset.lgsort; ui.off = 0; again(); });
  box.querySelectorAll('[data-lgrow]').forEach(tr => {
    const open = () => edit(kind, d.rows[+tr.dataset.lgrow], again);
    tr.onclick = e => { if (!e.target.closest('a,button:not([data-lgrow])')) open(); };
    tr.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); open(); } };
  });
  const q = $('#lgQ', box);
  if (typing) { q.focus(); q.setSelectionRange(at, at); }
  const ask = () => { clearTimeout(ui.timer); ui.timer = setTimeout(() => { const x = $('#lgQ'); if (!x || composing) return; ui.q = x.value; ui.off = 0; again(); }, 300); };
  q.oninput = e => { if (!e.isComposing) ask(); };
  q.oncompositionstart = () => { composing = true; };
  q.oncompositionend = () => { composing = false; ask(); };
  const on = (id, f) => { const b = $(id); if (b) b.onclick = f; };
  on('#lgPrev', () => { ui.off = Math.max(0, ui.off - PAGE); again(); });
  on('#lgNext', () => { ui.off += PAGE; again(); });
  on('#lgAdd', () => edit(kind, null, again));
  on('#lgImport', () => importer(kind, again));
  on('#lgAll', async () => {
    try {
      const l = await load(kind, {q: ui.q, state: 'unregistered', limit: 5000});
      await call('POST', 'ledger/import', {kind, items: l.rows.map(r => ({key: r.key, name: r.name}))});
      ui.st = ''; saved(); again();
    } catch (e) { toast(reportText(e)); }
  });
  if (kind === 'product') pools($('#lgPools'), again);
  const det = $('.lgtext', box);
  if (det) det.ontoggle = () => { if (det.open) textEditor($('#lgText'), again); };
}
const saved = () => { toast(t('src.saved')); statusChanged(); };

// The billing pools under the product lines.
async function pools(box, again) {
  const d = await load('pool').catch(() => null);
  if (!d || !box.isConnected) return;
  box.innerHTML = `<div class="panel"><div class="blhead"><h2>${esc(t('nm.k_pool'))}</h2><span class="grow"></span>${adm() ? `<button class="btn" id="lgPoolAdd">${esc(t('nm.add'))}</button>` : ''}</div>
    ${d.rows.length ? `<div class="blwrap"><table class="bltab lgtab"><thead><tr><th>${esc(t('nm.name'))}</th><th>${esc(t('lg.f_members'))}</th><th>${esc(t('bill.method'))}</th></tr></thead><tbody>${d.rows.map((r, i) =>
      `<tr class="blclick" data-lgpool="${i}" tabindex="0"><td><b>${esc(r.key)}</b></td><td>${esc((r.attrs.members || '').split(',').map(x => x.replaceAll('_', ' ')).join(', '))}</td><td>${methodText(r.attrs)}</td></tr>`).join('')}</tbody></table></div>`
      : `<div class="empty">${esc(t('lg.no_pool'))}</div>`}</div>`;
  box.querySelectorAll('[data-lgpool]').forEach(tr => {
    tr.onclick = () => edit('pool', d.rows[+tr.dataset.lgpool], again);
    tr.onkeydown = e => { if (e.key === 'Enter') tr.onclick(); };
  });
  if ($('#lgPoolAdd')) $('#lgPoolAdd').onclick = () => edit('pool', null, again);
}

// ---- the racks, drawn unit by unit
function rackView(rows) {
  const racks = new Map(), loose = [];
  rows.forEach((r, i) => {
    const a = r.attrs || {};
    if (!a.rack) { loose.push(i); return; }
    const k = [a.site, a.room, a.rack].map(x => x || '').join('\n');
    if (!racks.has(k)) racks.set(k, {where: [a.site, a.room].filter(Boolean).join(' / '), name: a.rack, at: []});
    racks.get(k).at.push(i);
  });
  const dev = (i, style, cls) => { const r = rows[i]; return `<button type="button" class="lgdev ${TONE[r.state] || ''} ${cls || ''}" data-lgrow="${i}" ${style ? `style="${style}"` : ''} title="${esc([r.name, r.key, r.attrs?.vendor, r.attrs?.model].filter(Boolean).join(' · '))}"><b>${esc(r.name || r.key)}</b><span>${esc(r.key)}</span></button>`; };
  const draw = k => {
    // a unit is counted from the bottom; what claims a taken unit, or
    // names none, stands under the rack so that nothing is hidden
    const top = Math.max(42, ...k.at.map(i => (+rows[i].attrs.u || 0) + (+rows[i].attrs.height || 1) - 1)), used = new Set(), foot = [];
    let html = '';
    for (const i of k.at) {
      const u = +rows[i].attrs.u || 0, h = +rows[i].attrs.height || 1, span = Array.from({length: h}, (_, x) => u + x);
      if (!u || span.some(x => used.has(x))) { foot.push(i); continue; }
      span.forEach(x => used.add(x));
      html += dev(i, `grid-row:${top - u - h + 2}/span ${h}`);
    }
    for (let u = top; u > 0; u--) html += `<i style="grid-row:${top - u + 1}">${u % 5 === 0 || u === 1 ? u : ''}</i>`;
    return `<section class="lgrack"><h3>${esc(t('rk.rack_n', {x: k.name}))} <span class="muted">${esc(t('lg.used_n', {n: nf(used.size), m: nf(top)}))} U</span></h3>
      <div class="lgunits" style="grid-template-rows:repeat(${top},15px)">${html}</div>${foot.map(i => dev(i, '', rows[i].attrs.u ? 'clash' : 'foot')).join('')}</section>`;
  };
  const groups = new Map();
  for (const k of racks.values()) { if (!groups.has(k.where)) groups.set(k.where, []); groups.get(k.where).push(k); }
  if (!rows.length) return `<div class="empty">${esc(t(ui.q || ui.st ? 'lg.no_match' : 'lg.empty'))}</div>`;
  return [...groups].sort((a, b) => a[0].localeCompare(b[0], LANG())).map(([w, ks]) => `<h2 class="lgwhere">${esc(w || t('rk.unplaced'))}</h2><div class="lgracks">${ks.sort((a, b) => a.name.localeCompare(b.name, LANG(), {numeric: true})).map(draw).join('')}</div>`).join('')
    + (loose.length ? `<h2 class="lgwhere">${esc(t('rk.no_rack'))}</h2><div class="lgloose">${loose.map(i => dev(i, '', 'foot')).join('')}</div>` : '');
}

// ---- one object
const KEYLAB = {device: 'nm.address', iface: 'nm.k_device', net: 'nm.k_net', host: 'nm.address', product: 'nm.name', pool: 'nm.name', snmp: 'nm.address'};
const KEYPH = {device: '10.0.0.1', net: '192.168.3.0/24', host: '192.168.3.28'};
function field(f, v, all) {
  const a = {name: f.name, id: 'lgf_' + f.name};
  const wrap = (inner, wide) => `<div class="afield ${wide ? 'afwide' : ''}"><label for="${a.id}">${esc(lab(f.name))}</label>${inner}</div>`;
  const opts = o => `<select name="${a.name}" id="${a.id}">${o.map(([x, n]) => `<option value="${esc(x)}" ${x === (v || '') ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
  if (f.type === 'flag') return `<label class="afcheck afwide"><input type="checkbox" name="${a.name}" ${v ? 'checked' : ''}> ${esc(lab(f.name))}</label>`;
  if (f.name === 'country') return wrap(`<select name="country" id="${a.id}" data-v="${esc(v || '')}"><option value="${esc(v || '')}">${esc(v ? country(v) : t('nm.country_none'))}</option></select>`);
  if (f.type === 'choice') return wrap(opts([['', '—'], ...f.choices.map(c => [c, statusName(c)])]));
  if (f.name === 'billing') return wrap(opts([['', t('lg.no_price')], ['95', t('bill.m_95')], ['volume', t('bill.m_volume')]]));
  if (f.name === 'dir') return wrap(opts([['', '—'], ['in', t('bill.dir_in')], ['out', t('bill.dir_out')], ['sum', t('bill.dir_sum')], ['max', t('bill.dir_max')]]));
  if (['note', 'vip', 'members'].includes(f.name)) return wrap(`<textarea name="${a.name}" id="${a.id}" rows="${f.name === 'note' ? 2 : 3}" ${f.max ? `maxlength="${f.max}"` : ''}>${esc(f.name === 'members' ? (v || '').split(',').map(x => x.replaceAll('_', ' ')).join(', ') : f.name === 'vip' ? (v || '').replaceAll(',', ', ') : v || '')}</textarea>`, true);
  const ph = {speed: '10G', commit: all.some(x => x.name === 'tiers') ? '300Mbps' : '500M', included: '1TB', price: '3000/Mbps', tiers: '1TB:12,10TB:10,*:8/GB'}[f.name] || '';
  return wrap(`<input name="${a.name}" id="${a.id}" value="${esc(v || '')}" placeholder="${esc(ph)}" autocomplete="off" spellcheck="false" ${f.type === 'int' ? `inputmode="numeric" type="number" min="1" max="${f.max}"` : f.max ? `maxlength="${f.max}"` : ''}>`);
}
const ORDER = {product: ['vip', 'billing', 'price', 'commit', 'included', 'dir', 'tiers'], pool: ['members', 'billing', 'price', 'commit', 'included', 'dir', 'tiers']};

// ---- how a device is read over SNMP: part of a device here, a form of its
// own on the interface check
const snmpFields = snmp => `<div class="afield"><label for="lgVer">SNMP</label><select id="lgVer" name="_ver"><option value="2">v2c</option><option value="3" ${snmp?.version === '3' ? 'selected' : ''}>v3</option></select></div>
        <div class="afield" data-v="2"><label for="lgCom">${esc(t('nm.community'))}</label><input id="lgCom" name="_community" autocomplete="off" spellcheck="false" placeholder="${snmp && snmp.version !== '3' ? '••••••' : ''}"></div>
        <div class="afield" data-v="3"><label for="lgUser">${esc(t('login.user'))}</label><input id="lgUser" name="_user" maxlength="32" autocomplete="off" spellcheck="false" placeholder="${snmp?.version === '3' ? '••••••' : ''}"></div>
        <div class="afield" data-v="3"><label for="lgAuth">${esc(t('lg.snmp_auth'))}</label><span class="lgpair"><select id="lgAuth" name="_auth">${[['', '—'], ['sha256', 'SHA-256'], ['sha512', 'SHA-512'], ['sha384', 'SHA-384'], ['sha224', 'SHA-224'], ['sha', 'SHA-1'], ['md5', 'MD5']].map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select><input name="_authpass" type="password" minlength="8" autocomplete="new-password" aria-label="${esc(t('lg.snmp_auth') + ' · ' + t('login.password'))}" placeholder="${esc(t('login.password'))}"></span></div>
        <div class="afield" data-v="3"><label for="lgPriv">${esc(t('lg.snmp_priv'))}</label><span class="lgpair"><select id="lgPriv" name="_priv">${[['', '—'], ['aes', 'AES-128'], ['aes192', 'AES-192'], ['aes256', 'AES-256'], ['aes192c', 'AES-192 (Cisco)'], ['aes256c', 'AES-256 (Cisco)'], ['des', 'DES']].map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select><input name="_privpass" type="password" minlength="8" autocomplete="new-password" aria-label="${esc(t('lg.snmp_priv') + ' · ' + t('login.password'))}" placeholder="${esc(t('login.password'))}"></span></div>
        <div class="afield"><label for="lgTgt">${esc(t('lg.snmp_target'))}</label><input id="lgTgt" name="_target" value="${esc(snmp?.attrs?.target || '')}" autocomplete="off" spellcheck="false"></div>`;
const bindSnmp = dlg => {
  const ver = $('#lgVer', dlg);
  if (ver) (ver.onchange = () => dlg.querySelectorAll('[data-v="2"],[data-v="3"]').forEach(x => { x.hidden = x.dataset.v !== ver.value; }))();
};
// passwords without the user they belong to are not sent
const snmpWhole = (dlg, f) => {
  const who = $('#lgUser', dlg), get = k => String(f.get(k) ?? '').trim();
  if (!who || get('_ver') !== '3' || get('_user') || !(get('_auth') || get('_priv') || f.get('_authpass') || f.get('_privpass'))) return true;
  who.required = true; who.reportValidity(); who.oninput = () => { who.required = false; };
  return false;
};
// an SNMPv3 user is written in the place of the community (snmp.ParseCredential)
const snmpSecret = f => {
  const get = k => String(f.get(k) ?? '').trim(), enc = k => encodeURIComponent(String(f.get(k) ?? ''));
  return get('_ver') !== '3' ? get('_community') : !get('_user') ? '' : ['v3', enc('_user'), ...(get('_auth') ? [get('_auth'), enc('_authpass'), ...(get('_priv') ? [get('_priv'), enc('_privpass')] : [])] : [])].join(':');
};
// snmpForm asks how one device is read; have is its state where it is read
// already (GET /api/sources).
window.T66.snmpForm = (exporter, name, have, done) => {
  // an address of its own is shown, or saving would drop it
  const other = have && ![`${exporter}:161`, `[${exporter}]:161`].includes(have.host) ? have.host : '';
  const dlg = document.createElement('dialog');
  dlg.className = 'aedit lgdlg';
  dlg.innerHTML = `<form method="dialog"><h2>SNMP · ${esc(name || exporter)}</h2>
      ${have && !have.ok ? `<div class="verdict warn" style="margin:0 0 12px">${esc(t('src.snmp_fail'))}${have.error ? ` · <bdi>${esc(have.error)}</bdi>` : ''}</div>` : ''}
      <div class="aform">${snmpFields(have ? {attrs: {target: other}} : null)}</div>
      <div class="afmsg" role="alert"></div><div class="afbtns">${have ? `<button type="button" class="btn danger" data-del>${esc(t('nm.delete'))}</button>` : ''}<span class="grow"></span>
      <button type="button" class="btn" data-x>${esc(t('nm.cancel'))}</button><button class="btn primary" type="submit">${esc(t('src.save'))}</button></div></form>`;
  document.body.appendChild(dlg);
  dlg.onclose = () => dlg.remove();
  $('[data-x]', dlg).onclick = () => dlg.close();
  bindSnmp(dlg);
  const send = async (method, body, said) => {
    try { await call(method, 'ledger/item', {kind: 'snmp', key: exporter, ...body}); dlg.close(); toast(said); done(); } catch (e) { $('.afmsg', dlg).textContent = reportText(e); }
  };
  const del = $('[data-del]', dlg);
  if (del) del.onclick = () => {
    if (!del.dataset.sure) { del.dataset.sure = 1; del.textContent = t('nm.confirm', {x: 'SNMP'}); return; }
    send('DELETE', {}, t('lib.done'));
  };
  $('form', dlg).onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target), com = snmpSecret(f);
    if (!snmpWhole(dlg, f)) return;
    // left empty, what the device is read with stays as it is
    if (!com && !have) { const x = $(f.get('_ver') === '3' ? '#lgUser' : '#lgCom', dlg); x.required = true; x.reportValidity(); x.oninput = () => { x.required = false; }; return; }
    send('POST', {attrs: {community: com, target: String(f.get('_target') || '').trim()}}, t('if.snmp_done'));
  };
  dlg.showModal();
  $('#lgCom', dlg).focus();
};

async function edit(kind, row, done) {
  const isNew = !row || row.state === 'unregistered', named = kind !== 'product' && kind !== 'pool';
  const a = row?.attrs || {};
  let fields = kind === 'pool' || !cur || cur.kind !== kind ? (await load(kind, {limit: 1})).fields : cur.fields;
  if (ORDER[kind]) fields = ORDER[kind].map(n => fields.find(f => f.name === n)).filter(Boolean);
  const [dev, idx] = kind === 'iface' && row ? [row.key.slice(0, row.key.lastIndexOf('/')), row.key.slice(row.key.lastIndexOf('/') + 1)] : ['', ''];
  // the SNMP line of a device is edited with the device
  const snmp = kind === 'device' && !isNew && adm() ? ((await load('snmp', {q: row.key}).catch(() => ({rows: []}))).rows.find(r => r.key === row.key) || null) : null;
  const dlg = document.createElement('dialog');
  dlg.className = 'aedit lgdlg';
  const given = kind === 'iface' && row ? (row.name === '#' + idx ? '' : row.name || '') : row?.name || '';
  const title = isNew ? `${t(row ? 'lg.register' : 'nm.add')} · ${t(kind === 'product' ? 'bill.g_product' : 'nm.k_' + kind)}` : kind === 'iface' ? ifName(row) : row.name || row.key;
  dlg.setAttribute('aria-label', title);
  dlg.innerHTML = `<form method="dialog"><h2>${esc(title)} ${row && !isNew ? chip(row) : ''}</h2><fieldset ${adm() ? '' : 'disabled'}><div class="aform">
      <div class="afield"><label for="lgKey">${esc(t(KEYLAB[kind]))}</label><input id="lgKey" name="_key" required value="${esc(kind === 'iface' ? dev : row?.key || '')}" placeholder="${esc(KEYPH[kind] || '')}" autocomplete="off" spellcheck="false" ${row && kind !== 'product' && kind !== 'pool' && kind !== 'device' ? 'readonly' : ''}></div>
      ${kind === 'iface' ? `<div class="afield"><label for="lgIdx">${esc(t('nm.ifindex'))}</label><input id="lgIdx" name="_idx" required type="number" min="1" value="${esc(idx)}" ${row ? 'readonly' : ''}></div>` : ''}
      ${named ? `<div class="afield ${kind === 'iface' ? 'afwide' : ''}"><label for="lgName">${esc(t('nm.name'))}</label><input id="lgName" name="_name" maxlength="120" value="${esc(given)}" placeholder="${esc(row?.auto || '')}" autocomplete="off"></div>` : ''}
      ${fields.map(f => field(f, a[f.name], fields)).join('')}
      ${kind === 'device' ? snmpFields(snmp) : ''}</div></fieldset>
      ${kind === 'product' && row?.contract ? `<p class="blnote">${esc(t('lg.contract_sub', {id: row.contract}))}</p>` : ''}
      <div class="afmsg" role="alert"></div><div class="afbtns">${adm() && !isNew ? `<button type="button" class="btn danger" data-del>${esc(t('nm.delete'))}</button><button type="button" class="btn" data-hist>${esc(t('lg.t_history'))}</button>` : ''}<span class="grow"></span>
      <button type="button" class="btn" data-x>${esc(t('nm.cancel'))}</button>${adm() ? `<button class="btn primary" type="submit">${esc(t('src.save'))}</button>` : ''}</div></form>`;
  document.body.appendChild(dlg);
  dlg.onclose = () => dlg.remove();
  $('[data-x]', dlg).onclick = () => dlg.close();
  const cc = $('select[name=country]', dlg);
  if (cc) worldMap().then(w => {
    cc.innerHTML = `<option value="">${esc(t('nm.country_none'))}</option>` + Object.keys(w.c).map(c => [c, country(c)]).sort((x, y) => x[1].localeCompare(y[1], LANG())).map(([c, n]) => `<option value="${c}">${esc(n)}</option>`).join('');
    cc.value = cc.dataset.v;
  }).catch(() => {});
  const msg = s => { $('.afmsg', dlg).textContent = s; };
  bindSnmp(dlg);
  const del = $('[data-del]', dlg), hist = $('[data-hist]', dlg);
  if (del) del.onclick = async () => {
    if (!del.dataset.sure) { del.dataset.sure = 1; del.textContent = t('nm.confirm', {x: row.name || row.key}); return; }
    try { await call('DELETE', 'ledger/item', {kind, key: row.key, old: row.old}); dlg.close(); saved(); done(); } catch (e) { msg(reportText(e)); }
  };
  if (hist) hist.onclick = async () => {
    const h = await call('GET', 'ledger/history?' + new URLSearchParams({kind, key: row.key, limit: 50})).catch(() => ({changes: []}));
    $('.aform', dlg).outerHTML = `<div class="aform lghist">${h.changes.length ? changeTable(h.changes, false) : `<div class="empty afwide">${esc(t('lg.no_history'))}</div>`}</div>`;
    hist.hidden = true; const s = $('[type=submit]', dlg); if (s) s.hidden = true;
  };
  $('form', dlg).onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target), get = k => String(f.get(k) ?? '').trim(), attrs = {};
    for (const x of fields) {
      let v = x.type === 'flag' ? (f.get(x.name) ? 'true' : '') : get(x.name);
      if (x.name === 'vip') v = v.split(/[\s,，、;；]+/).filter(Boolean).join(',');
      if (x.name === 'members') v = v.split(/[,，、;；\n]+/).map(s => s.trim().replace(/\s+/g, '_')).filter(Boolean).join(',');
      if (v) attrs[x.name] = v;
    }
    const key = kind === 'iface' ? get('_key') + '/' + get('_idx') : get('_key');
    if (!snmpWhole(dlg, f)) return;
    try {
      await call('POST', 'ledger/item', {kind, key, name: named ? get('_name') : '', attrs, was: isNew ? '' : row.key, old: isNew ? '' : row.old});
      const com = snmpSecret(f), tgt = get('_target');
      if (kind === 'device' && (com || (snmp && tgt !== (snmp.attrs.target || ''))))
        await call('POST', 'ledger/item', {kind: 'snmp', key, attrs: {community: com, target: tgt}, was: snmp ? key : ''});
      dlg.close(); saved(); done();
    } catch (x) { msg(reportText(x)); }
  };
  dlg.showModal();
  if (row) $('#lgName', dlg)?.focus();
}

// ---- the changes
const kindName = k => k === 'product' ? t('bill.g_product') : ['device', 'iface', 'net', 'host', 'pool', 'snmp'].includes(k) ? t('nm.k_' + k) : k;
function diff(c) {
  const a = c.was, b = c.is, out = [];
  if (!a && !b) return [c.before, c.after].filter(Boolean).map(x => `<code>${esc(x)}</code>`).join(' → ');
  const show = (n, x, y) => out.push(`<div><span class="muted">${esc(n)}</span> ${x ? `<s>${esc(x)}</s>` : ''}${x && y ? ' → ' : ''}${y ? `<b>${esc(y)}</b>` : ''}</div>`);
  if ((a?.name || '') !== (b?.name || '')) show(t('nm.name'), a?.name, b?.name);
  const val = (k, v) => k === 'status' && v ? statusName(v) : v;
  for (const k of new Set([...Object.keys(a?.attrs || {}), ...Object.keys(b?.attrs || {})]))
    if (a?.attrs?.[k] !== b?.attrs?.[k]) show(lab(k), val(k, a?.attrs?.[k]), val(k, b?.attrs?.[k]));
  return out.join('') || '—';
}
const changeTable = (list, what) => `<table class="bltab lgtab afwide"><thead><tr><th>${esc(t('rc.time'))}</th><th>${esc(t('login.user'))}</th>${what ? `<th>${esc(t('bill.object'))}</th>` : ''}<th>${esc(t('lg.change'))}</th></tr></thead><tbody>${list.map(c =>
  `<tr><td class="nw">${esc(when(Date.parse(c.at)))}</td><td>${esc(c.who || '—')}</td>${what ? `<td><b>${esc(c.is?.name || c.was?.name || c.key)}</b>${sub(esc(kindName(c.kind)), `<code>${esc(c.key)}</code>`)}</td>` : ''}
   <td>${c.before && c.after ? '' : `<span class="lgst ${c.after ? 'ok' : 'bad'}">${esc(t(c.after ? 'lg.added' : 'lg.deleted'))}</span> `}${diff(c)}</td></tr>`).join('')}</tbody></table>`;
async function history(el) {
  const box = $('#lgBody', el);
  const h = await call('GET', 'ledger/history?limit=500').catch(e => ({err: e.message}));
  if (!box.isConnected) return;
  box.innerHTML = `<div class="panel">${h.err ? `<div class="empty">${esc(h.err)}</div>` : h.changes.length ? `<div class="blwrap">${changeTable(h.changes, true)}</div>` : `<div class="empty">${esc(t('lg.no_history'))}</div>`}</div>`;
}

// ---- import: a table is read, what it would do is shown, then it is done
function importer(kind, done) {
  const dlg = document.createElement('dialog');
  dlg.className = 'aedit lgdlg';
  dlg.setAttribute('aria-label', t('lg.import'));
  dlg.innerHTML = `<h2>${esc(t('lg.import'))} · ${esc(t('lg.t_' + kind))}</h2><p class="muted">${esc(t('lg.import_sub'))}</p>
    <div class="afbtns" style="justify-content:flex-start"><label class="btn primary"><input type="file" accept=".csv,.txt,text/csv" hidden>${esc(t('lg.choose'))}</label><a class="btn" href="/api/ledger/export?kind=${kind}">${esc(t('lg.template'))}</a></div>
    <div id="lgPlan"></div><div class="afmsg" role="alert"></div><div class="afbtns"><button class="btn" data-x>${esc(t('nm.cancel'))}</button><button class="btn primary" data-go disabled>${esc(t('lg.import'))}</button></div>`;
  document.body.appendChild(dlg);
  dlg.onclose = () => dlg.remove();
  $('[data-x]', dlg).onclick = () => dlg.close();
  let csv = '';
  const go = $('[data-go]', dlg), msg = s => { $('.afmsg', dlg).textContent = s; };
  $('input[type=file]', dlg).onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    e.target.value = ''; msg(''); go.disabled = true; $('#lgPlan', dlg).innerHTML = '';
    // Excel on a Chinese Windows saves CSV as GB18030, not UTF-8
    const b = await f.arrayBuffer();
    try { csv = new TextDecoder('utf-8', {fatal: true}).decode(b); } catch (x) { csv = new TextDecoder('gb18030').decode(b); }
    try {
      const p = await call('POST', 'ledger/import', {kind, csv, dry: true}), c = p.counts;
      $('#lgPlan', dlg).innerHTML = `<p><b>${esc(t('lg.plan', {a: nf(c.add), c: nf(c.change), s: nf(c.same), e: nf(c.error)}))}</b></p>${p.lines?.length ? `<div class="blwrap lgplan"><table class="bltab"><tbody>${p.lines.map(l =>
        `<tr><td class="num muted">${nf(l.row)}</td><td><code>${esc(l.key)}</code> ${esc(l.name)}</td><td>${l.error ? `<span class="lgst bad">${esc(l.code === 'bad_field' ? badField(l) : l.error)}</span>` : `<span class="lgst ${l.action === 'add' ? 'ok' : 'info'}">${esc(t(l.action === 'add' ? 'lg.added' : 'lg.changed_one'))}</span>`}</td></tr>`).join('')}</tbody></table></div>` : ''}`;
      go.disabled = c.error > 0 || c.add + c.change === 0;
    } catch (x) { msg(x.message); }
  };
  go.onclick = async () => {
    try { await call('POST', 'ledger/import', {kind, csv}); dlg.close(); saved(); done(); } catch (x) { msg(reportText(x)); }
  };
  dlg.showModal();
}

// ---- the inventory file as text
async function textEditor(box, done) {
  const inv = await call('GET', 'inventory').catch(() => null);
  if (!inv) return;
  box.innerHTML = `<p class="muted">${esc(t('src.names_help'))}</p><pre class="lgsyntax">device 10.0.0.1       Core router site=HQ rack=A01 u=38 height=2 model=CR-9000
iface  10.0.0.1 3     Uplink speed=1G isp=Carrier_A circuit=SH-1001 commit=400M
net    192.168.3.0/24 Office country=JP vlan=10
host   192.168.3.28   File server owner=IT_team
snmp   10.0.0.1       public
product Acme          vip=198.51.100.0/23
product Public web    vip=203.0.113.5 billing=95 commit=300Mbps price=3000/Mbps
pool All services     members=Shop,Public_web billing=volume included=1TB price=10/GB
currency ¥</pre><textarea class="inv" id="inv" spellcheck="false">${esc(inv.text)}</textarea>
    <div class="blctl"><button class="btn primary" id="invSave">${esc(t('src.save'))}</button><span class="afmsg" id="invMsg" role="alert"></span></div>`;
  $('#invSave').onclick = async () => {
    try { await call('POST', 'inventory', {text: $('#inv').value, rev: inv.rev}); saved(); done(); } catch (e) { $('#invMsg').textContent = reportText(e); }
  };
}

window.T66.ledgerPage = view;
// Name an address from anywhere: only the name changes, whatever else the
// ledger holds about it stays.
window.T66.nameOne = async (kind, key, name) => {
  const row = (await load(kind, {q: key, state: 'registered', limit: 5000})).rows.find(r => r.key === key);
  if (!name && !row) return;
  if (!name && kind === 'host' && !Object.keys(row.attrs || {}).length) return call('DELETE', 'ledger/item', {kind, key, old: row.old});
  await call('POST', 'ledger/item', {kind, key, name, attrs: row?.attrs || {}, was: row ? key : '', old: row?.old || ''});
};
})();
