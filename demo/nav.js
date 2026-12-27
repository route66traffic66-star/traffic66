// The menu. The pages are grouped by what they are for. In a group, the pages
// the licence opens come first and the others after them with a lock; a group
// with nothing open goes last. Groups fold, all at once if wanted, and a page
// marked as a favourite moves to the top of the menu, which never folds, so
// that favourites with everything else folded make a short menu. Both are
// kept in the browser, for each user of it.
//
// A phone gets the few pages that are worth opening on one, in one plain
// list; see PHONE.
(() => {
'use strict';
const nav = document.getElementById('nav'), all = document.getElementById('navAll');
const phone = matchMedia('(pointer:coarse) and (max-width:600px), (pointer:coarse) and (max-height:500px)');
const PHONE = ['overview', 'topn', 'traffic', 'threats', 'findings'];
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8z"/></svg>';

const items = [...nav.querySelectorAll('.navit')];
items.forEach((it, i) => {
  it.dataset.it = it.firstElementChild.dataset.v;
  it.dataset.n = i;
  it.home = it.parentElement;
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'navfav'; b.dataset.fav = it.dataset.it; b.innerHTML = STAR;
  it.append(b);
});
const groups = [...nav.querySelectorAll('.navGroup')];
const favGroup = groups.shift(), favBox = favGroup.querySelector('.navItems');

let who = null, pref = {fav: [], fold: []}, last = {locked: new Set(), plain: false, t: k => k};
const key = () => 't66.nav.' + who;
function load(user) {
  who = user;
  pref = {fav: [], fold: []};
  try {
    const p = JSON.parse(localStorage.getItem(key()) || '{}'), ok = a => (Array.isArray(a) ? a : []).filter(x => typeof x === 'string');
    pref = {fav: ok(p.fav).filter(v => items.some(it => it.dataset.it === v)), fold: ok(p.fold)};
  } catch (e) {}
}
function save() { try { localStorage.setItem(key(), JSON.stringify(pref)); } catch (e) {} draw(); }

// put makes box hold exactly these, in this order, and touches nothing when
// it already does: the menu is arranged again with every status update, and
// moving a button takes the focus off it.
function put(box, els, before = null) {
  const now = [...box.children].filter(c => els.includes(c) || c.matches('.navit'));
  if (now.length === els.length && now.every((c, i) => c === els[i])) return;
  els.forEach(e => box.insertBefore(e, before));
}
function draw() {
  const {locked, plain, t} = last, small = phone.matches, bare = plain || small;
  const fav = bare ? [] : pref.fav;
  const of = v => items.find(it => it.dataset.it === v);
  for (const it of items) {
    const v = it.dataset.it, on = fav.includes(v), b = it.lastElementChild;
    it.firstElementChild.classList.toggle('navlocked', locked.has(v));
    it.classList.toggle('offphone', small && !plain && !PHONE.includes(v));
    b.hidden = bare;
    b.setAttribute('aria-pressed', on);
    b.title = t(on ? 'nav.fav_del' : 'nav.fav_add');
    b.setAttribute('aria-label', b.title + ': ' + it.firstElementChild.textContent.trim());
  }
  put(favBox, fav.map(of));
  favGroup.hidden = !fav.length;
  const shut = g => items.filter(it => it.home.parentElement === g).every(it => locked.has(it.dataset.it));
  for (const g of groups) {
    const box = g.querySelector('.navItems');
    put(box, items.filter(it => it.home === box && !fav.includes(it.dataset.it))
      .sort((a, b) => locked.has(a.dataset.it) - locked.has(b.dataset.it) || a.dataset.n - b.dataset.n));
    const folded = !bare && pref.fold.includes(g.dataset.g);
    g.classList.toggle('folded', folded);
    g.querySelector('.navLabel').setAttribute('aria-expanded', !folded);
  }
  put(nav, [...groups].sort((a, b) => shut(a) - shut(b)), document.getElementById('demo'));
  all.parentElement.hidden = bare;
  const folded = groups.every(g => pref.fold.includes(g.dataset.g));
  all.textContent = t(folded ? 'nav.unfold_all' : 'nav.fold_all');
  all.setAttribute('aria-expanded', !folded);
}
nav.addEventListener('click', e => {
  const f = e.target.closest('[data-fold]'), s = e.target.closest('[data-fav]');
  if (f) {
    const g = f.dataset.fold;
    pref.fold = pref.fold.includes(g) ? pref.fold.filter(x => x !== g) : [...pref.fold, g];
    save();
  } else if (s) {
    const v = s.dataset.fav;
    pref.fav = pref.fav.includes(v) ? pref.fav.filter(x => x !== v) : [...pref.fav, v];
    save();
    s.focus();
  } else if (e.target.closest('#navAll')) {
    pref.fold = groups.every(g => pref.fold.includes(g.dataset.g)) ? [] : groups.map(g => g.dataset.g);
    save();
  }
});
phone.addEventListener('change', () => { document.documentElement.classList.toggle('phone', phone.matches); draw(); });
document.documentElement.classList.toggle('phone', phone.matches);

window.T66Nav = {
  // arrange draws the menu: for whom, which pages the licence keeps shut,
  // and plain for an account that has a single page.
  arrange(user, locked, plain, t) {
    if (user !== who) load(user);
    last = {locked, plain, t};
    draw();
  },
  phone: () => phone.matches,
  onPhone: v => PHONE.includes(v) || ['library', 'detail', 'account', 'help'].includes(v),
};
})();
