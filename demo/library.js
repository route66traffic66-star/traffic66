// The malicious address library (called from app.js): looking addresses up in
// it, and what it holds. The library marks traffic on every installation;
// looking up and updating need a licence. Uses the helpers of app.js.
(() => {
'use strict';
const {esc, t, nf, fmtBytes, ipCell, V, adm, failText, toast, country, status, panel, paywall, state, render} = window.T66;
const LANG = () => window.T66.LANG;
const day = v => new Intl.DateTimeFormat(LANG(), {dateStyle: 'medium'}).format(new Date(v));
const at = v => new Intl.DateTimeFormat(LANG(), {dateStyle: 'short', timeStyle: 'short'}).format(new Date(v));
const isIP = s => /^\d+(\.\d+){3}$/.test(s) || /^[0-9a-f:]*:[0-9a-f:.]*$/i.test(s);
const MARK = 3; // see enrich.LibraryMarks
let seq = 0;

// verdict says what an entry is known for, the gravest first.
function verdict(h) {
  const out = [];
  if (h.trusted) out.push(status('ok', t('lib.v_trusted')));
  (h.own || []).forEach(n => out.push(status('bad', t('lib.v_own', {x: n}))));
  if (h.hijacked) out.push(status('bad', t('lib.v_hijacked')));
  if (h.lists >= MARK) out.push(status('bad', t('lib.v_attack')));
  else if (h.lists > 0) out.push(status('warn', t('lib.v_weak')));
  if (h.tor) out.push(status('warn', t('lib.v_tor')));
  return out.join('&ensp;');
}
const owner = h => [h.cc ? esc(country(h.cc)) : '', h.asn ? `${V('asn', h.asn, 'AS' + h.asn)}${h.org ? ` <span class="muted">${esc(h.org)}</span>` : ''}` : ''].filter(Boolean).join(' · ');

async function search(box, q) {
  const n = ++seq, url = p => '/api/library/' + p + '?q=' + encodeURIComponent(q);
  const r = await fetch(url('search')).catch(() => null);
  if (n !== seq || !box.isConnected) return;
  const d = r ? await r.json().catch(() => ({})) : {};
  if (!r || !r.ok) {
    box.innerHTML = `<div class="verdict warn" style="margin:12px 0 0">${esc(d.code === 'library_short' ? t('lib.short') : d.code === 'not_registered' ? t('pay.note_std') : r ? failText(r, d) : t('err.network'))}</div>`;
    return;
  }
  const rows = d.rows || [], one = d.kind === 'address' ? q.trim() : '';
  const near = d.near ? ' ' + esc(t('lib.near', {n: nf(d.near)})) : '';
  const seenCell = h => isIP(h.entry) ? `<td class="num" data-seen="${esc(h.entry)}"><span class="muted">…</span></td>` : '<td class="num muted">—</td>';
  box.innerHTML = `<p class="libsum">${rows.length ? esc(t(d.total > rows.length ? 'lib.found_top' : 'lib.found', {n: nf(d.total), m: nf(rows.length)})) : status('ok', one ? t('lib.none_ip', {x: one}) : t('lib.none'))}${near}${one && !rows.some(h => h.entry === one) ? ` <span data-seen="${esc(one)}" data-long></span>` : ''}</p>
    ${rows.length ? `<table><tr><th>${t('lib.col_addr')}</th><th>${t('lib.col_known')}</th><th class="num">${t('lib.col_lists')}</th><th>${t('lib.col_owner')}</th><th class="num">${t('lib.col_seen')}</th></tr>
      ${rows.map(h => `<tr><td>${isIP(h.entry) ? ipCell(h.entry) : esc(h.entry)}</td><td>${verdict(h)}</td><td class="num">${h.lists ? nf(h.lists) : '—'}</td><td>${owner(h)}</td>${seenCell(h)}</tr>`).join('')}</table>` : ''}`;
  // the installation's own traffic: read from the flow records, after the
  // answer is on the screen
  const s = await fetch(url('seen')).then(x => x.ok ? x.json() : null).catch(() => null);
  if (n !== seq || !box.isConnected) return;
  box.querySelectorAll('[data-seen]').forEach(c => {
    const v = s && (s.seen || {})[c.dataset.seen];
    if (!s) { c.textContent = '—'; return; }
    if (c.hasAttribute('data-long')) { c.innerHTML = esc(v ? t('lib.seen_ip', {n: fmtBytes(v.wire), t: at(v.last)}) : t('lib.seen_not')) + (v ? ' ' + ipCell(c.dataset.seen) : ''); return; }
    // one that is in the traffic can have been marked wrongly
    c.innerHTML = v ? `<b class="up">${fmtBytes(v.wire)}</b> <span class="muted">${esc(at(v.last))}</span>${rows.some(h => h.entry === c.dataset.seen && !h.trusted) ? ' ' + window.T66.trust.button(c.dataset.seen) : ''}` : `<span class="muted">${esc(t('lib.never'))}</span>`;
  });
}

window.T66.libraryPage = async (el, tabs) => {
  const r = await fetch('/api/library').catch(() => { throw new Error(t('err.network')); });
  if (r.status === 401) { window.T66.showLogin(); throw new Error('login'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(failText(r, d));
  const can = d.editable && adm(), off = d.state === 'cleared';
  const age = d.built ? Math.max(0, Math.floor((Date.now() - Date.parse(d.built)) / 864e5)) : 0;
  const kpi = (lab, n, sub) => `<div class="kpi"><div class="lab">${esc(lab)}</div><div class="n">${n}</div><div class="d muted">${esc(sub)}</div></div>`;
  el.innerHTML = `${tabs}<div class="grid">
    ${d.search ? panel('c12', t('lib.search'), '', `<form class="libform" id="libForm"><input type="search" id="libQ" maxlength="100" spellcheck="false" autocomplete="off" value="${esc(state.lq || '')}" placeholder="185.220.101.0/24" aria-label="${esc(t('lib.search'))}"><button class="primary">${esc(t('lib.go'))}</button></form>
      <p class="muted" style="font-size:var(--fs-4);margin:8px 0 0">${esc(t('lib.how'))}</p><div id="libOut"></div>`)
    : `<div class="panel c12">${paywall(t('lib.search'), t('lib.lead'), 'pay.note_std')}</div>`}
    ${panel('c12', t('lib.title'), '', `${off ? `<div class="verdict warn" style="margin:0 0 12px">${esc(t('lib.cleared'))}</div>` : d.old ? `<div class="verdict warn" style="margin:0 0 12px">${esc(t(d.search ? 'lib.old' : 'lib.old_free', {n: nf(d.max_days)}))}</div>` : ''}
      ${off ? '' : `<div class="kpis k4">
        ${kpi(t('lib.k_addr'), nf(d.addresses), t('lib.k_addr_sub'))}
        ${kpi(t('lib.k_mark'), nf(d.marking), t('lib.k_mark_sub', {n: nf(d.mark_lists)}))}
        ${kpi(t('lib.k_net'), nf(d.networks), t(d.networks ? 'lib.k_net_sub' : 'lib.k_net_none'))}
        ${kpi(t('lib.k_date'), esc(day(d.built)), t(d.state === 'builtin' ? 'lib.k_builtin' : 'lib.k_updated', {n: nf(age)}))}</div>`}
      ${off ? '' : `<p class="muted" style="font-size:var(--fs-5);margin:12px 0 0">${esc(t('lib.what', {n: nf(d.mark_lists), d: nf(d.max_days)}))}</p>`}
      ${(d.sources || []).length ? `<p class="muted" style="font-size:var(--fs-4);margin:6px 0 0">${esc(t('lib.sources'))} ${d.sources.map(s => `<a class="lnk" href="${esc(s.home)}" target="_blank" rel="noopener noreferrer">${esc(s.name)}</a> – ${esc(s.licence)}`).join(' · ')}</p>` : ''}
      ${can ? `<div class="afbtns" style="justify-content:flex-start;margin-top:12px">${d.search ? `<button class="btn" data-lib="update">${esc(t('lib.update'))}</button>` : ''}${d.state === 'builtin' ? '' : `<button class="btn" data-lib="restore">${esc(t('lib.restore'))}</button>`}${off ? '' : `<button class="btn danger" data-lib="clear">${esc(t('lib.clear'))}</button>`}<span id="libMsg" class="slmsg" role="status"></span></div>` : ''}`)}
  </div>`;
  const form = el.querySelector('#libForm'), out = el.querySelector('#libOut');
  if (form) {
    const inp = el.querySelector('#libQ');
    form.onsubmit = e => {
      e.preventDefault();
      state.lq = inp.value.trim();
      window.T66.writeHash();
      if (state.lq) search(out, state.lq); else { seq++; out.innerHTML = ''; }
    };
    inp.onsearch = () => { if (!inp.value) form.onsubmit(new Event('submit')); };
    if (state.lq) search(out, state.lq);
    if (!window.T66Nav.phone()) inp.focus({preventScroll: true});
  }
  el.querySelectorAll('[data-lib]').forEach(b => b.onclick = async () => {
    const act = b.dataset.lib, msg = el.querySelector('#libMsg');
    if (act === 'clear' && !confirm(t('lib.clear_ask'))) return;
    el.querySelectorAll('[data-lib]').forEach(x => { x.disabled = true; });
    msg.className = 'slmsg'; msg.textContent = act === 'update' ? t('lib.updating') : '';
    const r = await fetch('/api/library', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({action: act})}).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    if (!r || !r.ok) {
      el.querySelectorAll('[data-lib]').forEach(x => { x.disabled = false; });
      msg.className = 'slmsg bad'; msg.textContent = t('lib.failed', {e: r ? failText(r, j) : t('err.network')});
      return;
    }
    toast((j.missing || []).length ? t('lib.partly', {x: j.missing.join(', ')}) : t('lib.done'));
    render();
  });
};

// knownLine is what the library says about one address, for its own page;
// nothing for an address it does not hold.
window.T66.knownLine = async (el, ip) => {
  const d = await fetch('/api/library/search?q=' + encodeURIComponent(ip)).then(r => r.ok ? r.json() : null).catch(() => null);
  const rows = d && d.rows || [];
  if (!el.isConnected || !rows.length) return;
  el.innerHTML = `<div class="verdict warn" style="margin:10px 0 0">${rows.map(h => `${h.entry === ip ? '' : esc(h.entry) + ' '}${verdict(h)}${h.lists ? ' ' + esc(t('lib.on_lists', {n: nf(h.lists)})) : ''}`).join(' · ')} ${rows.some(h => h.trusted) ? '' : window.T66.trust.button(ip)}</div>`;
};
})();
