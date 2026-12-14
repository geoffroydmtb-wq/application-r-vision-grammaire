/* Grammaire anglaise, révision (GMZ Group)
   Site statique : lit data/chapitres.json, data/regles/Cx.json, data/qcm/Cx.json. */
(function () {
  'use strict';

  /* Version de l'app : à changer avec tools/release.py (met aussi à jour version.json et index.html). */
  const APP_VERSION = '1.10.0';
  const APP_DATE = '14 décembre 2026';

  /* ---------- Utilitaires ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const DAY = 86400000;
  const now = () => Date.now();
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const fmtNote = x => (Math.round(x * 10) / 10).toString().replace('.', ',');
  const norm = s => String(s || '').toLowerCase().replace(/[’‘`]/g, "'").replace(/[.!?;,]+$/g, '').replace(/\s+/g, ' ').trim();
  const plural = (n, s, p) => n + ' ' + (n > 1 ? (p || s + 's') : s);
  const chapNum = id => String(id).replace(/^C/, '');

  const IC = {
    fiches: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
    flashcards: '<rect x="8" y="8" width="13" height="13" rx="2.5"/><path d="M16 8V5.5A2.5 2.5 0 0 0 13.5 3h-8A2.5 2.5 0 0 0 3 5.5v8A2.5 2.5 0 0 0 5.5 16H8"/>',
    express: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    qcm: '<circle cx="12" cy="12" r="9"/><path d="m8.5 12.2 2.4 2.4 4.6-5"/>',
    erreurs: '<path d="M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4.5"/><path d="M12 17.2h.01"/>',
    reglages: '<path d="M3 7h11M18 7h3M3 17h5M12 17h9"/><circle cx="16" cy="7" r="2.2"/><circle cx="10" cy="17" r="2.2"/>',
    right: '<path d="m9 6 6 6-6 6"/>', down: '<path d="m6 9 6 6 6-6"/>', left: '<path d="m15 6-6 6 6 6"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    dl: '<path d="M12 4v11M7 10.5l5 5 5-5"/><path d="M5 19.5h14"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M10.6 5.1A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-2.9 3.9M6.6 6.6A17.4 17.4 0 0 0 2 12s3.6 7 10 7a10.4 10.4 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="m3 3 18 18"/>',
    zoomin: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M8 11h6M11 8v6"/>', zoomout: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M8 11h6"/>', check: '<path d="M5 12.5 10 17 19 7"/>', search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'
  };
  const icon = (n, cls) => `<svg class="i${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
  const logo = size => `<div class="logo" style="width:${size}px;height:${size}px"><div class="pane"></div><b style="font-size:${Math.round(size * 0.5)}px">G</b><small style="font-size:${Math.max(4, Math.round(size * 0.092))}px">GMZ</small></div>`;
  const markG = '<span class="mark-g">G<small>GMZ</small></span>';
  // Chiffre à toucher : ouvre la roue de sélection du téléphone (liste native).
  const numPicker = (id, values, cur, suffix) => `<label class="picker"><span class="pv" id="${id}-v">${cur}${suffix || ''}</span><svg class="i ud" viewBox="0 0 24 24" aria-hidden="true"><path d="m8 9 4-4 4 4"/><path d="m8 15 4 4 4-4"/></svg><select id="${id}" aria-label="Choisir">${values.map(x => `<option value="${x}"${x === cur ? ' selected' : ''}>${x}${suffix || ''}</option>`).join('')}</select></label>`;
  const range = (a, b, step) => { const o = []; for (let x = a; x <= b; x += step) o.push(x); return o; };
  const pageTitle = (t, act) => `<div class="page-title">${markG}<h1>${esc(t)}</h1>${act ? `<div class="act">${act}</div>` : ''}</div>`;

  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Fondu enchaîné natif (View Transitions) quand le navigateur le permet.
  function withVT(fn) {
    if (document.startViewTransition && !reduced()) document.startViewTransition(fn);
    else fn();
  }
  // Entrée douce du contenu d'une page.
  function animateIn(el) {
    if (!el || reduced()) return;
    el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter');
    clearTimeout(el._enterT);
    el._enterT = setTimeout(() => el.classList.remove('enter'), 800);
  }
  // Ouverture et fermeture animées des blocs dépliables (<details> avec .dc).
  function smoothDetails(root) {
    $$('details', root).forEach(d => {
      if (d.dataset.smooth) return;
      d.dataset.smooth = '1';
      const sum = $('summary', d), dc = $(':scope > .dc', d);
      if (!sum || !dc) return;
      sum.addEventListener('click', e => {
        e.preventDefault();
        if (reduced()) { d.open = !d.open; return; }
        if (d.dataset.busy) return;
        d.dataset.busy = '1';
        const ease = 'cubic-bezier(.25,.8,.25,1)';
        if (!d.open) {
          d.open = true;
          const h = dc.scrollHeight;
          dc.animate([{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }], { duration: 320, easing: ease }).onfinish = () => { delete d.dataset.busy; };
        } else {
          const h = dc.scrollHeight;
          dc.animate([{ height: h + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 260, easing: ease }).onfinish = () => { d.open = false; delete d.dataset.busy; };
        }
      });
    });
  }
  function setOpen(d, open) {
    if (d.open === open) return;
    const sum = $('summary', d);
    if (sum && d.dataset.smooth) sum.click(); else d.open = open;
  }

  function toast(msg) {
    const t = document.createElement('div');
    t.className = 'toast'; t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2200);
  }

  /* ---------- Réglages et stockage local ---------- */
  const KEY = 'gmz-grammaire-v1';
  const PALETTE = ['#FFFFFF', '#E3DBFB', '#D3EBD6', '#F8D3CC', '#EEF0B3', '#D3E3FA'];
  const TITLE_COLORS = ['#2F5BEA', '#D23A2E', '#1C8545', '#D26A16', '#7A3FD1', '#0E8A8A'];
  const PRESETS = {
    'Défaut': { regle: '#E3DBFB', explication: '#FFFFFF', exemples: '#D3EBD6', erreurs: '#F8D3CC', piege: '#EEF0B3', declencheurs: '#D3E3FA' },
    'GMZ': { regle: '#FFD9D9', explication: '#F2F2F2', exemples: '#CFE2F3', erreurs: '#FFE2C6', piege: '#FFF2CC', declencheurs: '#E4F3E6' },
    'Pastel': { regle: '#EEE8FB', explication: '#F8F6F1', exemples: '#E6F2E8', erreurs: '#FBE7E2', piege: '#F6F3DA', declencheurs: '#E5EEFB' },
    'Contraste': { regle: '#C7B5FF', explication: '#FFFFFF', exemples: '#A6DBB1', erreurs: '#F5AA9E', piege: '#E2E676', declencheurs: '#A6C6F6' }
  };
  // Couleur des titres imposée par certains thèmes (sinon couleur par défaut).
  const PRESET_TITLES = { 'GMZ': { regle: '#D23A2E', erreurs: '#D26A16' } };
  const PRESET_NAMES = ['Défaut', 'GMZ', 'Pastel', 'Contraste', 'Perso'];
  const snapshot = blocks => { const o = {}; blocks.forEach(b => { o[b.key] = { fill: b.fill, title: b.title || null }; }); return o; };
  const BLOCKS = [
    { key: 'regle', label: 'Règle', collapsed: false, hidden: false },
    { key: 'explication', label: 'Explication', collapsed: false, hidden: false },
    { key: 'exemples', label: 'Exemples', collapsed: true, hidden: false },
    { key: 'erreurs', label: 'Erreur à éviter', collapsed: false, hidden: false },
    { key: 'piege', label: 'Piège QCM', collapsed: true, hidden: false },
    { key: 'declencheurs', label: 'Mots déclencheurs', collapsed: true, hidden: false }
  ];
  function defaultSettings() {
    return {
      v: 2, style: 'glass', preset: 'Défaut', theme: 'auto', fontSize: 16, newPerDay: 20,
      blocks: BLOCKS.map(b => Object.assign({}, b, { fill: PRESETS['Défaut'][b.key] }))
    };
  }
  function load() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; }
    s = s || {};
    s.srs = s.srs || {}; s.q = s.q || {}; s.err = s.err || {}; s.daily = s.daily || {}; s.cleared = s.cleared || {};
    if (!s.settings || s.settings.v !== 2) s.settings = defaultSettings();
    if (!s.settings.custom) s.settings.custom = snapshot(s.settings.blocks);
    return s;
  }
  let S = load();
  // Signature de l'apparence : sert à dater ses changements pour la synchro entre appareils.
  let settingsSig = JSON.stringify(S.settings);
  function saveQuiet() { settingsSig = JSON.stringify(S.settings); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* stockage indisponible */ } }
  function save() {
    const sg = JSON.stringify(S.settings);
    if (sg !== settingsSig) S.settingsAt = now();
    saveQuiet(); schedulePush();
  }

  /* ---------- Thème ---------- */
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  function applyFont() { document.documentElement.style.setProperty('--card-font', (S.settings.fontSize || 16) + 'px'); }
  function applyTheme() {
    applyFont();
    const t = S.settings.theme === 'light' || S.settings.theme === 'dark' ? S.settings.theme : (mq.matches ? 'dark' : 'light');
    document.documentElement.dataset.theme = t;
    const sfx = t === 'dark' ? '-dark' : '';
    $$('link[rel="icon"]').forEach(l => { l.href = 'icons/icon-192' + sfx + '.png'; l.removeAttribute('media'); });
    const at = $('link[rel="apple-touch-icon"]'); if (at) at.href = 'icons/icon-180' + sfx + '.png';
    const tc = $('meta[name="theme-color"]:not([media])'); if (tc) tc.content = t === 'dark' ? '#0C1030' : '#EEF0F7';
  }
  if (mq.addEventListener) mq.addEventListener('change', () => { if (S.settings.theme === 'auto') applyTheme(); });

  /* ---------- Données ---------- */
  const D = { chapitres: [], regles: {}, qcm: {}, rules: {}, ready: false };
  async function getJSON(url) {
    const r = await fetch(url, { cache: 'no-cache' });
    if (!r.ok) throw new Error(url + ' : ' + r.status);
    return r.json();
  }
  async function loadData() {
    const c = await getJSON('data/chapitres.json');
    D.chapitres = c.chapitres;
    await Promise.all(D.chapitres.map(async ch => {
      if (ch.regles) {
        const r = await getJSON(ch.regles);
        D.regles[ch.id] = r.regles;
        r.regles.forEach(x => { x.chapitre = ch.id; D.rules[x.id] = x; });
      }
      if (ch.qcm) {
        const q = await getJSON(ch.qcm);
        D.qcm[ch.id] = q.questions.map(x => Object.assign({ chapitre: ch.id }, x));
      }
    }));
    D.ready = true;
  }
  const chap = id => D.chapitres.find(c => c.id === id);
  const chapLabel = id => { const c = chap(id); return c ? `C${c.numero}, ${c.titre}` : id; };
  const ruleChaps = () => D.chapitres.filter(c => D.regles[c.id]);
  const qcmChaps = () => D.chapitres.filter(c => D.qcm[c.id]);
  const allQuestions = ids => (ids || qcmChaps().map(c => c.id)).flatMap(id => D.qcm[id] || []);
  const allRules = ids => (ids || ruleChaps().map(c => c.id)).flatMap(id => D.regles[id] || []);
  const partName = t => String(t).replace(/^P\d+\.\s*/, '');

  /* ---------- Suivi des erreurs ---------- */
  /* Une erreur reste cachée 1 à 3 jours, puis revient dans l'onglet Erreurs.
     Une seule bonne réponse, une fois revenue, suffit pour la retirer.
     Ratée à son retour (ou « J'ai hésité ») : elle revient le lendemain. */
  const dayStart = k => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + k).getTime(); };
  const randDelay = () => dayStart(1 + Math.floor(Math.random() * 3));
  const isDue = e => !!e && (e.due || 0) <= now();
  function markWrong(ruleId, qid) {
    if (!ruleId) return;
    const old = S.err[ruleId];
    const e = old || { count: 0 };
    e.count += 1; e.last = now();
    if (!old) e.due = randDelay();
    else if (isDue(old)) e.due = dayStart(1);
    if (qid) { e.missed = e.missed || []; if (!e.missed.includes(qid)) e.missed.push(qid); }
    S.err[ruleId] = e;
  }
  function markRight(ruleId) {
    if (isDue(S.err[ruleId])) { delete S.err[ruleId]; S.cleared[ruleId] = now(); }
  }
  function markHesitant(ruleId, qid, wasErr) {
    if (!ruleId) return 0;
    const e = S.err[ruleId] || wasErr || { count: 0 };
    e.hesit = (e.hesit || 0) + 1; e.last = now();
    e.due = wasErr ? dayStart(1) : (S.err[ruleId] ? e.due : randDelay());
    if (qid) { e.missed = e.missed || []; if (!e.missed.includes(qid)) e.missed.push(qid); }
    S.err[ruleId] = e;
    return Math.round((e.due - dayStart(0)) / DAY);
  }
  const errLabel = e => {
    const h = e.hesit ? (e.count ? 'h' : 'H') + 'ésitation' + (e.hesit > 1 ? ' ' + e.hesit + ' fois' : '') : '';
    return [e.count ? `Ratée ${e.count} fois` : '', h].filter(Boolean).join(', ');
  };
  const errIds = () => Object.keys(S.err).filter(id => D.rules[id]);
  const dueIds = () => errIds().filter(id => isDue(S.err[id]));
  const errCount = () => dueIds().length;
  const inDays = k => k <= 0 ? 'aujourd’hui' : k === 1 ? 'demain' : 'dans ' + k + ' jours';

  /* ---------- Répétition espacée ---------- */
  const srsOf = id => S.srs[id] || { reps: 0, ease: 2.5, ivl: 0, due: 0 };
  function nextIvl(c, g) {
    if (c.reps === 0) return g === 4 ? 4 : 1;
    if (c.reps === 1) return g === 2 ? 2 : g === 3 ? 3 : 6;
    return Math.max(1, Math.round(c.ivl * (g === 2 ? 1.2 : g === 3 ? c.ease : c.ease * 1.3)));
  }
  function rate(id, g) {
    const c = srsOf(id);
    if (g === 1) { c.reps = 0; c.ivl = 0; c.ease = Math.max(1.3, c.ease - 0.2); c.due = now() + 60000; }
    else {
      c.ivl = nextIvl(c, g);
      if (g === 2) c.ease = Math.max(1.3, c.ease - 0.15);
      if (g === 4) c.ease += 0.15;
      c.reps += 1; c.due = now() + c.ivl * DAY;
    }
    S.srs[id] = c;
  }
  function nextLabel(id, g) {
    if (g === 1) return '1 min';
    const d = nextIvl(srsOf(id), g);
    return d >= 30 ? Math.round(d / 30) + ' mois' : d + ' j';
  }
  function newLeftToday() {
    if (S.daily.date !== today()) S.daily = { date: today(), newCount: 0 };
    return Math.max(0, S.settings.newPerDay - S.daily.newCount);
  }
  function cardStats(ids) {
    const rules = allRules(ids);
    const due = rules.filter(r => S.srs[r.id] && S.srs[r.id].due <= now()).length;
    const fresh = rules.filter(r => !S.srs[r.id]).length;
    const learned = rules.filter(r => S.srs[r.id] && S.srs[r.id].reps > 0).length;
    return { total: rules.length, due, fresh, newToday: Math.min(fresh, newLeftToday()), learned };
  }

  /* ---------- Tirage des questions ---------- */
  function pickQuestions(pool, n) {
    const scored = pool.map(q => {
      const h = S.q[q.id];
      if (!h) return { q, pri: 0, sub: Math.random() };
      if (h.lastWrong) return { q, pri: 1, sub: Math.random() };
      return { q, pri: 2, sub: h.last || 0 };
    });
    scored.sort((a, b) => a.pri - b.pri || a.sub - b.sub);
    return shuffle(scored.slice(0, n).map(x => x.q));
  }
  function recordAnswer(q, ok) {
    const h = S.q[q.id] || { seen: 0, ok: 0 };
    h.seen += 1; if (ok) h.ok += 1; h.lastWrong = !ok; h.last = now();
    S.q[q.id] = h;
    if (ok) markRight(q.regle); else markWrong(q.regle, q.id);
    save(); updateNav();
  }

  /* ---------- Navigation ---------- */
  const TABS = [['fiches', 'Fiches'], ['flashcards', 'Cartes'], ['express', 'Express'], ['qcm', 'QCM'], ['erreurs', 'Erreurs'], ['reglages', 'Réglages']];
  function buildNav() {
    $('#side').innerHTML = `<div class="brand">${logo(48)}<div class="nm"><b>Grammaire</b><span>anglaise</span></div></div><div class="nav-links"><span class="pill" aria-hidden="true"></span>` +
      TABS.map(([k, l]) => `<a href="#${k}" data-tab="${k}">${icon(k)}<span>${l}</span>${k === 'erreurs' ? '<span class="n"></span>' : ''}</a>`).join('') + '</div>';
    $('#tabbar').innerHTML = '<span class="pill" aria-hidden="true"></span>' + TABS.map(([k, l]) => `<a href="#${k}" data-tab="${k}">${icon(k)}<span>${l}${k === 'erreurs' ? '<span class="n"></span>' : ''}</span></a>`).join('');
    window.addEventListener('resize', () => placePills(false));
  }
  let curTab = null;
  // Pastille de verre qui glisse sous l'onglet actif, avec un léger étirement « liquide ».
  function placePills(animate) {
    [['#tabbar', 'x'], ['#side .nav-links', 'y']].forEach(([sel, axis]) => {
      const box = $(sel); if (!box) return;
      const pill = $('.pill', box), a = $('a.active', box);
      if (!pill || !a || !a.offsetWidth) { if (pill) pill.style.opacity = a ? pill.style.opacity : '0'; return; }
      const x = a.offsetLeft, y = a.offsetTop, w = a.offsetWidth, h = a.offsetHeight;
      const from = pill.dataset.pos ? JSON.parse(pill.dataset.pos) : null;
      pill.style.width = w + 'px'; pill.style.height = h + 'px';
      pill.style.transform = `translate(${x}px, ${y}px)`;
      pill.style.opacity = '1';
      pill.dataset.pos = JSON.stringify({ x, y });
      if (animate && from && !reduced() && (from.x !== x || from.y !== y)) {
        const mx = (from.x + x) / 2, my = (from.y + y) / 2;
        const squish = axis === 'x' ? 'scale(1.22, .86)' : 'scale(.96, 1.18)';
        pill.animate([
          { transform: `translate(${from.x}px, ${from.y}px)` },
          { transform: `translate(${mx}px, ${my}px) ${squish}`, offset: 0.45 },
          { transform: `translate(${x}px, ${y}px)` }
        ], { duration: 520, easing: 'cubic-bezier(.3,.85,.3,1)' });
      }
    });
  }
  function updateNav(tab) {
    const n = errCount();
    $$('.n').forEach(x => { x.textContent = n ? ' ' + n : ''; });
    if (tab) {
      $$('[data-tab]').forEach(a => a.classList.toggle('active', a.dataset.tab === tab));
      const changed = curTab !== tab;
      curTab = tab;
      requestAnimationFrame(() => placePills(changed));
    }
  }

  /* ---------- Feuille modale ---------- */
  function openSheet(html, onReady, center) {
    $('#sheet').innerHTML = html;
    $('#modal').classList.toggle('center', !!center);
    $('#modal').hidden = false;
    $('#modal').classList.remove('show'); void $('#modal').offsetWidth; $('#modal').classList.add('show');
    const c = $('#sheet .js-close'); if (c) c.addEventListener('click', closeSheet);
    if (onReady) onReady($('#sheet'));
  }
  function closeSheet() { $('#modal').hidden = true; $('#sheet').innerHTML = ''; }
  const sheetHead = t => `<div class="sheet-head"><h2>${esc(t)}</h2><button class="circle js-close" aria-label="Fermer">${icon('x')}</button></div>`;

  /* ---------- Carte de règle ---------- */
  function blockHTML(b, r) {
    const flat = S.settings.style === 'flat';
    const cls = `blk ${flat ? 'flat' : 'glassb'} k-${b.key}`;
    const st = flat ? ` style="--fill:${esc(b.fill)}"` : '';
    let body = '', count = '';
    switch (b.key) {
      case 'regle': body = `<p>${esc(r.regle)}</p>`; break;
      case 'explication': body = `<p>${esc(r.explication)}</p>`; break;
      case 'exemples':
        count = r.exemples.length;
        body = r.exemples.map(x => `<div class="ex"><div class="en">${esc(x.en)}</div><div class="fr">${esc(x.fr)}</div></div>`).join('');
        break;
      case 'erreurs':
        body = r.erreurs.map(e => `<div class="err"><div class="wrong">${esc(e.faux)}</div><div class="right">${esc(e.correct)}</div><div class="why-s">${esc(e.pourquoi)}</div></div>`).join('');
        break;
      case 'piege': body = `<p>${esc(r.piege_qcm)}</p>`; break;
      case 'declencheurs': body = `<div class="trig">${r.declencheurs.map(d => `<span>${esc(d)}</span>`).join('')}</div>`; break;
    }
    const tc = b.title ? ` tc" style="--tc:${esc(b.title)}` : '';
    const lab = `<span class="lab${tc}">${esc(b.label)}${count ? ` <span class="cnt">${count}</span>` : ''}</span>`;
    if (b.collapsed) return `<details class="${cls}"${st}><summary>${lab}${icon('down')}</summary><div class="dc"><div class="dci">${body}</div></div></details>`;
    return `<div class="${cls}"${st}><div class="lab${tc}">${esc(b.label)}${count ? ` <span class="cnt" style="color:var(--ink-3);font-weight:400">${count}</span>` : ''}</div>${body}</div>`;
  }
  const blocksHTML = (r, cols) => `<div class="blocks${cols ? ' cols' : ''}">${S.settings.blocks.filter(b => !b.hidden).map(b => blockHTML(b, r)).join('')}</div>`;
  function openRule(id) {
    const r = D.rules[id];
    if (!r) return;
    const c = chap(r.chapitre);
    openSheet(`${sheetHead(chapLabel(r.chapitre))}<div class="card-q"><h2>${esc(r.intitule)}</h2></div>${blocksHTML(r, false)}${c && c.fiche ? `<a class="btn glassy block" style="margin-top:16px" href="#fiche-${c.id}">Ouvrir la fiche du chapitre ${c.numero}</a>` : ''}`,
      sh => { $$('a', sh).forEach(a => a.addEventListener('click', closeSheet)); smoothDetails(sh); });
  }

  // Contrôle segmenté : la pastille porte un nom de transition pour glisser d'une option à l'autre.
  const seg = (id, opts, cur, cls) => {
    const i = Math.max(0, opts.findIndex(o => o[0] === cur));
    return `<div class="seg${cls ? ' ' + cls : ''}" id="${id}" style="--n:${opts.length}"><span class="thumb" style="grid-column:${i + 1};view-transition-name:thumb-${id}"></span>${opts.map(([val, l], k) => `<button data-v="${val}" class="${val === cur ? 'on' : ''}" style="grid-column:${k + 1}">${l}</button>`).join('')}</div>`;
  };

  /* =========================================================
     FICHES
     ========================================================= */
  function startToday() {
    fcSel = ruleChaps().map(c => c.id);
    startFlash(false);
  }
  function viewFiches(v) {
    const st = cardStats();
    const toDo = st.due + st.newToday;
    const ne = errCount();
    const parts = [];
    D.chapitres.forEach(c => {
      let p = parts.find(x => x.n === c.partie);
      if (!p) { p = { n: c.partie, t: partName(c.partie_titre), items: [] }; parts.push(p); }
      p.items.push(c);
    });
    const ready = c => !!(c.fiche || D.regles[c.id]);
    const sub = c => ready(c) ? [D.regles[c.id] ? plural(D.regles[c.id].length, 'règle') : '', D.qcm[c.id] ? plural(D.qcm[c.id].length, 'question') : ''].filter(Boolean).join(', ') || 'Fiche seule' : 'À venir';
    const href = c => c.fiche ? `#fiche-${c.id}` : D.regles[c.id] ? `#flashcards-${c.id}` : '';
    const headline = toDo || ne
      ? `${toDo ? plural(toDo, 'carte') + ' à revoir' : ''}${toDo && ne ? ' et ' : ''}${ne ? plural(ne, 'erreur') + ' à reprendre' : ''}`
      : 'Tout est à jour. Un mini-QCM pour garder le rythme ?';
    v.innerHTML = `${pageTitle('Fiches')}
      <div class="today"><div><div class="k">Aujourd'hui</div><div class="h">${esc(headline)}</div></div>
        <button class="btn white" id="go-today">${toDo ? 'Commencer la séance' : ne ? 'Reprendre mes erreurs' : 'Lancer un mini-QCM'}</button></div>
      ${parts.map(p => `<div class="section-label">${esc(p.t)}</div>
        <div class="glass list chap-list">${p.items.map(c => {
          const h = href(c);
          const inner = `<span class="num">${c.numero}</span><span class="grow"><div class="t">${esc(c.titre)}</div><div class="s">${esc(sub(c))}</div></span>${h ? icon('right', 'chev') : ''}`;
          return h ? `<a class="li on" href="${h}">${inner}</a>` : `<div class="li off">${inner}</div>`;
        }).join('')}</div>
        <div class="tiles">${p.items.map(c => {
          const h = href(c);
          const inner = `<div class="k">Chapitre ${c.numero}</div><div class="t">${esc(c.titre)}</div><div class="s">${esc(sub(c))}</div>`;
          return h ? `<a class="glass tile on" href="${h}">${inner}</a>` : `<div class="glass tile">${inner}</div>`;
        }).join('')}</div>`).join('')}`;
    $('#go-today', v).addEventListener('click', () => {
      if (toDo) startToday();
      else if (ne) location.hash = '#erreurs';
      else { const c = qcmChaps()[0]; if (c) startMini(c.id); }
    });
  }

  let pdfLib = null;
  function loadPdfJs() {
    if (pdfLib) return Promise.resolve(pdfLib);
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'js/vendor/pdf.min.js';
      s.onload = () => { pdfLib = window['pdfjs-dist/build/pdf']; pdfLib.GlobalWorkerOptions.workerSrc = 'js/vendor/pdf.worker.min.js'; res(pdfLib); };
      s.onerror = rej;
      document.head.appendChild(s);
    });
  }
  function viewFiche(v, id) {
    const c = chap(id);
    if (!c || !c.fiche) { location.hash = '#fiches'; return; }
    let zoom = 1, doc = null;
    v.innerHTML = `<div class="back-head"><a class="circle" href="#fiches" aria-label="Retour">${icon('left')}</a><div><div class="k">Chapitre ${c.numero}</div><h1>${esc(c.titre)}</h1></div></div>
      <div class="seg-btns">
        <button class="btn glassy" id="dl">Télécharger</button>
        ${D.regles[id] ? `<a class="btn glassy" href="#flashcards-${id}">Cartes</a>` : ''}
        ${D.qcm[id] ? `<button class="btn blue" id="mini">Mini-QCM</button>` : ''}
      </div>
      <div class="pdf-zoom"><button data-z="-" aria-label="Réduire">${icon('zoomout')}</button><button data-z="+" aria-label="Agrandir">${icon('zoomin')}</button></div>
      <div class="pdf-wrap"><div class="pdf" id="pages"><p style="padding:20px;color:#555">Ouverture de la fiche…</p></div></div>`;
    const mini = $('#mini', v); if (mini) mini.addEventListener('click', () => startMini(id));
    const pages = $('#pages', v);
    // Le PDF est chargé une seule fois : il sert à l'affichage et au bouton Télécharger.
    const fname = `C${c.numero} - ${c.titre}.pdf`;
    let file = null;
    const bytesP = fetch(c.fiche).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status)))
      .then(b => { try { file = new File([b], fname, { type: 'application/pdf' }); } catch (e) { file = new Blob([b], { type: 'application/pdf' }); file.name = fname; } return b; });
    bytesP.catch(() => {});
    $('#dl', v).addEventListener('click', () => downloadFiche(c, () => file, bytesP));
    async function draw() {
      const w = Math.min(($('.pdf-wrap', v).clientWidth || 800), 900) * zoom;
      const ratio = window.devicePixelRatio || 1;
      pages.innerHTML = '';
      pages.style.width = w + 'px';
      for (let i = 1; i <= doc.numPages; i++) {
        const p = await doc.getPage(i);
        const vp0 = p.getViewport({ scale: 1 });
        const vp = p.getViewport({ scale: (w / vp0.width) * ratio });
        const cv = document.createElement('canvas');
        cv.width = vp.width; cv.height = vp.height;
        pages.appendChild(cv);
        await p.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
      }
    }
    loadPdfJs().then(lib => bytesP.then(b => lib.getDocument({ data: new Uint8Array(b.slice(0)) }).promise, () => lib.getDocument(c.fiche).promise))
      .then(d => { doc = d; return draw(); })
      .catch(() => { pages.innerHTML = `<p style="padding:20px;color:#333">La fiche ne peut pas s'afficher ici. <a style="color:#2F5BEA" href="${esc(c.fiche)}" target="_blank" rel="noopener">Ouvrir le PDF</a></p>`; });
    $$('[data-z]', v).forEach(b => b.addEventListener('click', () => {
      if (!doc) return;
      zoom = Math.min(2.5, Math.max(0.6, zoom + (b.dataset.z === '+' ? 0.25 : -0.25)));
      draw();
    }));
  }

  /* ---------- Télécharger une fiche sans quitter l'app ----------
     Sur téléphone : la fenêtre de partage du système (« Enregistrer dans Fichiers »…),
     ouverte au-dessus de l'app. Sur ordinateur : téléchargement direct.
     Dans les deux cas, une fenêtre reste ouverte avec un bouton pour revenir à l'app. */
  const touchDevice = () => window.matchMedia('(pointer: coarse)').matches;
  function saveFile(f, name, url) {
    if (f && touchDevice() && navigator.share && navigator.canShare) {
      let ok = false;
      try { ok = navigator.canShare({ files: [f] }); } catch (e) { ok = false; }
      if (ok) return navigator.share({ files: [f], title: name }).then(() => 'ok', e => (e && e.name === 'AbortError' ? 'cancel' : 'fail'));
    }
    if (!f) return Promise.resolve('fail');
    const href = URL.createObjectURL(f);
    const a = document.createElement('a');
    a.href = href; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 60000);
    return Promise.resolve(touchDevice() ? 'dl-touch' : 'dl');
  }
  function downloadFiche(c, getFile, bytesP) {
    const name = `C${c.numero} - ${c.titre}.pdf`;
    const MSG = {
      wait: 'Préparation de la fiche…',
      ready: 'La fiche est prête. Touche « Enregistrer la fiche ».',
      share: 'Dans la fenêtre qui s’ouvre, choisis « Enregistrer dans Fichiers » (ou une autre app).',
      ok: 'Fiche enregistrée.',
      cancel: 'Enregistrement annulé. Tu peux réessayer.',
      dl: 'La fiche est dans ton dossier Téléchargements.',
      'dl-touch': 'La fiche est dans tes téléchargements.',
      fail: 'Impossible d’enregistrer la fiche ici. Ouvre-la dans le navigateur pour l’enregistrer.'
    };
    openSheet(`<div class="dl-box">
        <div class="dl-ic">${icon('dl')}</div>
        <h2>Fiche du chapitre ${c.numero}</h2>
        <p class="dl-name">${esc(c.titre)}</p>
        <p class="dl-st" id="dl-st" aria-live="polite"></p>
        <button class="btn glassy block" id="dl-save">Enregistrer la fiche</button>
        <a class="btn glassy block" id="dl-open" href="${esc(c.fiche)}" target="_blank" rel="noopener" hidden>Ouvrir dans le navigateur</a>
        <button class="btn blue block" id="dl-back">Revenir à l'application</button>
      </div>`, sh => {
      const st = $('#dl-st', sh), save = $('#dl-save', sh);
      const say = k => { st.textContent = MSG[k]; $('#dl-open', sh).hidden = k !== 'fail'; };
      const run = () => {
        const f = getFile();
        if (!f) return;
        const p = saveFile(f, name);
        say(touchDevice() && navigator.share ? 'share' : 'wait');
        p.then(r => { if (sh.isConnected) { say(r); save.textContent = r === 'cancel' || r === 'fail' ? 'Réessayer' : 'Enregistrer à nouveau'; } });
      };
      save.addEventListener('click', run);
      $('#dl-back', sh).addEventListener('click', closeSheet);
      // Fiche déjà chargée : on lance tout de suite, dans le même geste que le toucher (exigé par le téléphone).
      if (getFile()) run();
      else {
        say('wait'); save.disabled = true;
        bytesP.then(() => { if (sh.isConnected) { save.disabled = false; say('ready'); } }, () => { if (sh.isConnected) say('fail'); });
      }
    }, true);
  }

  /* =========================================================
     CARTES (flashcards)
     ========================================================= */
  let fcSel = null, FS = null;
  let fcMode = 'reviser';
  function viewFlashHome(v) {
    const chs = ruleChaps();
    if (!fcSel) fcSel = chs.map(c => c.id);
    const cur = fcSel.length === 1 ? fcSel[0] : 'all';
    const st = cardStats(fcSel);
    const can = st.due + st.newToday > 0;
    const top = `${pageTitle('Cartes')}
      ${seg('fc-mode', [['reviser', 'Réviser'], ['parcourir', 'Parcourir']], fcMode)}
      <div class="section-label">Chapitre</div>
      <div class="select"><select id="fc-ch">${chs.length > 1 ? `<option value="all"${cur === 'all' ? ' selected' : ''}>Tous les chapitres</option>` : ''}${chs.map(c => `<option value="${c.id}"${cur === c.id ? ' selected' : ''}>${esc(chapLabel(c.id))}</option>`).join('')}</select></div>`;
    if (fcMode === 'parcourir') {
      const groups = fcSel.map(id => ({ id, rules: D.regles[id] || [] }));
      v.innerHTML = `${top}
        <div class="row-btns"><button class="btn glassy sm" id="open-all">Tout ouvrir</button><button class="btn glassy sm" id="close-all">Tout fermer</button></div>
        ${groups.map(g => `${groups.length > 1 ? `<div class="section-label">${esc(chapLabel(g.id))}</div>` : ''}
          <div class="glass list browse">${g.rules.map((r, i) => `<details class="acc">
            <summary><span class="num">${i + 1}</span><span class="grow">${esc(r.intitule)}</span>${icon('down', 'chev')}</summary>
            <div class="dc"><div class="dci">${blocksHTML(r, false)}</div></div></details>`).join('')}</div>`).join('')}
        <p class="note">Touche une règle pour dérouler sa carte. Ce mode ne compte pas dans la répétition espacée.</p>`;
      smoothDetails(v);
      $('#open-all', v).addEventListener('click', () => $$('details.acc', v).forEach((d, i) => setTimeout(() => setOpen(d, true), i * 40)));
      $('#close-all', v).addEventListener('click', () => $$('details.acc', v).forEach(d => setOpen(d, false)));
    } else {
      v.innerHTML = `${top}
        <div class="glass list" style="margin-top:14px">
          <div class="li"><span class="grow t">À revoir aujourd'hui</span><span class="val"><b>${st.due}</b></span></div>
          <div class="li"><span class="grow t">Nouvelles du jour</span><span class="val"><b>${st.newToday}</b> sur ${st.fresh}</span></div>
          <div class="li"><span class="grow t">Règles apprises</span><span class="val"><b>${st.learned}</b> sur ${st.total}</span></div>
        </div>
        <div class="stack" style="margin-top:16px">
          <button class="btn blue block" id="fc-go"${can ? '' : ' disabled'}>${can ? 'Commencer la séance' : 'Rien à revoir pour l’instant'}</button>
          <button class="btn glassy block" id="fc-all">Revoir tout ${fcSel.length === 1 ? 'le chapitre' : 'le programme'}</button>
        </div>
        <p class="note">Une carte que tu connais revient de plus en plus tard. Une carte ratée revient dans la séance.</p>`;
      $('#fc-go', v).addEventListener('click', () => startFlash(false));
      $('#fc-all', v).addEventListener('click', () => startFlash(true));
    }
    $$('#fc-mode button', v).forEach(b => b.addEventListener('click', () => {
      if (fcMode === b.dataset.v) return;
      fcMode = b.dataset.v;
      withVT(() => { viewFlashHome(v); });
    }));
    $('#fc-ch', v).addEventListener('change', e => { fcSel = e.target.value === 'all' ? chs.map(c => c.id) : [e.target.value]; withVT(() => viewFlashHome(v)); });
  }
  function startFlash(all) {
    const rules = allRules(fcSel);
    let queue;
    if (all) queue = shuffle(rules);
    else {
      const due = rules.filter(r => S.srs[r.id] && S.srs[r.id].due <= now()).sort((a, b) => S.srs[a.id].due - S.srs[b.id].due);
      queue = due.concat(rules.filter(r => !S.srs[r.id]).slice(0, newLeftToday()));
    }
    if (!queue.length) { toast('Aucune carte à revoir'); return; }
    FS = { queue: queue.map(r => r.id), total: queue.length, done: 0, chaps: fcSel.slice() };
    go('#flashcards-session');
  }
  function sessHead(label, pct, back, extra) {
    return `<div class="sess-head"><a class="circle" href="${back}" aria-label="Quitter">${icon('x')}</a><div class="meta"><div class="lbl"><span>${esc(label)}</span>${extra || ''}</div><div class="track"><i style="width:${Math.max(3, pct)}%"></i></div></div></div>`;
  }
  function viewFlashSession(v) {
    if (!FS) { location.hash = '#flashcards'; return; }
    if (!FS.queue.length) return flashEnd(v);
    const id = FS.queue[0];
    const r = D.rules[id];
    animateIn(v);
    v.innerHTML = `${sessHead(`Carte ${FS.done + 1} sur ${FS.total}`, FS.done / FS.total * 100, '#flashcards')}
      <div class="card-q"><div class="k">Chapitre ${chapNum(r.chapitre)}, ${esc(chap(r.chapitre).titre)}</div><h2>${esc(r.intitule)}</h2></div>
      <div id="fc-body"></div>
      <div class="dock" id="fc-dock"><button class="btn blue block" id="flip">Afficher la réponse</button></div>`;
    $('#flip', v).addEventListener('click', () => {
      $('#fc-body', v).innerHTML = blocksHTML(r, true);
      smoothDetails($('#fc-body', v)); animateIn($('#fc-body', v));
      $('#fc-dock', v).innerHTML = `<div class="glass rate">${[['r1', 'À revoir', 1], ['r2', 'Difficile', 2], ['r3', 'Bien', 3], ['r4', 'Facile', 4]].map(([c, l, g]) => `<button class="${c}" data-g="${g}">${l}<small>${nextLabel(id, g)}</small></button>`).join('')}</div>`;
      $$('.rate button', v).forEach(b => b.addEventListener('click', () => {
        const g = +b.dataset.g;
        const wasNew = !S.srs[id];
        rate(id, g);
        if (wasNew) { newLeftToday(); S.daily.newCount += 1; }
        FS.queue.shift();
        if (g === 1) { markWrong(id); FS.queue.splice(Math.min(3, FS.queue.length), 0, id); FS.total += 1; }
        else markRight(id);
        FS.done += 1;
        save(); updateNav();
        viewFlashSession(v); window.scrollTo(0, 0);
      }));
    });
  }
  function flashEnd(v) {
    const one = FS.chaps.length === 1 && D.qcm[FS.chaps[0]] ? FS.chaps[0] : null;
    const n = FS.done;
    FS = null;
    document.body.classList.remove('session');
    v.innerHTML = `${pageTitle('Cartes')}<div class="glass empty"><h2>Séance terminée</h2><p>${plural(n, 'carte')} revue${n > 1 ? 's' : ''}.${one ? ' Vérifie que c’est acquis avec un mini-QCM.' : ''}</p>
      <div class="stack" style="margin-top:18px">${one ? `<button class="btn blue block" id="end-mini">Lancer le mini-QCM du chapitre ${chapNum(one)}</button>` : ''}<a class="btn glassy block" href="#flashcards">Retour aux cartes</a></div></div>`;
    const b = $('#end-mini', v); if (b) b.addEventListener('click', () => startMini(one));
  }

  /* =========================================================
     EXPRESS
     ========================================================= */
  const XS = { ch: 'all', q: '', hide: { f: false, e: true, p: false }, shown: {} };
  let XR = null;
  function viewExpress(v) {
    const chs = ruleChaps();
    v.innerHTML = `${pageTitle('Express', '<button class="btn blue sm" id="x-run">Défilement</button>')}
      <label class="glass search">${icon('search')}<input id="x-q" placeholder="used to, never, DO…" value="${esc(XS.q)}" autocomplete="off"></label>
      ${chs.length > 1 ? `<div class="select sm" style="margin-top:12px"><select id="x-ch"><option value="all">Tous les chapitres</option>${chs.map(c => `<option value="${c.id}"${XS.ch === c.id ? ' selected' : ''}>${esc(chapLabel(c.id))}</option>`).join('')}</select></div>` : ''}
      <div class="hide-row"><span>Cacher</span>${[['f', 'la forme'], ['e', "l'exemple"], ['p', 'le piège']].map(([k, l]) => `<button class="chip${XS.hide[k] ? ' on' : ''}" data-h="${k}">${l}</button>`).join('')}</div>
      <div class="glass list xlist" id="x-list"></div>`;
    const NAMES = { f: 'la forme', e: "l'exemple", p: 'le piège' };
    const draw = () => {
      const q = norm(XS.q);
      const rules = allRules(XS.ch === 'all' ? null : [XS.ch]).filter(r => !q || norm([r.intitule, r.regle, r.express.forme, r.express.exemple, r.express.piege, r.declencheurs.join(' ')].join(' ')).includes(q));
      const cell = (r, k, txt) => XS.hide[k] && !XS.shown[r.id + k]
        ? `<button class="reveal" data-show="${r.id + k}">Afficher ${NAMES[k]}</button>`
        : `<div class="x${k}">${esc(txt)}</div>`;
      $('#x-list', v).innerHTML = rules.map(r => `<div class="xi"><h3 data-rule="${r.id}">${esc(r.intitule)}</h3><div>${cell(r, 'f', r.express.forme)}</div><div>${cell(r, 'e', r.express.exemple)}</div><div>${cell(r, 'p', r.express.piege)}</div></div>`).join('')
        || `<div class="xi" style="color:var(--ink-2)">Aucune règle ne correspond.</div>`;
      $$('[data-rule]', v).forEach(h => h.addEventListener('click', () => openRule(h.dataset.rule)));
      $$('[data-show]', v).forEach(b => b.addEventListener('click', () => { XS.shown[b.dataset.show] = true; draw(); }));
    };
    $$('[data-h]', v).forEach(b => b.addEventListener('click', () => { XS.hide[b.dataset.h] = !XS.hide[b.dataset.h]; XS.shown = {}; b.classList.toggle('on'); draw(); }));
    $('#x-q', v).addEventListener('input', e => { XS.q = e.target.value; draw(); });
    const sel = $('#x-ch', v); if (sel) sel.addEventListener('change', e => { XS.ch = e.target.value; draw(); });
    $('#x-run', v).addEventListener('click', () => {
      const rules = allRules(XS.ch === 'all' ? null : [XS.ch]);
      XR = { list: shuffle(rules).map(r => r.id), i: 0, know: 0, ch: XS.ch };
      go('#express-defilement');
    });
    draw();
  }
  function viewExpressRun(v) {
    if (!XR) { location.hash = '#express'; return; }
    if (XR.i >= XR.list.length) {
      const one = XR.ch !== 'all' && D.qcm[XR.ch] ? XR.ch : (ruleChaps().length === 1 && D.qcm[ruleChaps()[0].id] ? ruleChaps()[0].id : null);
      const k = XR.know, n = XR.list.length;
      XR = null;
      document.body.classList.remove('session');
      v.innerHTML = `${pageTitle('Express')}<div class="glass empty"><h2>Révision terminée</h2><p>Tu connaissais ${k} règle${k > 1 ? 's' : ''} sur ${n}. Les autres sont dans Erreurs.</p>
        <div class="stack" style="margin-top:18px">${one ? `<button class="btn blue block" id="end-mini">Mini-QCM du chapitre ${chapNum(one)}</button>` : ''}<a class="btn glassy block" href="#express">Retour à la liste</a></div></div>`;
      const b = $('#end-mini', v); if (b) b.addEventListener('click', () => startMini(one));
      return;
    }
    const r = D.rules[XR.list[XR.i]];
    v.innerHTML = `${sessHead(`Règle ${XR.i + 1} sur ${XR.list.length}`, XR.i / XR.list.length * 100, '#express')}
      <div class="card-q"><div class="k">Chapitre ${chapNum(r.chapitre)}, ${esc(chap(r.chapitre).titre)}</div><h2>${esc(r.intitule)}</h2></div>
      <div id="x-ans" class="glass xrun" hidden>
        <div class="xl">Forme</div><div class="xf">${esc(r.express.forme)}</div>
        <div class="xl">Exemple</div><div class="xe">${esc(r.express.exemple)}</div>
        <div class="xl">Piège</div><div class="xp">${esc(r.express.piege)}</div>
      </div>
      <div class="dock" id="x-dock"><button class="btn blue block" id="x-show">Afficher</button></div>`;
    $('#x-show', v).addEventListener('click', () => {
      $('#x-ans', v).hidden = false;
      $('#x-dock', v).innerHTML = `<div class="glass rate" style="grid-template-columns:1fr 1fr"><button class="r1" id="x-no">Je ne savais pas</button><button class="r3" id="x-yes">Je savais</button></div>`;
      $('#x-no', v).addEventListener('click', () => { markWrong(r.id); save(); updateNav(); XR.i++; viewExpressRun(v); });
      $('#x-yes', v).addEventListener('click', () => { markRight(r.id); save(); updateNav(); XR.know++; XR.i++; viewExpressRun(v); });
    });
  }

  /* =========================================================
     QCM
     ========================================================= */
  let qSel = null, QS = null, timerId = null;
  const EX = { timer: false, min: 50 };
  function viewQcmHome(v) {
    const chs = qcmChaps();
    if (!qSel) qSel = chs.map(c => c.id);
    v.innerHTML = `${pageTitle('QCM')}
      <div class="stack modes">
        <div class="glass mode"><h2>Mini-QCM de chapitre</h2><div class="d">12 questions sur un seul chapitre</div>
          <div class="row"><div class="select sm"><select id="m-ch">${chs.map(c => `<option value="${c.id}">${esc(chapLabel(c.id))}</option>`).join('')}</select></div><button class="btn blue sm" id="m-go">Lancer</button></div></div>
        <div class="glass mode"><h2>Mélange</h2><div class="d">20 questions tirées de plusieurs chapitres</div>
          <div class="row"><button class="pick" id="x-pick"><span>${plural(qSel.length, 'chapitre choisi', 'chapitres choisis')}</span>${icon('right', 'chev')}</button><button class="btn blue sm" id="x-go">Lancer</button></div></div>
        <div class="glass mode"><h2>Examen façon DST</h2><div class="d">50 questions sur tous les chapitres, note sur 20</div>
          <div style="margin-top:8px">
            <div class="set-line"><span>Chronomètre</span><label class="toggle"><input type="checkbox" id="e-timer"${EX.timer ? ' checked' : ''} aria-label="Chronomètre"><i></i></label></div>
            <div class="set-line" id="e-dur"${EX.timer ? '' : ' style="opacity:.45"'}><span>Durée</span>${numPicker('e-min', range(5, 180, 5), EX.min, ' min')}</div>
          </div>
          <button class="btn solid block" id="e-go">Commencer l'examen</button></div>
      </div>`;
    $('#m-go', v).addEventListener('click', () => startMini($('#m-ch', v).value));
    $('#x-pick', v).addEventListener('click', () => pickChapters(v));
    $('#x-go', v).addEventListener('click', () => {
      if (!qSel.length) { toast('Choisis au moins un chapitre'); return; }
      startQuiz({ mode: 'Mélange', label: 'Mélange', pool: allQuestions(qSel), n: 20 });
    });
    $('#e-timer', v).addEventListener('change', e => { EX.timer = e.target.checked; $('#e-dur', v).style.opacity = EX.timer ? '' : '.45'; });
    $('#e-min', v).addEventListener('change', e => { EX.min = +e.target.value; $('#e-min-v', v).textContent = EX.min + ' min'; });
    $('#e-go', v).addEventListener('click', () => startQuiz({ mode: 'Examen', label: 'Examen façon DST', pool: allQuestions(), n: 50, minutes: EX.timer ? EX.min : 0 }));
  }
  function pickChapters(v) {
    const chs = qcmChaps();
    const draw = sh => {
      $('#picks', sh).innerHTML = chs.map(c => `<button class="ch-pick${qSel.includes(c.id) ? ' on' : ''}" data-c="${c.id}"><span class="box">${qSel.includes(c.id) ? icon('check') : ''}</span>${esc(chapLabel(c.id))}</button>`).join('');
      $$('[data-c]', sh).forEach(b => b.addEventListener('click', () => {
        const i = qSel.indexOf(b.dataset.c);
        if (i >= 0) qSel.splice(i, 1); else qSel.push(b.dataset.c);
        draw(sh);
      }));
    };
    openSheet(`${sheetHead('Chapitres du mélange')}<div class="glass sgroup" id="picks"></div><button class="btn blue block js-ok" style="margin-top:16px">Valider</button>`, sh => {
      draw(sh);
      $('.js-ok', sh).addEventListener('click', () => { closeSheet(); viewQcmHome(v); });
    });
  }
  function startMini(id) {
    if (!D.qcm[id]) { location.hash = '#qcm'; return; }
    startQuiz({ mode: 'Mini-QCM', label: `Mini-QCM, chapitre ${chapNum(id)}`, pool: D.qcm[id], n: Math.min(12, D.qcm[id].length), chapter: id });
  }
  function startQuiz(o) {
    const qs = o.keepOrder ? o.pool.slice(0, o.n) : pickQuestions(o.pool, Math.min(o.n, o.pool.length));
    QS = {
      mode: o.mode, label: o.label || o.mode, chapter: o.chapter,
      list: qs.map(q => ({ q, order: q.type === 'erreur' ? [0, 1, 2, 3] : shuffle([0, 1, 2, 3]) })),
      i: 0, answers: [], end: o.minutes ? now() + o.minutes * 60000 : 0
    };
    go('#qcm-session');
  }
  function stopTimer() { if (timerId) { clearInterval(timerId); timerId = null; } }
  const quote = s => /^["“«]/.test(s) ? s : `« ${s} »`;
  function viewQuiz(v) {
    if (!QS) { location.hash = '#qcm'; return; }
    if (QS.i >= QS.list.length) return quizEnd(v);
    const { q, order } = QS.list[QS.i];
    const isDesk = window.matchMedia('(min-width: 900px)').matches;
    const label = isDesk ? `${QS.label} : question ${QS.i + 1} sur ${QS.list.length}` : `Question ${QS.i + 1} sur ${QS.list.length}`;
    const cons = q.type === 'erreur' ? 'Une seule partie de cette phrase contient une faute. Laquelle ?' : q.type === 'trou' ? 'Écris le mot ou la forme qui manque.' : '';
    const answer = q.type === 'trou'
      ? `<div class="fill"><input id="fill" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Ta réponse" aria-label="Ta réponse"><button class="btn blue" id="fill-ok">Valider</button></div>`
      : `<div class="opts${q.type === 'erreur' ? ' erreur' : ''}">${order.map(k => `<button class="opt" data-k="${k}"><span>${esc(q.options[k])}</span></button>`).join('')}</div>`;
    animateIn(v);
    v.innerHTML = `${sessHead(label, QS.i / QS.list.length * 100, '#qcm', QS.end ? '<span class="timer" id="timer"></span>' : '')}
      <div class="qwrap no-fb" id="qwrap">
        <div><div class="glass qcard"><div class="k">${esc(QS.label)}</div><div class="q">${esc(quote(q.enonce))}</div>${cons ? `<div class="cons">${cons}</div>` : ''}</div>${answer}<div id="next-slot"></div></div>
        <div id="fb-slot"></div>
      </div>`;
    if (QS.end) {
      stopTimer();
      const tick = () => {
        const t = $('#timer');
        if (!QS || !t) { stopTimer(); return; }
        const left = QS.end - now();
        if (left <= 0) { stopTimer(); QS.i = QS.list.length; viewQuiz($('#view')); return; }
        const m = Math.floor(left / 60000), s = Math.floor(left / 1000) % 60;
        t.textContent = m + ':' + String(s).padStart(2, '0');
        t.classList.toggle('low', left < 60000);
      };
      tick(); timerId = setInterval(tick, 1000);
    }
    const finish = ok => {
      QS.answers[QS.i] = ok;
      const wasErr = isDue(S.err[q.regle]) ? JSON.parse(JSON.stringify(S.err[q.regle])) : null;
      recordAnswer(q, ok);
      const r = D.rules[q.regle];
      const good = q.type === 'trou' ? q.reponses[0] : q.options[q.reponse];
      const hl = esc(q.phrase || '').replace(/\*\*(.+?)\*\*/g, '<mark>$1</mark>');
      const others = q.type === 'qcm' && q.pourquoi ? order.filter(k => k !== q.reponse).map(k => `<p><b>${esc(q.options[k])}</b> : ${esc(q.pourquoi[q.options[k]] || '')}</p>`).join('') : '';
      $('#qwrap', v).classList.remove('no-fb');
      $('#fb-slot', v).classList.add('pop');
      $('#fb-slot', v).innerHTML = `<div class="glass fb">
        <div class="v ${ok ? 'ok' : 'ko'}">${ok ? 'Juste' : 'Faux'}</div>
        ${ok && q.regle ? `<button class="btn soft hesit" id="hesit">J'ai hésité</button>` : ''}
        <div class="ans">${q.type === 'erreur' ? 'La partie fautive est' : 'La bonne réponse est'} <mark>${esc(good)}</mark>.</div>
        ${hl ? `<div class="ph">${q.type === 'erreur' ? '<span class="lb">Phrase corrigée</span>' : ''}« ${hl} »</div>` : ''}
        ${q.reperer ? `<div class="tint b"><div class="lab">À repérer</div><p>${esc(q.reperer)}</p></div>` : ''}
        ${q.regle_courte ? `<div class="tint g"><div class="lab">Règle</div><p>${esc(q.regle_courte)}</p></div>` : `<div class="tint g"><div class="lab">Explication</div><p>${esc(q.explication)}</p></div>`}
        ${q.traduction ? `<div class="tint n"><div class="lab">Traduction</div><p>${esc(q.traduction)}</p></div>` : ''}
        ${others ? `<div class="tint o"><div class="lab">Pourquoi pas les autres</div>${others}</div>` : ''}
        ${r ? `<button class="rule-link" id="see-rule">Revoir la règle : ${esc(r.intitule)}</button>` : ''}
      </div>`;
      const nextBtn = `<button class="btn blue block" id="next">${QS.i + 1 < QS.list.length ? 'Question suivante' : 'Voir le résultat'}</button>`;
      if (window.matchMedia('(min-width: 900px)').matches) $('#next-slot', v).innerHTML = `<div class="next-dock">${nextBtn}</div>`;
      else { const d = document.createElement('div'); d.className = 'next-dock'; d.innerHTML = nextBtn; v.appendChild(d); }
      const sr = $('#see-rule', v); if (sr) sr.addEventListener('click', () => openRule(q.regle));
      const hb = $('#hesit', v);
      if (hb) hb.addEventListener('click', () => {
        const k = markHesitant(q.regle, q.id, wasErr);
        save(); updateNav();
        hb.disabled = true; hb.textContent = 'Noté : la règle revient ' + inDays(k) + ' dans Erreurs';
      });
      $('#next', v).addEventListener('click', () => { QS.i++; viewQuiz(v); window.scrollTo(0, 0); });
    };
    if (q.type === 'trou') {
      const inp = $('#fill', v);
      const goFill = () => {
        if (!inp.value.trim() || inp.disabled) return;
        const ok = q.reponses.some(x => norm(x) === norm(inp.value));
        inp.disabled = true; $('#fill-ok', v).disabled = true;
        inp.classList.add(ok ? 'good' : 'bad');
        finish(ok);
      };
      $('#fill-ok', v).addEventListener('click', goFill);
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') goFill(); });
    } else {
      $$('.opt', v).forEach(b => b.addEventListener('click', () => {
        const k = +b.dataset.k, ok = k === q.reponse;
        $('.opts', v).classList.add('done');
        $$('.opt', v).forEach(x => {
          x.disabled = true;
          if (+x.dataset.k === q.reponse) { x.classList.add('good'); x.insertAdjacentHTML('beforeend', icon('check')); }
        });
        if (!ok) { b.classList.add('bad'); b.insertAdjacentHTML('beforeend', icon('x')); }
        finish(ok);
      }));
    }
  }
  function quizEnd(v) {
    stopTimer();
    document.body.classList.remove('session');
    const n = QS.list.length;
    const ok = QS.answers.filter(Boolean).length;
    const note = n ? ok / n * 20 : 0;
    const wrong = QS.list.filter((x, i) => QS.answers[i] === false).map(x => x.q);
    const skipped = QS.list.filter((x, i) => QS.answers[i] === undefined).length;
    const ch = QS.chapter, label = QS.label;
    QS = null;
    v.innerHTML = `${pageTitle('QCM')}
      <div class="glass result"><div style="color:var(--ink-2)">${esc(label)}</div>
        <div class="score">${fmtNote(note)} <small>sur 20</small></div>
        <p>${ok} bonne${ok > 1 ? 's' : ''} réponse${ok > 1 ? 's' : ''} sur ${n}${skipped ? `, ${skipped} sans réponse (temps écoulé)` : ''}</p>
        <div class="acts">${wrong.length ? `<button class="btn blue" id="redo">Refaire les ${plural(wrong.length, 'ratée')}</button>` : ''}${ch ? `<button class="btn glassy" id="again">Nouveau mini-QCM</button>` : ''}<a class="btn glassy" href="#qcm">Retour</a></div></div>
      ${wrong.length ? `<div class="section-label">À revoir</div><div class="glass list">${wrong.map(q => `<div class="recap-item"><div>${esc(q.enonce)}</div><div class="a"><b style="color:var(--ink)">${esc(q.type === 'trou' ? q.reponses[0] : q.options[q.reponse])}</b> : ${esc(q.regle_courte || q.explication)} <button class="rule-link" style="margin:0" data-rule="${q.regle}">Revoir la règle</button></div></div>`).join('')}</div>` : ''}`;
    $$('[data-rule]', v).forEach(b => b.addEventListener('click', () => openRule(b.dataset.rule)));
    const redo = $('#redo', v); if (redo) redo.addEventListener('click', () => startQuiz({ mode: 'Ratées', label: 'Questions ratées', pool: wrong, n: wrong.length }));
    const again = $('#again', v); if (again) again.addEventListener('click', () => startMini(ch));
  }

  /* =========================================================
     ERREURS
     ========================================================= */
  /* Une question par règle, prise de préférence parmi celles qui n'ont pas été ratées :
     on vérifie la règle, pas le souvenir de la bonne réponse. */
  function redoRules(list) {
    const pool = [];
    list.forEach(id => {
      const missed = new Set((S.err[id] && S.err[id].missed) || []);
      const qs = allQuestions().filter(q => q.regle === id && q.type !== 'trou');
      const fresh = qs.filter(q => !missed.has(q.id));
      const pick = pickQuestions(fresh.length ? fresh : qs, 1)[0];
      if (pick) pool.push(pick);
    });
    if (!pool.length) { openRule(list[0]); return; }
    startQuiz({ mode: 'Reprise', label: 'Reprise des erreurs', pool: shuffle(pool), n: pool.length, keepOrder: true });
  }
  function viewErreurs(v) {
    const ids = dueIds();
    const waiting = errIds().filter(id => !isDue(S.err[id]));
    const nextK = waiting.length ? Math.round((Math.min(...waiting.map(id => S.err[id].due)) - dayStart(0)) / DAY) : 0;
    const waitLine = waiting.length ? `<p class="note">${plural(waiting.length, 'erreur')} en attente, la prochaine revient ${inDays(nextK)}.</p>` : '';
    const rule = '<p class="note">Une erreur revient ici 1 à 3 jours après avoir été faite, avec une autre question sur la même règle quand il y en a une. Une bonne réponse suffit pour qu’elle sorte de la liste.</p>';
    const byCh = {};
    ids.forEach(id => { const c = D.rules[id].chapitre; (byCh[c] = byCh[c] || []).push(id); });
    const stats = qcmChaps().map(c => {
      let seen = 0, okc = 0;
      D.qcm[c.id].forEach(q => { const h = S.q[q.id]; if (h) { seen += h.seen; okc += h.ok; } });
      return { c, seen, okc };
    });
    const left = ids.length ? `
      <button class="btn blue block" id="e-all">${ids.length > 1 ? `Reprendre mes ${ids.length} erreurs` : 'Reprendre mon erreur'}</button>
      ${Object.keys(byCh).map(c => `<div class="section-label">Chapitre ${chapNum(c)}, ${esc(chap(c).titre)}</div>
        <div class="glass list">${byCh[c].sort((a, b) => S.err[b].count - S.err[a].count).map(id => `<div class="erow"><div class="grow"><h3 data-rule="${id}">${esc(D.rules[id].intitule)}</h3>
          <div class="s">${errLabel(S.err[id])}</div></div><button class="btn soft" data-redo="${id}">Reprendre</button></div>`).join('')}</div>`).join('')}
      ${waitLine}${rule}`
      : `<div class="glass empty"><h2>${waiting.length ? 'Rien à reprendre aujourd’hui' : 'Aucune erreur en cours'}</h2><p>${waiting.length ? `${plural(waiting.length, 'erreur')} en attente, la prochaine revient ${inDays(nextK)}.` : 'Ce que tu rates en QCM, en cartes ou en express arrive ici, 1 à 3 jours plus tard.'}</p></div>${rule}`;
    v.innerHTML = `${pageTitle('Erreurs')}<div class="two"><div>${left}</div><div>
      <div class="section-label">Réussite par chapitre</div>
      ${stats.map(s => `<div class="glass rate-card"><div class="top"><span>${esc(chapLabel(s.c.id))}</span><span>${s.seen ? Math.round(s.okc / s.seen * 100) + ' %' : ''}</span></div>
        <div class="bar"><i style="width:${s.seen ? Math.round(s.okc / s.seen * 100) : 0}%"></i></div>
        <div class="s">${s.seen ? `${s.okc} bonne${s.okc > 1 ? 's' : ''} réponse${s.okc > 1 ? 's' : ''} sur ${s.seen}` : 'Pas encore de réponse'}</div></div>`).join('')}
    </div></div>`;
    $$('[data-rule]', v).forEach(b => b.addEventListener('click', () => openRule(b.dataset.rule)));
    const all = $('#e-all', v); if (all) all.addEventListener('click', () => redoRules(ids));
    $$('[data-redo]', v).forEach(b => b.addEventListener('click', () => redoRules([b.dataset.redo])));
  }

  /* =========================================================
     RÉGLAGES
     ========================================================= */
  let openBlock = null;
  function viewReglages(v) {
    const st = S.settings;
    const sample = allRules()[0];
    const state = b => b.hidden ? 'Masqué' : b.collapsed ? 'Replié' : 'Ouvert';
    v.innerHTML = `${pageTitle('Réglages')}<div class="set-cols"><div>
      ${accountHTML()}
      <div class="section-label"${CLOUD_ON ? '' : ' style="margin-top:4px"'}>Style des blocs</div>
      ${seg('s-style', [['glass', 'Verre'], ['flat', 'Aplats de couleur']], st.style)}
      <div class="section-label">Thème prêt</div>
      ${seg('s-preset', PRESET_NAMES.map(p => [p, p]), st.preset, 'presets')}
      <p class="note" style="margin-top:8px">« Perso » garde tes propres couleurs : toute couleur que tu changes dans un bloc y est enregistrée.</p>
      <div class="section-label">Blocs de la carte</div>
      <div class="glass sgroup" id="blocks">${st.blocks.map((b, i) => `<div class="bitem${openBlock === b.key ? ' open' : ''}" data-i="${i}">
        <button class="bhead"><span class="bchip" style="background:${st.style === 'flat' ? esc(b.fill) : 'var(--glass-2)'};color:${b.title ? esc(b.title) : st.style === 'flat' ? '#14161F' : 'var(--ink)'}">${esc(b.label)}</span><span class="bstate">${state(b)}</span>${icon('right', 'chev')}</button>
        ${openBlock === b.key ? `<div class="bbody">
          <div class="small">Couleur du fond (style Aplats)</div>
          <div class="swatches">${PALETTE.map(c => `<button class="sw${b.fill.toUpperCase() === c ? ' on' : ''}" data-fill="${c}" style="background:${c}" aria-label="Couleur ${c}"></button>`).join('')}<label class="sw add${PALETTE.includes(b.fill.toUpperCase()) ? '' : ' on'}" aria-label="Autre couleur">+<input type="color" value="${esc(b.fill)}"></label></div>
          <div class="small" style="margin-top:6px">Couleur du titre</div>
          <div class="swatches"><button class="sw auto${b.title ? '' : ' on'}" data-title="" aria-label="Couleur par défaut">Aa</button>${TITLE_COLORS.map(c => `<button class="sw tcol${(b.title || '').toUpperCase() === c ? ' on' : ''}" data-title="${c}" style="color:${c}" aria-label="Titre ${c}">Aa</button>`).join('')}<label class="sw add${b.title && !TITLE_COLORS.includes(b.title.toUpperCase()) ? ' on' : ''}" aria-label="Autre couleur de titre">+<input type="color" data-tcustom value="${esc(b.title || '#2F5BEA')}"></label></div>
          <div class="srow"><span class="lbl">Replié à l'ouverture</span><label class="toggle"><input type="checkbox" data-f="collapsed"${b.collapsed ? ' checked' : ''}><i></i></label></div>
          <div class="srow"><span class="lbl">Afficher le bloc</span><label class="toggle"><input type="checkbox" data-f="shown"${b.hidden ? '' : ' checked'}><i></i></label></div>
          <div class="mv"><button data-mv="-1"${i === 0 ? ' disabled' : ''}>Monter</button><button data-mv="1"${i === st.blocks.length - 1 ? ' disabled' : ''}>Descendre</button></div>
        </div>` : ''}</div>`).join('')}</div>
      <div class="section-label">Application</div>
      <div class="glass sgroup">
        <div class="srow"><span class="lbl">Thème</span>${seg('s-theme', [['light', 'Clair'], ['dark', 'Sombre'], ['auto', 'Auto']], st.theme, 'sm')}</div>
        <div class="srow" style="flex-wrap:wrap"><span class="lbl">Taille du texte</span><b id="fsv" style="font-weight:500">${st.fontSize} px</b><input type="range" id="s-fs" min="13" max="22" value="${st.fontSize}" aria-label="Taille du texte">
          <div class="fs-sample">Un auxiliaire fait sa négation avec NOT seul, sans DO.</div></div>
        <div class="srow"><span class="lbl">Nouvelles cartes par jour</span>${numPicker('s-np', range(1, 50, 1).concat(range(55, 200, 5)), st.newPerDay)}</div>
      </div>
      <div class="section-label">Ma progression</div>
      <div class="glass sgroup links">
        <button id="s-reset-look">Réinitialiser l'apparence</button>
        <button class="rd" id="s-reset-all">Effacer la progression</button>
      </div>
      <p class="note">${AUTH ? 'Ta progression est enregistrée sur cet appareil et dans ton compte.' : 'Ta progression est enregistrée sur cet appareil.' + (CLOUD_ON ? ' Crée un compte pour la retrouver sur tes autres appareils.' : '')}</p>
      <div class="section-label">À propos</div>
      <div class="glass sgroup">
        <div class="srow"><span class="lbl">Version</span><b style="font-weight:600">${APP_VERSION}</b></div>
        <div class="srow"><span class="lbl">Publiée le</span><span style="color:var(--ink-2)">${APP_DATE}</span></div>
        <div class="srow"><span class="lbl">Mises à jour</span><button class="btn soft" id="s-upd">Vérifier</button></div>
        <div class="srow"><span class="lbl">Tutoriel</span><button class="btn soft" id="s-tuto">Revoir</button></div>
      </div>
    </div>
    <div class="prev"><div class="section-label" style="margin-top:4px">Aperçu</div>${sample ? `<div class="card-q"><h2 style="font-size:24px">${esc(sample.intitule)}</h2></div>${blocksHTML(sample, false)}` : ''}</div></div>`;
    const rerender = () => withVT(() => { const y = window.scrollY; viewReglages(v); window.scrollTo(0, y); });
    smoothDetails($('.prev', v));
    $('#s-upd', v).addEventListener('click', () => checkUpdate(true));
    $('#s-tuto', v).addEventListener('click', () => startTuto());
    $$('#s-style button', v).forEach(b => b.addEventListener('click', () => { st.style = b.dataset.v; save(); rerender(); }));
    $$('#s-preset button', v).forEach(b => b.addEventListener('click', () => {
      st.preset = b.dataset.v; st.style = 'flat';
      if (st.preset === 'Perso') st.blocks.forEach(x => { const c = st.custom[x.key] || {}; x.fill = c.fill || PRESETS['Défaut'][x.key]; x.title = c.title || null; });
      else st.blocks.forEach(x => { x.fill = PRESETS[st.preset][x.key]; x.title = (PRESET_TITLES[st.preset] || {})[x.key] || null; });
      save(); rerender();
    }));
    $$('#blocks .bitem', v).forEach(row => {
      const b = st.blocks[+row.dataset.i];
      $('.bhead', row).addEventListener('click', () => { openBlock = openBlock === b.key ? null : b.key; rerender(); });
      const toPerso = () => { st.preset = 'Perso'; st.custom = snapshot(st.blocks); save(); rerender(); };
      $$('[data-fill]', row).forEach(sw => sw.addEventListener('click', () => { b.fill = sw.dataset.fill; st.style = 'flat'; toPerso(); }));
      const ci = $('input[type=color]:not([data-tcustom])', row); if (ci) ci.addEventListener('change', () => { b.fill = ci.value.toUpperCase(); st.style = 'flat'; toPerso(); });
      $$('[data-title]', row).forEach(sw => sw.addEventListener('click', () => { b.title = sw.dataset.title || null; toPerso(); }));
      const tci = $('input[data-tcustom]', row); if (tci) tci.addEventListener('change', () => { b.title = tci.value.toUpperCase(); toPerso(); });
      $$('input[data-f]', row).forEach(t => t.addEventListener('change', () => {
        if (t.dataset.f === 'collapsed') b.collapsed = t.checked; else b.hidden = !t.checked;
        save(); rerender();
      }));
      $$('[data-mv]', row).forEach(m => m.addEventListener('click', () => {
        const i = +row.dataset.i, j = i + (+m.dataset.mv);
        [st.blocks[i], st.blocks[j]] = [st.blocks[j], st.blocks[i]];
        save(); rerender();
      }));
    });
    $$('#s-theme button', v).forEach(b => b.addEventListener('click', () => {
      st.theme = b.dataset.v; save();
      withVT(() => { applyTheme(); const y = window.scrollY; viewReglages(v); window.scrollTo(0, y); });
    }));
    $('#s-fs', v).addEventListener('input', e => {
      st.fontSize = +e.target.value; save();
      $('#fsv', v).textContent = st.fontSize + ' px';
      applyFont();
    });
    $('#s-np', v).addEventListener('change', e => { st.newPerDay = +e.target.value; save(); $('#s-np-v', v).textContent = st.newPerDay; });
    bindAccount(v, rerender);
    $('#s-reset-look', v).addEventListener('click', () => { S.settings = defaultSettings(); S.settings.custom = snapshot(S.settings.blocks); save(); applyTheme(); openBlock = null; rerender(); toast('Apparence réinitialisée'); });
    $('#s-reset-all', v).addEventListener('click', () => {
      const b = $('#s-reset-all', v);
      if (!b.dataset.confirm) { b.dataset.confirm = '1'; b.textContent = 'Toucher encore pour tout effacer'; return; }
      S.srs = {}; S.q = {}; S.err = {}; S.daily = {}; S.cleared = {}; S.resetAt = now(); save(); updateNav(); rerender(); toast(AUTH ? 'Progression effacée, aussi dans ton compte' : 'Progression effacée');
    });
  }

  /* ---------- Compte et synchronisation (Supabase) ----------
     Sans compte, la progression reste sur l'appareil. Avec un compte (e-mail et mot de passe),
     elle est aussi enregistrée en ligne : à chaque synchro, on fusionne la version en ligne avec
     celle de l'appareil (pour chaque carte et chaque question, la plus avancée est gardée),
     puis on renvoie le résultat. Réglages de connexion : js/config.js. */
  const CLOUD = window.GMZ_CLOUD || {};
  const CLOUD_ON = !!(CLOUD.url && CLOUD.anonKey);
  const AUTH_KEY = 'gmz-grammaire-compte';
  let AUTH = null;
  try { AUTH = JSON.parse(localStorage.getItem(AUTH_KEY)); } catch (e) { AUTH = null; }
  if (!CLOUD_ON || !AUTH || !AUTH.user) AUTH = null;
  const SYNC = { state: 'idle', at: 0, error: '' };
  let syncing = null, syncAgain = false, pushTimer = null;
  const saveAuth = () => { try { if (AUTH) localStorage.setItem(AUTH_KEY, JSON.stringify(AUTH)); else localStorage.removeItem(AUTH_KEY); } catch (e) { /* rien */ } };
  const cloudBase = () => String(CLOUD.url).replace(/\/+$/, '');
  const tutoActive = () => { try { return !!localStorage.getItem(TUTO_BACKUP); } catch (e) { return false; } };

  const AUTH_MSG = {
    invalid_credentials: 'E-mail ou mot de passe incorrect.',
    user_already_exists: 'Un compte existe déjà avec cet e-mail : connecte-toi.',
    email_exists: 'Un compte existe déjà avec cet e-mail : connecte-toi.',
    email_not_confirmed: "Ton e-mail n'est pas encore confirmé : ouvre le lien reçu par mail, puis connecte-toi.",
    weak_password: 'Mot de passe trop faible : 6 caractères minimum.',
    email_address_invalid: 'Adresse e-mail invalide.',
    validation_failed: 'Adresse e-mail ou mot de passe invalide.',
    over_request_rate_limit: 'Trop de tentatives : réessaie dans quelques minutes.',
    over_email_send_rate_limit: "Trop d'inscriptions en même temps : réessaie dans une heure.",
    signup_disabled: 'Les inscriptions sont fermées pour le moment.',
    refresh_token_not_found: 'Session expirée : reconnecte-toi.',
    refresh_token_already_used: 'Session expirée : reconnecte-toi.',
    session_not_found: 'Session expirée : reconnecte-toi.'
  };
  async function authCall(path, body, tok) {
    let r;
    try {
      r = await fetch(cloudBase() + '/auth/v1/' + path, {
        method: 'POST',
        headers: Object.assign({ apikey: CLOUD.anonKey, 'Content-Type': 'application/json' }, tok ? { Authorization: 'Bearer ' + tok } : {}),
        body: JSON.stringify(body || {})
      });
    } catch (e) { const er = new Error('Pas de connexion internet.'); er.offline = true; throw er; }
    let j = {};
    try { j = await r.json(); } catch (e) { j = {}; }
    if (!r.ok) {
      const code = j.error_code || j.code || j.error || '';
      const er = new Error(AUTH_MSG[code] || (/password/i.test(j.msg || '') ? AUTH_MSG.weak_password : 'Connexion impossible : ' + (j.msg || j.error_description || r.status)));
      er.status = r.status; throw er;
    }
    return j;
  }
  function setSession(j) {
    const exp = j.expires_at ? j.expires_at * 1000 : now() + (j.expires_in || 3600) * 1000;
    AUTH = Object.assign({}, AUTH || {}, { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: exp, user: { id: j.user.id, email: j.user.email } });
    saveAuth();
  }
  async function token() {
    if (!AUTH) throw new Error('Non connecté.');
    if (AUTH.expires_at - now() > 60000) return AUTH.access_token;
    try { setSession(await authCall('token?grant_type=refresh_token', { refresh_token: AUTH.refresh_token })); }
    catch (e) {
      // Session refusée par le serveur : on déconnecte, la progression reste sur l'appareil.
      if (!e.offline && e.status >= 400 && e.status < 500) { AUTH = null; saveAuth(); toast('Session expirée : reconnecte-toi.'); setTimeout(route, 50); }
      throw e;
    }
    return AUTH.access_token;
  }
  async function rest(method, query, body, headers, keepalive) {
    const t = await token();
    let r;
    try {
      r = await fetch(cloudBase() + '/rest/v1/progression' + query, {
        method, keepalive: !!keepalive,
        headers: Object.assign({ apikey: CLOUD.anonKey, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, headers || {}),
        body: body ? JSON.stringify(body) : undefined
      });
    } catch (e) { throw new Error('Pas de connexion internet.'); }
    if (!r.ok) throw new Error('Synchronisation impossible (erreur ' + r.status + ').');
    if (r.status === 204 || r.status === 201) return null;
    try { return await r.json(); } catch (e) { return null; }
  }
  const payload = () => ({ v: 1, srs: S.srs, q: S.q, err: S.err, cleared: S.cleared, daily: S.daily, resetAt: S.resetAt || 0, settings: S.settings, settingsAt: S.settingsAt || 0 });
  const progressSig = () => JSON.stringify([S.srs, S.q, S.err, S.daily, S.settings]);
  const pushRow = keepalive => rest('POST', '', { user_id: AUTH.user.id, data: payload(), updated_at: new Date().toISOString() }, { Prefer: 'resolution=merge-duplicates,return=minimal' }, keepalive);

  const tsOf = e => (e && (e.last || e.due)) || 0;
  function mergeProgress(x) {
    if (!x || typeof x !== 'object') return;
    const xr = x.resetAt || 0;
    if (xr > (S.resetAt || 0)) { S.srs = {}; S.q = {}; S.err = {}; S.cleared = {}; S.daily = {}; S.resetAt = xr; }
    if (xr >= (S.resetAt || 0)) {
      Object.entries(x.srs || {}).forEach(([id, c]) => {
        const m = S.srs[id];
        if (!m || c.reps > m.reps || (c.reps === m.reps && c.due > m.due)) S.srs[id] = c;
      });
      Object.entries(x.q || {}).forEach(([id, h]) => {
        const m = S.q[id];
        if (!m || h.seen > m.seen || (h.seen === m.seen && (h.last || 0) > (m.last || 0))) S.q[id] = h;
      });
      Object.entries(x.cleared || {}).forEach(([id, t]) => { if (!S.cleared[id] || t > S.cleared[id]) S.cleared[id] = t; });
      Object.entries(x.err || {}).forEach(([id, e]) => {
        const m = S.err[id];
        if (!m || (e.count || 0) + (e.hesit || 0) > (m.count || 0) + (m.hesit || 0) || tsOf(e) > tsOf(m)) S.err[id] = e;
      });
      // Une erreur retirée (bonne réponse) sur un appareil après sa dernière occurrence ne revient pas.
      Object.keys(S.err).forEach(id => { if (S.cleared[id] && S.cleared[id] >= tsOf(S.err[id])) delete S.err[id]; });
      if (x.daily && x.daily.date === today() && S.daily.date === today()) S.daily.newCount = Math.max(S.daily.newCount || 0, x.daily.newCount || 0);
      else if (x.daily && x.daily.date === today()) S.daily = x.daily;
    }
    // Apparence : la modification la plus récente l'emporte.
    if (x.settings && x.settings.v === 2 && (x.settingsAt || 0) > (S.settingsAt || 0)) { S.settings = x.settings; S.settingsAt = x.settingsAt; }
  }

  function sync() {
    if (!CLOUD_ON || !AUTH || tutoActive()) return Promise.resolve();
    if (syncing) { syncAgain = true; return syncing; }
    clearTimeout(pushTimer); pushTimer = null;
    syncing = (async () => {
      SYNC.state = 'busy'; refreshAccountUI();
      try {
        const rows = await rest('GET', '?select=data&user_id=eq.' + encodeURIComponent(AUTH.user.id));
        const remote = rows && rows[0] && rows[0].data;
        const before = progressSig();
        if (remote) {
          // Première synchro après connexion : la progression déjà faite sur l'appareil est gardée et ajoutée au compte.
          if (AUTH.fresh) S.resetAt = Math.max(S.resetAt || 0, remote.resetAt || 0);
          mergeProgress(remote);
        }
        if (AUTH) { delete AUTH.fresh; saveAuth(); }
        const changed = progressSig() !== before;
        saveQuiet();
        await pushRow(false);
        SYNC.state = 'ok'; SYNC.at = now(); SYNC.error = '';
        if (changed) afterRemoteChange();
      } catch (e) { SYNC.state = 'error'; SYNC.error = e.message; }
      finally {
        syncing = null; refreshAccountUI();
        if (syncAgain) { syncAgain = false; sync(); }
      }
    })();
    return syncing;
  }
  function schedulePush() {
    if (!CLOUD_ON || !AUTH || tutoActive()) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(sync, 2500);
  }
  // L'app passe en arrière-plan avec des changements pas encore envoyés : envoi immédiat.
  function flushPush() {
    if (!pushTimer || !AUTH || tutoActive()) return;
    clearTimeout(pushTimer); pushTimer = null;
    pushRow(true).then(() => { SYNC.state = 'ok'; SYNC.at = now(); }).catch(() => { pushTimer = setTimeout(sync, 2500); });
  }
  function afterRemoteChange() {
    applyTheme(); applyFont(); updateNav();
    // On ne recharge pas l'écran au milieu d'une série de cartes ou de questions.
    if (!document.body.classList.contains('session') && $('#modal').hidden) { const y = window.scrollY; route(); window.scrollTo(0, y); }
  }

  const syncText = () => {
    if (SYNC.state === 'busy') return 'Synchronisation…';
    if (SYNC.state === 'error') return SYNC.error || 'Synchronisation impossible';
    if (SYNC.at) { const d = new Date(SYNC.at); return 'À jour (' + d.getHours() + ' h ' + String(d.getMinutes()).padStart(2, '0') + ')'; }
    return 'En attente';
  };
  function refreshAccountUI() {
    const el = $('#sync-st'); if (el) { el.textContent = syncText(); el.classList.toggle('err', SYNC.state === 'error'); }
  }
  function accountHTML() {
    if (!CLOUD_ON) return '';
    if (!AUTH) return `<div class="section-label" style="margin-top:4px">Mon compte</div>
      <div class="glass sgroup links">
        <button class="bl" id="a-signup">Créer un compte</button>
        <button class="bl" id="a-login">Se connecter</button>
      </div>
      <p class="note">Avec un compte, ta progression est enregistrée en ligne : tu la retrouves sur ton téléphone comme sur ton ordinateur.</p>`;
    return `<div class="section-label" style="margin-top:4px">Mon compte</div>
      <div class="glass sgroup" id="acc-box">
        <div class="srow"><span class="lbl">Connecté</span><span class="acc-mail">${esc(AUTH.user.email)}</span></div>
        <div class="srow"><span class="lbl">Synchronisation<span class="acc-st" id="sync-st">${esc(syncText())}</span></span><button class="btn soft sm" id="a-sync">Synchroniser</button></div>
      </div>
      <div class="glass sgroup links" style="margin-top:10px"><button class="rd" id="a-out">Se déconnecter</button></div>`;
  }
  function bindAccount(v, rerender) {
    const b = id => $(id, v);
    if (b('#a-signup')) b('#a-signup').addEventListener('click', () => openAuth('signup', rerender));
    if (b('#a-login')) b('#a-login').addEventListener('click', () => openAuth('login', rerender));
    if (b('#a-sync')) b('#a-sync').addEventListener('click', () => sync());
    if (b('#a-out')) b('#a-out').addEventListener('click', () => {
      const btn = b('#a-out');
      if (!btn.dataset.confirm) { btn.dataset.confirm = '1'; btn.textContent = 'Toucher encore pour se déconnecter'; return; }
      signOut().then(() => route());
    });
  }
  const pwField = (id, ac, ph) => `<div class="pw-wrap"><input class="au-in" type="password" id="${id}" autocomplete="${ac}" autocapitalize="off" spellcheck="false" placeholder="${ph}"><button type="button" class="pw-eye" aria-label="Afficher le mot de passe" aria-pressed="false">${icon('eye')}</button></div>`;
  function openAuth(mode, done) {
    const up = mode === 'signup';
    openSheet(sheetHead(up ? 'Créer un compte' : 'Se connecter') + `
      <form class="au" id="au-f" novalidate>
        <input class="au-in" type="email" id="au-mail" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" placeholder="Adresse e-mail">
        ${pwField('au-pw', up ? 'new-password' : 'current-password', 'Mot de passe' + (up ? ' (6 caractères minimum)' : ''))}
        ${up ? pwField('au-pw2', 'new-password', 'Confirme le mot de passe') : ''}
        <p class="au-err" id="au-err" hidden></p>
        <button class="btn blue block" type="submit" id="au-go">${up ? 'Créer mon compte' : 'Se connecter'}</button>
      </form>
      <p class="note">${up ? 'Ta progression actuelle sur cet appareil sera ajoutée à ton compte.' : 'Ta progression de cet appareil sera fusionnée avec celle de ton compte.'}</p>
      <p class="note"><button class="linkbtn" id="au-switch">${up ? 'Déjà un compte ? Se connecter' : 'Pas encore de compte ? En créer un'}</button></p>
      ${up ? '' : '<p class="note">Mot de passe oublié : écris au GMZ Group pour qu\'il soit réinitialisé.</p>'}`, sh => {
      const err = $('#au-err', sh), go = $('#au-go', sh);
      const fail = m => { err.textContent = m; err.hidden = false; go.disabled = false; go.textContent = up ? 'Créer mon compte' : 'Se connecter'; };
      // Petit œil : afficher ou masquer le mot de passe tapé.
      $$('.pw-eye', sh).forEach(b => b.addEventListener('click', () => {
        const inp = b.previousElementSibling, show = inp.type === 'password';
        inp.type = show ? 'text' : 'password';
        b.innerHTML = icon(show ? 'eyeoff' : 'eye');
        b.setAttribute('aria-label', show ? 'Masquer le mot de passe' : 'Afficher le mot de passe');
        b.setAttribute('aria-pressed', show ? 'true' : 'false');
      }));
      $('#au-switch', sh).addEventListener('click', () => openAuth(up ? 'login' : 'signup', done));
      $('#au-f', sh).addEventListener('submit', async e => {
        e.preventDefault();
        const mail = $('#au-mail', sh).value.trim(), pw = $('#au-pw', sh).value;
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return fail('Adresse e-mail invalide.');
        if (pw.length < 6) return fail('Mot de passe trop court : 6 caractères minimum.');
        if (up && pw !== $('#au-pw2', sh).value) return fail('Les deux mots de passe ne sont pas identiques.');
        err.hidden = true; go.disabled = true; go.textContent = 'Un instant…';
        try {
          const j = up
            ? await authCall('signup', { email: mail, password: pw })
            : await authCall('token?grant_type=password', { email: mail, password: pw });
          if (!j.access_token) {
            // Confirmation par e-mail activée dans Supabase : il faut d'abord cliquer sur le lien reçu.
            openSheet(sheetHead('Presque fini') + `<p class="note" style="margin-top:0">Un e-mail de confirmation a été envoyé à <b>${esc(mail)}</b>. Ouvre le lien qu'il contient, puis connecte-toi.</p><div class="au-btns"><button class="btn blue block js-close">OK</button></div>`, null, true);
            return;
          }
          setSession(j); AUTH.fresh = true; saveAuth();
          closeSheet(); toast(up ? 'Compte créé' : 'Connecté');
          await sync();
          if (done) done();
        } catch (er) { fail(er.message); }
      });
      setTimeout(() => { const m = $('#au-mail', sh); if (m) m.focus(); }, 350);
    }, true);
  }
  async function signOut() {
    let synced = true;
    if (pushTimer || SYNC.state !== 'ok') { await sync(); synced = SYNC.state === 'ok'; }
    if (AUTH) authCall('logout', {}, AUTH.access_token).catch(() => {});
    AUTH = null; saveAuth();
    SYNC.state = 'idle'; SYNC.at = 0; SYNC.error = '';
    if (synced) {
      // Tout est en ligne : on vide cet appareil, pour que la personne suivante parte de zéro.
      S.srs = {}; S.q = {}; S.err = {}; S.cleared = {}; S.daily = {}; S.resetAt = 0;
      saveQuiet(); FS = null; QS = null; XR = null; updateNav();
      toast('Déconnecté');
    } else toast('Déconnecté. Synchro impossible : la progression reste sur cet appareil.');
  }
  // Retour du lien de confirmation par e-mail (#access_token=…).
  async function checkAuthRedirect() {
    const h = location.hash;
    if (!CLOUD_ON || !/(^#|&)(access_token|error)=/.test(h)) return;
    const p = new URLSearchParams(h.slice(1));
    history.replaceState(null, '', location.pathname + location.search + '#reglages');
    if (p.get('error')) { toast('Lien expiré ou déjà utilisé : connecte-toi.'); return; }
    try {
      const r = await fetch(cloudBase() + '/auth/v1/user', { headers: { apikey: CLOUD.anonKey, Authorization: 'Bearer ' + p.get('access_token') } });
      if (!r.ok) throw new Error();
      const user = await r.json();
      setSession({ access_token: p.get('access_token'), refresh_token: p.get('refresh_token'), expires_in: +p.get('expires_in') || 3600, expires_at: +p.get('expires_at') || 0, user });
      AUTH.fresh = true; saveAuth();
      toast('E-mail confirmé : tu es connecté');
    } catch (e) { toast('Confirmation impossible : connecte-toi.'); }
  }

  /* ---------- Tutoriel guidé (premier lancement, relançable depuis Réglages) ----------
     Chaque étape montre un élément avec une flèche ; on avance en le touchant soi-même. */
  const TUTO_KEY = 3;
  const navSel = tab => `#tabbar [data-tab="${tab}"], #side [data-tab="${tab}"]`;
  const TUTO = [
    { center: true, t: 'Bienvenue', p: 'On fait le tour de l’app ensemble. Suis les flèches et touche toi-même chaque élément montré. Ce que tu fais pendant le tutoriel ne compte pas dans ta progression.', btn: 'Commencer', before: () => { location.hash = '#fiches'; } },
    { sel: '.today', p: 'Ta séance du jour : les cartes à revoir et tes erreurs. Un seul bouton pour tout lancer.', btn: 'Suivant' },
    { sel: '.chap-list a.li.on, .tiles a.tile.on', p: 'Les chapitres déjà disponibles sont en clair, les autres arrivent au fil des semaines. Touche le chapitre 2 pour ouvrir sa fiche.', tap: true },
    { sel: '.seg-btns', p: 'La fiche s’affiche en dessous. « Télécharger » l’enregistre sur ton appareil sans quitter l’app : un bouton te ramène ensuite ici. « Cartes » et « Mini-QCM » font réviser ce chapitre.', btn: 'Suivant' },
    { sel: navSel('flashcards'), p: 'Touche « Cartes ».', tap: true },
    { sel: '#fc-mode [data-v="parcourir"]', p: 'Touche « Parcourir » : toutes les règles du chapitre, à dérouler.', tap: true },
    { sel: 'details.acc > summary', p: 'Touche une règle pour dérouler sa carte.', tap: true },
    { sel: '#fc-mode [data-v="reviser"]', p: 'Reviens sur « Réviser » : c’est le mode Anki.', tap: true },
    { sel: '#fc-ch', p: 'Choisis ici un chapitre, ou tous les chapitres à la fois.', btn: 'Suivant' },
    { sel: '#fc-all', p: 'Touche ce bouton pour lancer une séance de cartes.', tap: true },
    { sel: '#flip', p: 'Lis la question, réponds dans ta tête, puis touche « Afficher la réponse ».', tap: true },
    { sel: '.rate', p: 'Dis si tu savais. Facile : la carte revient dans plusieurs jours. À revoir : elle revient dans la séance.', tap: true },
    { sel: '.sess-head .circle', p: 'Touche la croix pour quitter la séance.', tap: true },
    { sel: navSel('express'), p: 'Touche « Express ».', tap: true },
    { sel: '.hide-row [data-h="f"]', p: 'Toutes les règles sur une page. Touche « la forme » pour la cacher et te tester.', tap: true },
    { sel: '.xlist .reveal', p: 'Réfléchis, puis touche ici pour révéler la réponse.', tap: true },
    { sel: navSel('qcm'), p: 'Touche « QCM ».', tap: true },
    { sel: '.modes', p: 'Trois façons de t’entraîner, avec des QCM à 4 propositions comme au concours : le mini-QCM d’un chapitre, le mélange de plusieurs chapitres et l’examen de 50 questions, chronométré si tu veux.', btn: 'Suivant' },
    { sel: '#m-go', p: 'Lance un mini-QCM de 12 questions sur le chapitre.', tap: true },
    { sel: '.opts, .fill', p: 'Réponds à la question.', wait: () => !!$('#fb-slot .fb') },
    { sel: '#fb-slot .fb', p: 'La correction : ce qu’il fallait repérer, la règle, la traduction et pourquoi les autres réponses sont fausses.', btn: 'Suivant' },
    { sel: '#hesit', when: () => !!findTarget('#hesit'), p: 'Bonne réponse, mais tu n’étais pas sûr ? Touche « J’ai hésité » : la règle reviendra dans Erreurs pour que tu la revoies.', btn: 'Suivant' },
    { sel: '.sess-head .circle', p: 'Touche la croix pour quitter le QCM.', tap: true },
    { sel: navSel('erreurs'), p: 'Touche « Erreurs ».', tap: true },
    { sel: '#view .two, #view .glass', p: 'Tout ce que tu rates arrive ici, quel que soit l’onglet, 1 à 3 jours plus tard, avec une autre question sur la même règle. Une bonne réponse suffit pour qu’elle sorte de la liste.', btn: 'Suivant' },
    { sel: navSel('reglages'), p: 'Touche « Réglages ».', tap: true },
    { sel: '#acc-box', when: () => !!AUTH, p: 'Ton compte : ta progression est enregistrée en ligne, la même sur ton téléphone et ton ordinateur. Elle se synchronise toute seule ; « Synchroniser » force la mise à jour.', btn: 'Suivant' },
    { sel: '#s-style', p: 'Le style des blocs des cartes : verre ou aplats de couleur.', btn: 'Suivant' },
    { sel: '#s-preset', p: 'Choisis les couleurs de tes cartes. « Perso » garde tes propres réglages.', btn: 'Suivant' },
    { sel: '#s-theme', p: 'Thème clair, sombre, ou automatique comme ton téléphone.', btn: 'Suivant' },
    { center: true, t: 'C’est parti', p: 'Tu peux revoir ce tutoriel quand tu veux dans Réglages, rubrique « À propos ».', btn: 'Terminer' }
  ];
  let tutoI = -1, tutoRaf = 0, tutoWait = 0, tutoLock = false;
  const visible = el => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
  const findTarget = sel => $$(sel).find(visible) || null;
  // Le tutoriel ne touche pas à la progression : copie au début, restauration à la fin.
  const TUTO_BACKUP = 'gmz-tuto-sauvegarde';
  const progressOf = () => JSON.stringify({ srs: S.srs, q: S.q, err: S.err, daily: S.daily, cleared: S.cleared });
  function restoreProgress() {
    let b = null;
    try { b = JSON.parse(localStorage.getItem(TUTO_BACKUP)); } catch (e) { b = null; }
    if (b) { S.srs = b.srs || {}; S.q = b.q || {}; S.err = b.err || {}; S.daily = b.daily || {}; S.cleared = b.cleared || {}; save(); }
    try { localStorage.removeItem(TUTO_BACKUP); } catch (e) { /* rien */ }
    FS = null; QS = null; XR = null;
  }
  function startTuto() {
    closeSheet();
    try { if (!localStorage.getItem(TUTO_BACKUP)) localStorage.setItem(TUTO_BACKUP, progressOf()); } catch (e) { /* rien */ }
    let o = $('#tuto');
    if (!o) {
      o = document.createElement('div'); o.id = 'tuto'; o.className = 'tuto';
      o.innerHTML = `<div class="tuto-block"></div><div class="tuto-spot"></div>
        <svg class="tuto-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v15M6 12l6 6 6-6"/></svg>
        <div class="tuto-bubble" role="dialog" aria-live="polite"><div class="tuto-tip"></div><div class="tuto-in"></div></div>`;
      document.body.appendChild(o);
      document.addEventListener('click', tutoClick, true);
    }
    document.body.classList.add('tuto-on');
    tutoI = 0; showStep();
    cancelAnimationFrame(tutoRaf); tutoLoop();
  }
  function endTuto() {
    tutoI = -1; cancelAnimationFrame(tutoRaf); clearInterval(tutoWait);
    restoreProgress();
    S.tutoDone = TUTO_KEY; save(); updateNav();
    document.removeEventListener('click', tutoClick, true);
    const o = $('#tuto'); if (o) { o.classList.add('out'); setTimeout(() => o.remove(), 300); }
    document.body.classList.remove('tuto-on');
    if (location.hash !== '#fiches') location.hash = '#fiches';
  }
  function nextStep() {
    if (tutoLock) return;
    tutoLock = true;
    clearInterval(tutoWait);
    setTimeout(() => {
      tutoLock = false; tutoI++;
      while (tutoI < TUTO.length && TUTO[tutoI].when && !TUTO[tutoI].when()) tutoI++;
      if (tutoI >= TUTO.length) endTuto(); else showStep();
    }, 380);
  }
  function showStep() {
    const st = TUTO[tutoI];
    if (st.before) st.before();
    const o = $('#tuto');
    const last = tutoI === TUTO.length - 1;
    $('.tuto-in', o).innerHTML = `${st.center && tutoI === 0 ? `<div class="tuto-logo">${logo(56)}</div>` : ''}
      ${st.t ? `<h2>${esc(st.t)}</h2>` : ''}<p>${esc(st.p)}</p>
      <div class="tuto-foot"><span class="tuto-count">${tutoI + 1} sur ${TUTO.length}</span>${last ? '' : '<button class="tuto-skip" id="t-skip">Passer</button>'}
      ${st.btn ? `<button class="btn blue sm" id="t-next">${esc(st.btn)}</button>` : ''}</div>`;
    o.classList.toggle('center', !!st.center);
    o.classList.toggle('open-hole', !!(st.tap || st.wait));
    const b = $('.tuto-bubble', o); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    const nx = $('#t-next', o); if (nx) nx.addEventListener('click', () => { if (last) endTuto(); else nextStep(); });
    const sk = $('#t-skip', o); if (sk) sk.addEventListener('click', endTuto);
    if (st.sel) {
      let tries = 0;
      const look = () => {
        const el = findTarget(st.sel);
        if (el) { const r = el.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight - 120) el.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' }); return; }
        if (++tries < 40) setTimeout(look, 100); else nextStep();
      };
      look();
    }
    if (st.wait) tutoWait = setInterval(() => { if (st.wait()) nextStep(); }, 200);
  }
  function tutoClick(e) {
    if (tutoI < 0) return;
    const st = TUTO[tutoI];
    if (!st.tap || !st.sel) return;
    const el = findTarget(st.sel);
    if (el && el.contains(e.target)) nextStep();
  }
  function tutoLoop() {
    tutoRaf = requestAnimationFrame(tutoLoop);
    const o = $('#tuto'); if (!o || tutoI < 0) return;
    const st = TUTO[tutoI];
    const spot = $('.tuto-spot', o), bub = $('.tuto-bubble', o), arrow = $('.tuto-arrow', o), tip = $('.tuto-tip', o), block = $('.tuto-block', o);
    const W = innerWidth, H = innerHeight;
    const el = st.sel ? findTarget(st.sel) : null;
    if (!el) {
      spot.style.opacity = st.center ? '0' : spot.style.opacity;
      arrow.style.opacity = '0'; tip.style.opacity = '0';
      block.style.clipPath = 'none';
      bub.style.left = Math.max(16, (W - bub.offsetWidth) / 2) + 'px';
      bub.style.top = Math.max(20, (H - bub.offsetHeight) / 2) + 'px';
      return;
    }
    const r = el.getBoundingClientRect(), pad = 6;
    const x = r.left - pad, y = r.top - pad, w = r.width + pad * 2, h = r.height + pad * 2;
    Object.assign(spot.style, { opacity: '1', left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
    block.style.clipPath = o.classList.contains('open-hole')
      ? `path(evenodd, 'M0 0H${W}V${H}H0Z M${x} ${y}h${w}v${h}h${-w}Z')` : 'none';
    const bw = bub.offsetWidth, bh = bub.offsetHeight, gap = 54;
    if (r.height > H * 0.45) {
      // Élément très haut (correction, liste) : bulle posée en bas de l'écran, sans flèche.
      bub.style.left = Math.max(12, (W - bw) / 2) + 'px';
      bub.style.top = (H - bh - 24) + 'px';
      tip.style.opacity = '0'; arrow.style.opacity = '0';
      return;
    }
    const below = r.bottom + gap + bh < H - 10 || r.top - gap - bh < 10;
    const cx = r.left + r.width / 2;
    const left = Math.min(Math.max(12, cx - bw / 2), W - bw - 12);
    const top = below ? Math.min(r.bottom + gap, H - bh - 10) : Math.max(10, r.top - gap - bh);
    bub.style.left = left + 'px'; bub.style.top = top + 'px';
    tip.style.opacity = '1';
    tip.style.left = Math.min(Math.max(18, cx - left - 8), bw - 34) + 'px';
    tip.classList.toggle('up', below);
    arrow.style.opacity = '1';
    arrow.style.left = (cx - 14) + 'px';
    arrow.style.top = (below ? r.bottom + 10 : r.top - 40) + 'px';
    arrow.classList.toggle('up', below);
  }

  /* ---------- Mises à jour ---------- */
  const newer = (a, b) => {
    const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
    for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); }
    return false;
  };
  let lastCheck = 0;
  async function checkUpdate(manual) {
    lastCheck = now();
    let info = null;
    try { const r = await fetch('version.json?t=' + now(), { cache: 'no-store' }); if (r.ok) info = await r.json(); } catch (e) { info = null; }
    if (!info) { if (manual) toast('Impossible de vérifier pour l’instant'); return; }
    if (newer(info.version, APP_VERSION) && tutoI < 0) {
      let skipped = null;
      try { skipped = sessionStorage.getItem('gmz-skip'); } catch (e) { /* rien */ }
      if (!manual && skipped === info.version) return;
      showUpdate(info);
    } else if (manual) toast('L’app est à jour (version ' + APP_VERSION + ')');
  }
  function showUpdate(info) {
    const notes = Array.isArray(info.notes) ? info.notes : [];
    openSheet(`<div class="upd">${logo(72)}<h2>Mise à jour disponible</h2>
      <p class="upd-v">Version ${esc(info.version)} (tu as la ${APP_VERSION})</p>
      ${notes.length ? `<ul class="upd-notes">${notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
      <button class="btn blue block" id="upd-go">Mettre à jour</button>
      <button class="btn glassy block" id="upd-later" style="margin-top:10px">Plus tard</button></div>`, sh => {
      $('#upd-later', sh).addEventListener('click', () => { try { sessionStorage.setItem('gmz-skip', info.version); } catch (e) { /* rien */ } closeSheet(); });
      $('#upd-go', sh).addEventListener('click', () => applyUpdate(info.version));
    }, true);
  }
  async function applyUpdate(ver) {
    $('#upd-go').textContent = 'Mise à jour…';
    try { if (window.caches) { const ks = await caches.keys(); await Promise.all(ks.map(k => caches.delete(k))); } } catch (e) { /* rien */ }
    try { if (navigator.serviceWorker) { const rs = await navigator.serviceWorker.getRegistrations(); await Promise.all(rs.map(r => r.unregister())); } } catch (e) { /* rien */ }
    location.replace(location.pathname + '?v=' + encodeURIComponent(ver) + location.hash);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && D.ready && now() - lastCheck > 5 * 60000) checkUpdate(false);
    if (document.visibilityState === 'visible' && D.ready && AUTH && now() - SYNC.at > 30000) sync();
    if (document.visibilityState === 'hidden') flushPush();
  });
  window.addEventListener('pagehide', flushPush);
  window.addEventListener('online', () => { if (D.ready && AUTH) sync(); });

  /* ---------- Écran de connexion (compte obligatoire dès que js/config.js est rempli) ---------- */
  const needsLogin = () => CLOUD_ON && !AUTH;
  function viewGate(v) {
    document.body.classList.remove('session');
    window.scrollTo(0, 0);
    v.innerHTML = `<div class="gate-box">
      ${logo(104)}
      <h1>Grammaire</h1>
      <div class="sub">anglaise</div>
      <p class="gate-txt">Crée ton compte pour réviser : ta progression sera enregistrée et la même sur ton téléphone et ton ordinateur.</p>
      <div class="gate-btns">
        <button class="btn blue block" id="g-signup">Créer un compte</button>
        <button class="btn soft block" id="g-login">J'ai déjà un compte</button>
      </div>
      <div class="by">GMZ Group</div>
    </div>`;
    animateIn(v);
    $('#g-signup', v).addEventListener('click', () => openAuth('signup', afterLogin));
    $('#g-login', v).addEventListener('click', () => openAuth('login', afterLogin));
  }
  function afterLogin() {
    if (location.hash === '#fiches') route(); else location.hash = '#fiches';
    if (S.tutoDone !== TUTO_KEY) setTimeout(startTuto, 900);
  }

  /* ---------- Routeur ---------- */
  function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }
  function route() {
    const v = $('#view');
    if (!D.ready) return;
    closeSheet();
    document.body.classList.toggle('gate', needsLogin());
    if (needsLogin()) { stopTimer(); return viewGate(v); }
    if (location.hash !== '#qcm-session') stopTimer();
    const parts = (location.hash.replace(/^#\/?/, '') || 'fiches').split(/[-\/]/);
    const tab = parts[0] === 'fiche' ? 'fiches' : parts[0];
    const session = ['session', 'defilement'].includes(parts[1]);
    document.body.classList.toggle('session', session);
    updateNav(TABS.some(t => t[0] === tab) ? tab : 'fiches');
    window.scrollTo(0, 0);
    animateIn(v);
    switch (parts[0]) {
      case 'fiche': return viewFiche(v, parts[1]);
      case 'flashcards':
        if (parts[1] === 'session') return viewFlashSession(v);
        if (parts[1] && D.regles[parts[1]]) { fcSel = [parts[1]]; history.replaceState(null, '', '#flashcards'); }
        return viewFlashHome(v);
      case 'express': return parts[1] === 'defilement' ? viewExpressRun(v) : viewExpress(v);
      case 'qcm':
        if (parts[1] === 'session') return viewQuiz(v);
        if (parts[1] === 'mini' && parts[2]) { startMini(parts[2]); return; }
        return viewQcmHome(v);
      case 'erreurs': return viewErreurs(v);
      case 'reglages': return viewReglages(v);
      default: return viewFiches(v);
    }
  }

  /* ---------- Démarrage ---------- */
  document.addEventListener('DOMContentLoaded', async () => {
    try { if (localStorage.getItem(TUTO_BACKUP)) restoreProgress(); } catch (e) { /* rien */ }
    applyTheme();
    buildNav();
    const bar = $('#splash-bar');
    requestAnimationFrame(() => { bar.style.width = '45%'; });
    const t0 = now();
    $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeSheet(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
    try { await loadData(); }
    catch (e) { $('#view').innerHTML = `<div class="glass empty"><h2>Chargement impossible</h2><p>${esc(e.message)}</p></div>`; }
    bar.style.width = '100%';
    setTimeout(() => { const sp = $('#splash'); sp.classList.add('out'); setTimeout(() => sp.remove(), 400); }, Math.max(350, 900 - (now() - t0)));
    await checkAuthRedirect();
    window.addEventListener('hashchange', route);
    route();
    if (AUTH) sync();
    if (needsLogin()) { /* écran de connexion */ }
    else if (S.tutoDone !== TUTO_KEY) setTimeout(startTuto, 1100);
    else setTimeout(() => checkUpdate(false), 1500);
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) { /* ignoré */ }
    }
  });
})();
