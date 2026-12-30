// Trusting an address that a list marks wrongly (called from app.js): the
// button beside a mark, the form that asks for the reason, and the lines in
// the settings. Any element with data-trust="address,address" opens the form.
// Uses the helpers of app.js.
(() => {
'use strict';
const {esc, t, nf, adm, failText, toast, ipCell, panel, statusChanged, render} = window.T66;
const post = async body => {
  const r = await fetch('/api/threats/trust', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)}).catch(() => null);
  const j = r ? await r.json().catch(() => ({})) : {};
  if (!r || !r.ok) throw new Error(r ? failText(r, j) : t('err.network'));
  return j;
};

// button is the way to the form, for an administrator; ips is one address or
// several.
const button = (ips, cls = 'btn sm') => adm() && ips.length ? `<button class="${cls}" data-trust="${esc([].concat(ips).join(','))}">${esc(t('tr.btn'))}</button>` : '';

async function form(ips) {
  const d = await fetch('/api/threats/trust?ip=' + encodeURIComponent(ips.join(','))).then(r => r.ok ? r.json() : null).catch(() => null);
  const own = (d && d.addresses || []).filter(a => a.own).map(a => a.ip);
  const dlg = document.createElement('dialog');
  dlg.className = 'aedit embdlg trdlg';
  dlg.innerHTML = `<form method="dialog"><h2>${esc(t('tr.title'))}</h2>
      <p class="trips">${ips.map(x => `<b>${esc(x)}</b>`).join(' ')}</p>
      ${own.length ? `<div class="verdict warn" style="margin:0 0 12px">${esc(t('tr.own', {x: own.join(', ')}))}</div>` : ''}
      <p class="muted" style="margin:0 0 12px">${esc(t('tr.sub', {x: t('nav.geodb')}))}</p>
      <div class="aform"><div class="afield afwide"><label for="trWhy">${esc(t('tr.why'))}</label><input id="trWhy" maxlength="200" required autocomplete="off" placeholder="${esc(t('tr.why_ph'))}"></div></div>
      <div class="afbtns"><span class="slmsg bad" role="alert"></span><button type="button" class="btn" data-cancel>${esc(t('rk.cancel'))}</button><button type="submit" class="btn primary" value="ok">${esc(t('tr.go'))}</button></div></form>`;
  document.body.appendChild(dlg);
  dlg.addEventListener('close', () => dlg.remove());
  dlg.querySelector('[data-cancel]').onclick = () => dlg.close('cancel');
  dlg.querySelector('form').addEventListener('submit', async e => {
    if (e.submitter && e.submitter.value !== 'ok') return;
    e.preventDefault();
    const btn = e.submitter || dlg.querySelector('button[type=submit]');
    if (btn) btn.disabled = true;
    try {
      const j = await post({ips, note: dlg.querySelector('#trWhy').value});
      dlg.close();
      toast(j.closed ? t('tr.done_n', {n: nf(j.closed)}) : t('tr.done'));
      statusChanged(); render();
    } catch (err) {
      if (btn) btn.disabled = false;
      dlg.querySelector('.slmsg').textContent = err.message;
    }
  });
  dlg.showModal();
  dlg.querySelector('#trWhy').focus();
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-trust]');
  if (b) { e.stopPropagation(); form(b.dataset.trust.split(',').filter(Boolean)); }
}, true);

// ownPanel names the operator's own addresses that are on public blacklists.
const ownPanel = d => !(d.own_listed || []).length ? '' : panel('c12', t('tr.own_title', {n: nf(d.own_listed_total)}), '', `<p class="muted" style="font-size:var(--fs-5);margin:0 0 10px">${esc(t('tr.own_sub'))}</p>
    <div class="ownl">${d.own_listed.map(x => `<span>${ipCell(x)} ${button(x)}</span>`).join('')}</div>${d.own_listed_total > d.own_listed.length ? `<p class="muted" style="margin:8px 0 0">…</p>` : ''}`);

// lines is the trusted addresses in the settings: what each is trusted for,
// by whom and since when, with the text of the file under them.
const lines = (d, can) => {
  const rows = d.trusted_rows || [], day = v => v ? new Intl.DateTimeFormat(window.T66.LANG, {dateStyle: 'medium'}).format(new Date(v + 'T00:00:00')) : '';
  return `${rows.length ? `<table><tr><th>${t('lib.col_addr')}</th><th>${t('tr.why')}</th><th>${t('tr.by')}</th><th>${t('tr.on')}</th><th><span class="vh">#</span></th></tr>
      ${rows.map(x => `<tr><td>${esc(x.entry)}</td><td>${esc(x.note || '')}</td><td>${esc(x.by || '')}</td><td class="nw">${esc(day(x.on))}</td><td class="nw" style="text-align:end">${can ? `<button class="btn sm" data-untrust="${esc(x.entry)}">${esc(t('tr.revoke'))}</button>` : ''}</td></tr>`).join('')}</table>` : `<p class="empty" style="padding:6px 0 10px">${esc(t('tr.none'))}</p>`}`;
};
const bindLines = (host, again) => host.querySelectorAll('[data-untrust]').forEach(b => b.onclick = async () => {
  if (!confirm(t('tr.revoke_ask', {x: b.dataset.untrust}))) return;
  try { await post({entry: b.dataset.untrust, off: true}); toast(t('tr.revoked')); again(); } catch (err) { toast(err.message); }
});
window.T66.trust = {button, ownPanel, lines, bindLines};
})();
