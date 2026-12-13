/* Appli de révision de grammaire anglaise — GMZ Group
   Site statique : lit data/chapitres.json, data/regles/Cx.json, data/qcm/Cx.json. */
(function () {
  'use strict';

  /* ---------- Utilitaires ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const DAY = 86400000;
  const now = () => Date.now();
  const today = () => new Date().toISOString().slice(0, 10);
  const fmtNote = x => (Math.round(x * 10) / 10).toString().replace('.', ',');
  const norm = s => String(s || '').toLowerCase().replace(/[’‘`]/g, "'").replace(/[.!?;,]+$/g, '').replace(/\s+/g, ' ').trim();
  const TYPE_LABEL = { qcm: 'QCM', trou: 'Phrase à trou', erreur: "Repérage d'erreur" };

  function toast(msg) {
    const t = document.createElement('div');
    t.className = 'toast'; t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2200);
  }

  /* ---------- Stockage local ---------- */
  const KEY = 'gmz-grammaire-v1';
  const DEFAULT_BLOCKS = [
    { key: 'regle', label: 'Règle', bg: '#FDECEC', border: '#D64545', collapsed: false, hidden: false },
    { key: 'explication', label: 'Explication', bg: '#F3F3EF', border: '#8A8F98', collapsed: false, hidden: false },
    { key: 'exemples', label: 'Exemples', bg: '#E6F0FB', border: '#3A6FD8', collapsed: true, hidden: false },
    { key: 'erreurs', label: 'Erreurs à ne pas faire', bg: '#FBE7E5', border: '#B3261E', collapsed: true, hidden: false },
    { key: 'declencheurs', label: 'Mots déclencheurs', bg: '#E4F3E6', border: '#1E7B34', collapsed: false, hidden: false },
    { key: 'piege', label: 'Piège QCM', bg: '#FFF0DB', border: '#E0612B', collapsed: true, hidden: false }
  ];
  const PRESETS = {
    'Défaut': { cardBg: '#FFFFFF', colors: {} },
    'GMZ (fiches)': { cardBg: '#FFFFFF', colors: { regle: ['#FFE5E5', '#FF0000'], explication: ['#E4F3E6', '#1E7B34'], exemples: ['#CFE2F3', '#0000FF'], erreurs: ['#FFE5E5', '#8B0000'], declencheurs: ['#FFF2CC', '#FF9900'], piege: ['#F8DCF0', '#FF00FF'] } },
    'Doux': { cardBg: '#FBF8F1', colors: { regle: ['#F6E7D8', '#A65F2A'], explication: ['#EFEDE6', '#7A7466'], exemples: ['#E5EEF0', '#4F7A86'], erreurs: ['#F4E1DE', '#9C4A3F'], declencheurs: ['#E7EFE1', '#5E7F4B'], piege: ['#F3EAD3', '#A68A2A'] } },
    'Contraste fort': { cardBg: '#FFFFFF', colors: { regle: ['#FFFFFF', '#000000'], explication: ['#FFFFFF', '#000000'], exemples: ['#FFFFFF', '#0033CC'], erreurs: ['#FFFFFF', '#CC0000'], declencheurs: ['#FFFFFF', '#006600'], piege: ['#FFFFFF', '#CC5500'] } }
  };
  function defaultSettings() {
    return { blocks: JSON.parse(JSON.stringify(DEFAULT_BLOCKS)), cardBg: '#FFFFFF', fontSize: 16, theme: 'light', newPerDay: 20 };
  }
  function load() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; }
    s = s || {};
    s.srs = s.srs || {}; s.q = s.q || {}; s.err = s.err || {}; s.daily = s.daily || {};
    s.settings = Object.assign(defaultSettings(), s.settings || {});
    const keys = s.settings.blocks.map(b => b.key);
    DEFAULT_BLOCKS.forEach(b => { if (!keys.includes(b.key)) s.settings.blocks.push(JSON.parse(JSON.stringify(b))); });
    return s;
  }
  let S = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* stockage indisponible */ } }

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
  const activeChaps = () => D.chapitres.filter(c => D.regles[c.id] || D.qcm[c.id]);
  const allQuestions = ids => (ids || activeChaps().map(c => c.id)).flatMap(id => D.qcm[id] || []);
  const allRules = ids => (ids || activeChaps().map(c => c.id)).flatMap(id => D.regles[id] || []);
  function partsOf(list) {
    const parts = [];
    list.forEach(c => {
      let p = parts.find(x => x.n === c.partie);
      if (!p) { p = { n: c.partie, titre: c.partie_titre, items: [] }; parts.push(p); }
      p.items.push(c);
    });
    return parts;
  }

  /* ---------- Suivi des erreurs ---------- */
  function markWrong(ruleId, qid) {
    if (!ruleId) return;
    const e = S.err[ruleId] || { count: 0, streak: 0 };
    e.count += 1; e.streak = 0; e.last = now();
    if (qid) { e.missed = e.missed || []; if (!e.missed.includes(qid)) e.missed.push(qid); }
    S.err[ruleId] = e;
  }
  function markRight(ruleId, qid) {
    const e = S.err[ruleId];
    if (!e) return;
    if (qid && e.missed) e.missed = e.missed.filter(x => x !== qid);
    e.streak += 1;
    if (e.streak >= 3) delete S.err[ruleId];
  }
  function updateBadge() {
    const n = Object.keys(S.err).length;
    const b = $('#err-badge');
    if (!b) return;
    b.hidden = n === 0; b.textContent = n;
  }

  /* ---------- Répétition espacée (SM-2 simplifié) ---------- */
  function srsOf(id) { return S.srs[id] || { reps: 0, ease: 2.5, ivl: 0, due: 0 }; }
  function rate(id, g) { // g : 1 À revoir, 2 Difficile, 3 Bien, 4 Facile
    const c = srsOf(id);
    if (g === 1) { c.reps = 0; c.ivl = 0; c.ease = Math.max(1.3, c.ease - 0.2); c.due = now() + 60000; }
    else {
      if (c.reps === 0) c.ivl = g === 2 ? 1 : g === 3 ? 1 : 4;
      else if (c.reps === 1) c.ivl = g === 2 ? 2 : g === 3 ? 3 : 6;
      else c.ivl = Math.round(c.ivl * (g === 2 ? 1.2 : g === 3 ? c.ease : c.ease * 1.3));
      if (g === 2) c.ease = Math.max(1.3, c.ease - 0.15);
      if (g === 4) c.ease += 0.15;
      c.reps += 1; c.due = now() + c.ivl * DAY;
    }
    S.srs[id] = c;
  }
  function nextLabel(id, g) {
    const c = srsOf(id);
    if (g === 1) return '1 min';
    let ivl;
    if (c.reps === 0) ivl = g === 2 ? 1 : g === 3 ? 1 : 4;
    else if (c.reps === 1) ivl = g === 2 ? 2 : g === 3 ? 3 : 6;
    else ivl = Math.round(c.ivl * (g === 2 ? 1.2 : g === 3 ? c.ease : c.ease * 1.3));
    return ivl >= 30 ? Math.round(ivl / 30) + ' mois' : ivl + ' j';
  }
  function newLeftToday() {
    if (S.daily.date !== today()) { S.daily = { date: today(), newCount: 0 }; }
    return Math.max(0, S.settings.newPerDay - S.daily.newCount);
  }

  /* ---------- Tirage des questions ---------- */
  function pickQuestions(pool, n) {
    const scored = pool.map(q => {
      const h = S.q[q.id];
      let pri, sub;
      if (!h) { pri = 0; sub = Math.random(); }
      else if (h.lastWrong) { pri = 1; sub = Math.random(); }
      else { pri = 2; sub = h.last || 0; }
      return { q, pri, sub };
    });
    scored.sort((a, b) => a.pri - b.pri || a.sub - b.sub);
    return shuffle(scored.slice(0, n).map(x => x.q));
  }
  function recordAnswer(q, ok) {
    const h = S.q[q.id] || { seen: 0, ok: 0 };
    h.seen += 1; if (ok) h.ok += 1; h.lastWrong = !ok; h.last = now();
    S.q[q.id] = h;
    if (ok) markRight(q.regle, q.id); else markWrong(q.regle, q.id);
    save(); updateBadge();
  }

  /* ---------- Rendu d'une carte règle ---------- */
  function applyCardVars(el) {
    const st = S.settings;
    el.style.setProperty('--card-bg', st.cardBg);
    el.style.setProperty('--card-font', st.fontSize + 'px');
    const dark = (parseInt(st.cardBg.slice(1, 3), 16) * 0.299 + parseInt(st.cardBg.slice(3, 5), 16) * 0.587 + parseInt(st.cardBg.slice(5, 7), 16) * 0.114) < 110;
    el.style.setProperty('--card-ink', dark ? '#ECEDEF' : '#1C1F26');
  }
  function blockHTML(b, r) {
    const style = `style="--b-bg:${b.bg};--b-border:${b.border}"`;
    let body = '';
    switch (b.key) {
      case 'regle': body = `<p>${esc(r.regle)}</p>`; break;
      case 'explication': body = `<p>${esc(r.explication)}</p>`; break;
      case 'exemples':
        body = r.exemples.map((x, i) => `<details class="ex"${b.collapsed ? '' : ' open'}><summary>Exemple ${i + 1}</summary><div class="ex-en">${esc(x.en)}</div><div class="ex-fr">${esc(x.fr)}</div></details>`).join('');
        return `<div class="blk" ${style}><div class="blk-label">${esc(b.label)}</div>${body}</div>`;
      case 'erreurs':
        body = r.erreurs.map(e => `<div class="err-line"><s>${esc(e.faux)}</s> → <span class="ok">${esc(e.correct)}</span><span class="why">${esc(e.pourquoi)}</span></div>`).join('');
        break;
      case 'declencheurs': body = `<div class="trig">${r.declencheurs.map(d => `<span>${esc(d)}</span>`).join('')}</div>`; break;
      case 'piege': body = `<p>${esc(r.piege_qcm)}</p>`; break;
    }
    if (b.collapsed) return `<details class="blk" ${style}><summary><span class="blk-label">${esc(b.label)}</span></summary>${body}</details>`;
    return `<div class="blk" ${style}><div class="blk-label">${esc(b.label)}</div>${body}</div>`;
  }
  function ruleCardHTML(r, opts) {
    opts = opts || {};
    const c = chap(r.chapitre);
    const blocks = S.settings.blocks.filter(b => !b.hidden).map(b => blockHTML(b, r)).join('');
    const fiche = c && c.fiche && !opts.noFiche ? `<div class="row" style="margin-top:14px"><a class="btn small ghost" href="#fiche-${c.id}">Ouvrir la fiche ${esc(c.id)} (§ ${esc(r.section)})</a></div>` : '';
    return `<div class="fcard"><div class="ch-tag">${esc(r.chapitre)} · ${esc(c ? c.titre : '')} · § ${esc(r.section)}</div><div class="q">${esc(r.intitule)}</div>${blocks}${fiche}</div>`;
  }
  function openRule(id) {
    const r = D.rules[id];
    if (!r) return;
    $('#modal-body').innerHTML = ruleCardHTML(r);
    applyCardVars($('#modal-body .fcard'));
    $('#modal').hidden = false;
  }
  function closeModal() { $('#modal').hidden = true; $('#modal-body').innerHTML = ''; }

  /* ---------- Sélecteur de chapitres ---------- */
  function chapterChips(selected, kind) {
    const list = activeChaps().filter(c => kind === 'q' ? D.qcm[c.id] : D.regles[c.id]);
    return `<div class="chips" data-chips>${list.map(c => `<button class="chip${selected.includes(c.id) ? ' on' : ''}" data-ch="${c.id}">${esc(c.id)} · ${esc(c.titre)}</button>`).join('')}</div>`;
  }
  function bindChips(root, selected, onChange) {
    $$('[data-chips] .chip', root).forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.ch;
      const i = selected.indexOf(id);
      if (i >= 0) selected.splice(i, 1); else selected.push(id);
      b.classList.toggle('on');
      if (onChange) onChange();
    }));
  }

  /* =========================================================
     ONGLET FICHES
     ========================================================= */
  function viewFiches(v) {
    const parts = partsOf(D.chapitres);
    v.innerHTML = `
      <div class="page-head"><h1>Fiches</h1><p>Une fiche par chapitre du manuel, à lire ici ou à télécharger.</p></div>
      ${parts.map(p => `
        <div class="part"><div class="part-title">${esc(p.titre)}</div>
          <div class="chap-list">${p.items.map(c => c.fiche
            ? `<a class="chap" href="#fiche-${c.id}"><span class="num">${c.numero}</span><span style="flex:1"><div class="t">${esc(c.titre)}</div><div class="s">${D.regles[c.id] ? D.regles[c.id].length + ' règles · ' : ''}${D.qcm[c.id] ? D.qcm[c.id].length + ' questions' : 'Questions à venir'}</div></span><span class="pill">Fiche</span></a>`
            : `<div class="chap off"><span class="num">${c.numero}</span><span style="flex:1"><div class="t">${esc(c.titre)}</div><div class="s">Fiche à venir</div></span><span class="pill grey">Bientôt</span></div>`
          ).join('')}</div></div>`).join('')}`;
  }

  let pdfLib = null;
  function loadPdfJs() {
    if (pdfLib) return Promise.resolve(pdfLib);
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'js/vendor/pdf.min.js';
      s.onload = () => {
        pdfLib = window['pdfjs-dist/build/pdf'];
        pdfLib.GlobalWorkerOptions.workerSrc = 'js/vendor/pdf.worker.min.js';
        res(pdfLib);
      };
      s.onerror = rej;
      document.head.appendChild(s);
    });
  }
  function viewFiche(v, id) {
    const c = chap(id);
    if (!c || !c.fiche) { location.hash = '#fiches'; return; }
    let zoom = 1, doc = null;
    v.innerHTML = `
      <div class="crumb"><a href="#fiches">Fiches</a> › ${esc(c.partie_titre)}</div>
      <div class="page-head"><h1>${esc(c.id)} · ${esc(c.titre)}</h1></div>
      <div class="pdf-bar">
        <button class="btn small" data-z="-">−</button>
        <span class="small muted" id="zl">100 %</span>
        <button class="btn small" data-z="+">+</button>
        <span class="spacer"></span>
        <a class="btn small" href="${esc(c.fiche)}" download="${esc(c.id)} - ${esc(c.titre)}.pdf">Télécharger</a>
        ${D.regles[id] ? `<a class="btn small" href="#flashcards-${id}">Flashcards</a>` : ''}
        ${D.qcm[id] ? `<a class="btn small primary" href="#qcm-mini-${id}">Mini-QCM</a>` : ''}
      </div>
      <div class="pdf-wrap"><div class="pdf-pages" id="pages"><p class="muted">Ouverture de la fiche…</p></div></div>`;
    const pages = $('#pages', v);
    async function draw() {
      pages.innerHTML = '';
      const w = Math.min(pages.clientWidth || 800, 900) * zoom;
      const ratio = window.devicePixelRatio || 1;
      for (let i = 1; i <= doc.numPages; i++) {
        const p = await doc.getPage(i);
        const vp0 = p.getViewport({ scale: 1 });
        const vp = p.getViewport({ scale: (w / vp0.width) * ratio });
        const cv = document.createElement('canvas');
        cv.width = vp.width; cv.height = vp.height;
        cv.style.width = (vp.width / ratio) + 'px';
        pages.appendChild(cv);
        await p.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
      }
    }
    loadPdfJs().then(lib => lib.getDocument(c.fiche).promise).then(d => { doc = d; return draw(); })
      .catch(() => { pages.innerHTML = `<div class="panel">La fiche ne peut pas s'afficher ici. <a href="${esc(c.fiche)}" target="_blank" rel="noopener">Ouvrir le PDF</a></div>`; });
    $$('[data-z]', v).forEach(b => b.addEventListener('click', () => {
      if (!doc) return;
      zoom = Math.min(2.5, Math.max(0.5, zoom + (b.dataset.z === '+' ? 0.25 : -0.25)));
      $('#zl', v).textContent = Math.round(zoom * 100) + ' %';
      draw();
    }));
  }

  /* =========================================================
     ONGLET FLASHCARDS
     ========================================================= */
  let fcSel = null;
  function viewFlashHome(v) {
    if (!fcSel) fcSel = activeChaps().filter(c => D.regles[c.id]).map(c => c.id);
    const render = () => {
      const rules = allRules(fcSel);
      const due = rules.filter(r => S.srs[r.id] && S.srs[r.id].due <= now()).length;
      const fresh = rules.filter(r => !S.srs[r.id]).length;
      const learned = rules.filter(r => S.srs[r.id] && S.srs[r.id].reps > 0).length;
      const left = newLeftToday();
      $('#fc-stats', v).innerHTML = `
        <div class="stat"><b>${due}</b><span>à revoir aujourd'hui</span></div>
        <div class="stat"><b>${Math.min(fresh, left)}</b><span>nouvelles du jour (${fresh} restantes)</span></div>
        <div class="stat"><b>${learned}</b><span>règles apprises sur ${rules.length}</span></div>`;
      $('#fc-go', v).disabled = due + Math.min(fresh, left) === 0;
      $('#fc-go', v).textContent = due + Math.min(fresh, left) === 0 ? 'Rien à revoir pour l’instant' : 'Commencer la séance';
    };
    v.innerHTML = `
      <div class="page-head"><h1>Flashcards</h1><p>Une carte par règle. Les cartes reviennent selon tes réponses : plus tu les connais, plus elles s'espacent.</p></div>
      <div class="panel">
        <h3 style="margin-bottom:10px">Chapitres</h3>
        ${chapterChips(fcSel, 'r')}
        <div class="stats" id="fc-stats"></div>
        <div class="row"><button class="btn primary" id="fc-go">Commencer la séance</button>
        <button class="btn" id="fc-all">Réviser tout le chapitre (sans attendre)</button></div>
      </div>`;
    bindChips(v, fcSel, render);
    render();
    $('#fc-go', v).addEventListener('click', () => startFlash(false));
    $('#fc-all', v).addEventListener('click', () => startFlash(true));
  }
  let FS = null;
  function startFlash(all) {
    const rules = allRules(fcSel);
    let queue;
    if (all) queue = shuffle(rules);
    else {
      const due = rules.filter(r => S.srs[r.id] && S.srs[r.id].due <= now()).sort((a, b) => S.srs[a.id].due - S.srs[b.id].due);
      const fresh = rules.filter(r => !S.srs[r.id]).slice(0, newLeftToday());
      queue = due.concat(fresh);
    }
    if (!queue.length) { toast('Aucune carte sélectionnée'); return; }
    FS = { queue: queue.map(r => r.id), total: queue.length, done: 0, chaps: fcSel.slice() };
    location.hash = '#flashcards-session';
  }
  function viewFlashSession(v) {
    if (!FS) { location.hash = '#flashcards'; return; }
    if (!FS.queue.length) return flashEnd(v);
    const id = FS.queue[0];
    const r = D.rules[id];
    const pct = Math.round((FS.done / FS.total) * 100);
    v.innerHTML = `
      <div class="card-stage">
        <div class="qhead"><span>Carte ${FS.done + 1} sur ${FS.total}</span><a href="#flashcards" class="small">Arrêter</a></div>
        <div class="progress"><i style="width:${pct}%"></i></div>
        <div id="fc-card"><div class="fcard front"><div class="ch-tag">${esc(r.chapitre)} · § ${esc(r.section)}</div><div class="q">${esc(r.intitule)}</div><p class="muted small">Essaie de formuler la règle avant de retourner la carte.</p></div></div>
        <div class="row" style="justify-content:center;margin-top:16px" id="fc-actions"><button class="btn primary" id="flip">Voir la réponse</button></div>
      </div>`;
    applyCardVars($('.fcard', v));
    $('#flip', v).addEventListener('click', () => {
      $('#fc-card', v).innerHTML = ruleCardHTML(r);
      applyCardVars($('#fc-card .fcard', v));
      $('#fc-actions', v).outerHTML = `<div class="rate">
        <button class="r1" data-g="1">À revoir<small>${nextLabel(id, 1)}</small></button>
        <button class="r2" data-g="2">Difficile<small>${nextLabel(id, 2)}</small></button>
        <button class="r3" data-g="3">Bien<small>${nextLabel(id, 3)}</small></button>
        <button class="r4" data-g="4">Facile<small>${nextLabel(id, 4)}</small></button></div>`;
      $$('.rate button', v).forEach(b => b.addEventListener('click', () => {
        const g = +b.dataset.g;
        const wasNew = !S.srs[id];
        rate(id, g);
        if (wasNew) { newLeftToday(); S.daily.newCount += 1; }
        FS.queue.shift();
        if (g === 1) { markWrong(id); FS.queue.splice(Math.min(3, FS.queue.length), 0, id); FS.total += 1; }
        else markRight(id);
        FS.done += 1;
        save(); updateBadge();
        viewFlashSession(v);
        window.scrollTo(0, 0);
      }));
    });
  }
  function flashEnd(v) {
    const one = FS.chaps.length === 1 && D.qcm[FS.chaps[0]];
    v.innerHTML = `<div class="card-stage"><div class="panel empty">
      <h2>Séance terminée</h2><p>${FS.done} cartes revues.</p>
      ${one ? `<p>Vérifie que c'est acquis avec un mini-QCM sur ${esc(FS.chaps[0])}.</p><div class="row" style="justify-content:center"><a class="btn primary" href="#qcm-mini-${FS.chaps[0]}">Lancer le mini-QCM</a><a class="btn" href="#flashcards">Plus tard</a></div>` : `<a class="btn primary" href="#flashcards">Retour</a>`}
    </div></div>`;
    FS = null;
  }

  /* =========================================================
     ONGLET RÉVISION EXPRESS
     ========================================================= */
  const XS = { ch: 'all', q: '', hide: {}, revealed: {} };
  function viewExpress(v) {
    const chs = activeChaps().filter(c => D.regles[c.id]);
    v.innerHTML = `
      <div class="page-head"><h1>Révision express</h1><p>Toutes les règles en un tableau. Clique sur un titre de colonne pour la masquer, puis sur chaque case pour te tester.</p></div>
      <div class="toolbar">
        <select class="sel" id="x-ch"><option value="all">Tous les chapitres</option>${chs.map(c => `<option value="${c.id}"${XS.ch === c.id ? ' selected' : ''}>${esc(c.id)} · ${esc(c.titre)}</option>`).join('')}</select>
        <input class="search" id="x-q" placeholder="Rechercher (ex. used to, never…)" value="${esc(XS.q)}">
        <button class="btn primary" id="x-run">Mode défilement</button>
      </div>
      <div class="xtable-wrap"><table class="xt"><thead><tr>
        <th data-col="r">Règle</th><th data-col="f">Forme</th><th data-col="e">Exemple</th><th data-col="p">Piège</th>
      </tr></thead><tbody id="x-body"></tbody></table></div>
      <p class="small muted" id="x-count"></p>`;
    const draw = () => {
      const q = norm(XS.q);
      const rules = allRules(XS.ch === 'all' ? null : [XS.ch]).filter(r => !q || norm([r.intitule, r.regle, r.express.forme, r.express.exemple, r.express.piege, r.declencheurs.join(' ')].join(' ')).includes(q));
      $$('th', v).forEach(th => { th.classList.toggle('hid', !!XS.hide[th.dataset.col]); th.title = XS.hide[th.dataset.col] ? 'Colonne masquée : clique pour l’afficher' : 'Clique pour masquer'; });
      const cell = (r, col, txt) => {
        const masked = XS.hide[col] && !XS.revealed[r.id + col];
        return `<td class="${col}${masked ? ' masked' : ''}" data-cell="${r.id + col}"><span>${esc(txt)}</span></td>`;
      };
      $('#x-body', v).innerHTML = rules.map(r => `<tr>
        <td class="r"><button class="linkbtn" data-rule="${r.id}" style="color:inherit;text-decoration:none;text-align:left">${esc(r.intitule)}</button></td>
        ${cell(r, 'f', r.express.forme)}${cell(r, 'e', r.express.exemple)}${cell(r, 'p', r.express.piege)}</tr>`).join('') || `<tr><td colspan="4" class="muted">Aucune règle ne correspond.</td></tr>`;
      $('#x-count', v).textContent = rules.length + ' règle' + (rules.length > 1 ? 's' : '');
      $$('[data-rule]', v).forEach(b => b.addEventListener('click', () => openRule(b.dataset.rule)));
      $$('td.masked', v).forEach(td => td.addEventListener('click', () => { XS.revealed[td.dataset.cell] = true; td.classList.remove('masked'); }));
    };
    $$('th', v).forEach(th => th.addEventListener('click', () => {
      if (th.dataset.col === 'r') return;
      XS.hide[th.dataset.col] = !XS.hide[th.dataset.col]; XS.revealed = {}; draw();
    }));
    $('#x-ch', v).addEventListener('change', e => { XS.ch = e.target.value; draw(); });
    $('#x-q', v).addEventListener('input', e => { XS.q = e.target.value; draw(); });
    $('#x-run', v).addEventListener('click', () => {
      const rules = allRules(XS.ch === 'all' ? null : [XS.ch]);
      XR = { list: shuffle(rules).map(r => r.id), i: 0, know: 0, ch: XS.ch };
      location.hash = '#express-defilement';
    });
    draw();
  }
  let XR = null;
  function viewExpressRun(v) {
    if (!XR) { location.hash = '#express'; return; }
    if (XR.i >= XR.list.length) {
      const one = XR.ch !== 'all' && D.qcm[XR.ch];
      v.innerHTML = `<div class="card-stage"><div class="panel empty"><h2>Révision terminée</h2>
        <p>Tu connaissais ${XR.know} règles sur ${XR.list.length}. Les autres sont dans Mes erreurs.</p>
        <div class="row" style="justify-content:center">${one ? `<a class="btn primary" href="#qcm-mini-${XR.ch}">Mini-QCM ${esc(XR.ch)}</a>` : ''}<a class="btn" href="#express">Retour au tableau</a></div></div></div>`;
      XR = null; return;
    }
    const r = D.rules[XR.list[XR.i]];
    v.innerHTML = `<div class="card-stage">
      <div class="qhead"><span>Règle ${XR.i + 1} sur ${XR.list.length}</span><a class="small" href="#express">Arrêter</a></div>
      <div class="progress"><i style="width:${Math.round(XR.i / XR.list.length * 100)}%"></i></div>
      <div class="fcard"><div class="ch-tag">${esc(r.chapitre)} · § ${esc(r.section)}</div><div class="q">${esc(r.intitule)}</div>
        <div id="x-ans" hidden>
          <div class="blk" style="--b-bg:#E6F0FB;--b-border:#3A6FD8"><div class="blk-label">Forme</div><p>${esc(r.express.forme)}</p></div>
          <div class="blk" style="--b-bg:#F3F3EF;--b-border:#8A8F98"><div class="blk-label">Exemple</div><p><i>${esc(r.express.exemple)}</i></p></div>
          <div class="blk" style="--b-bg:#FFF0DB;--b-border:#E0612B"><div class="blk-label">Piège</div><p>${esc(r.express.piege)}</p></div>
        </div></div>
      <div class="row" style="justify-content:center;margin-top:16px" id="x-act"><button class="btn primary" id="x-show">Afficher</button></div></div>`;
    applyCardVars($('.fcard', v));
    $('#x-show', v).addEventListener('click', () => {
      $('#x-ans', v).hidden = false;
      $('#x-act', v).innerHTML = `<button class="btn" id="x-no" style="color:var(--ko)">Je ne savais pas</button><button class="btn" id="x-yes" style="color:var(--ok)">Je savais</button>`;
      $('#x-no', v).addEventListener('click', () => { markWrong(r.id); save(); updateBadge(); XR.i++; viewExpressRun(v); });
      $('#x-yes', v).addEventListener('click', () => { markRight(r.id); save(); updateBadge(); XR.know++; XR.i++; viewExpressRun(v); });
    });
  }

  /* =========================================================
     ONGLET QCM
     ========================================================= */
  let qSel = null, QS = null, timerId = null;
  function viewQcmHome(v) {
    if (!qSel) qSel = activeChaps().filter(c => D.qcm[c.id]).map(c => c.id);
    const qchs = activeChaps().filter(c => D.qcm[c.id]);
    const totalQ = allQuestions().length;
    v.innerHTML = `
      <div class="page-head"><h1>Entraînement QCM</h1><p>Les questions jamais vues passent en premier, puis celles que tu as ratées. L'ordre des réponses change à chaque fois.</p></div>
      <div class="mode-grid">
        <div class="mode"><h3>Mini-QCM de chapitre</h3><p>10 à 15 questions sur un seul chapitre, pour vérifier que c'est acquis.</p>
          <select class="sel" id="m-ch">${qchs.map(c => `<option value="${c.id}">${esc(c.id)} · ${esc(c.titre)}</option>`).join('')}</select>
          <button class="btn primary" id="m-go">Lancer (12 questions)</button></div>
        <div class="mode"><h3>Mélange</h3><p>20 questions tirées dans les chapitres choisis ci-dessous.</p>
          <button class="btn primary" id="x-go">Lancer</button></div>
        <div class="mode"><h3>Examen façon DST</h3><p>50 questions sur tous les chapitres disponibles, note sur 20 à la fin.</p>
          <label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="e-timer"> Chronomètre</label>
          <label class="small" style="display:flex;gap:6px;align-items:center">Durée <input type="number" id="e-min" value="50" min="5" max="180" style="width:64px;border:1px solid var(--line);border-radius:6px;padding:3px 6px;background:var(--surface)"> min</label>
          <button class="btn accent" id="e-go">Commencer l'examen</button></div>
      </div>
      <div class="panel" style="margin-top:14px"><h3 style="margin-bottom:10px">Chapitres du mode Mélange</h3>${chapterChips(qSel, 'q')}
        <p class="small muted" style="margin:10px 0 0">${totalQ} questions disponibles au total.</p></div>`;
    bindChips(v, qSel);
    $('#m-go', v).addEventListener('click', () => { location.hash = '#qcm-mini-' + $('#m-ch', v).value; });
    $('#x-go', v).addEventListener('click', () => {
      if (!qSel.length) { toast('Choisis au moins un chapitre'); return; }
      startQuiz({ mode: 'Mélange', pool: allQuestions(qSel), n: 20 });
    });
    $('#e-go', v).addEventListener('click', () => {
      const t = $('#e-timer', v).checked ? Math.max(5, +$('#e-min', v).value || 50) : 0;
      startQuiz({ mode: 'Examen', pool: allQuestions(), n: 50, minutes: t, exam: true });
    });
  }
  function startMini(id) {
    if (!D.qcm[id]) { location.hash = '#qcm'; return; }
    startQuiz({ mode: 'Mini-QCM ' + id, pool: D.qcm[id], n: Math.min(12, D.qcm[id].length), chapter: id });
  }
  function startQuiz(o) {
    const qs = o.keepOrder ? o.pool.slice(0, o.n) : pickQuestions(o.pool, Math.min(o.n, o.pool.length));
    QS = { mode: o.mode, exam: !!o.exam, chapter: o.chapter, list: qs.map(q => ({ q, order: q.type === 'erreur' ? [0, 1, 2, 3] : shuffle([0, 1, 2, 3]) })), i: 0, answers: [], end: o.minutes ? now() + o.minutes * 60000 : 0 };
    if (location.hash === '#qcm-session') route(); else location.hash = '#qcm-session';
  }
  function stopTimer() { if (timerId) { clearInterval(timerId); timerId = null; } }
  function viewQuiz(v) {
    if (!QS) { location.hash = '#qcm'; return; }
    if (QS.i >= QS.list.length) return quizEnd(v);
    const { q, order } = QS.list[QS.i];
    const answered = QS.answers[QS.i];
    const L = i => 'ABCD'[i] + ')';
    let body = '';
    if (q.type === 'trou') {
      body = `<div class="fill"><input id="fill" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Ta réponse"><button class="btn primary" id="fill-ok">Valider</button></div>`;
    } else {
      body = `<div class="opts">${order.map((k, i) => `<button class="opt" data-k="${k}"><b>${L(i)}</b>&nbsp;${esc(q.options[k])}</button>`).join('')}</div>`;
    }
    const consigne = q.type === 'erreur' ? `<div class="consigne">Une seule partie de cette phrase contient une faute. Laquelle ?</div>` : q.type === 'trou' ? `<div class="consigne">Écris le mot ou la forme qui manque.</div>` : '';
    v.innerHTML = `<div class="qbox">
      <div class="qhead"><span>${esc(QS.mode)} · question ${QS.i + 1} sur ${QS.list.length}</span><span class="timer" id="timer"></span><a class="small" href="#qcm" id="q-stop">Arrêter</a></div>
      <div class="progress"><i style="width:${Math.round(QS.i / QS.list.length * 100)}%"></i></div>
      <div class="qcard"><div class="qtype">${TYPE_LABEL[q.type]} · ${esc(q.chapitre)}</div>${consigne}<div class="qtext"><b>${QS.i + 1}.</b> ${esc(q.enonce)}</div>${body}<div id="fb"></div></div>
    </div>`;
    if (QS.end) {
      stopTimer();
      const tick = () => {
        const left = QS && QS.end - now();
        const t = $('#timer');
        if (!QS || !t) { stopTimer(); return; }
        if (left <= 0) { stopTimer(); QS.i = QS.list.length; viewQuiz($('#view')); return; }
        const m = Math.floor(left / 60000), s = Math.floor(left / 1000) % 60;
        t.textContent = m + ':' + String(s).padStart(2, '0');
        t.classList.toggle('low', left < 60000);
      };
      tick(); timerId = setInterval(tick, 1000);
    }
    $('#q-stop', v).addEventListener('click', () => { stopTimer(); QS = null; });
    const finish = ok => {
      QS.answers[QS.i] = ok;
      recordAnswer(q, ok);
      const pos = k => order.indexOf(k);
      const hl = esc(q.phrase || '').replace(/\*\*(.+?)\*\*/g, '<mark>$1</mark>');
      const r = D.rules[q.regle];
      let head;
      if (q.type === 'trou') head = `Bonne réponse : <b>${esc(q.reponses[0])}</b>`;
      else if (q.type === 'erreur') head = `Partie fautive : <b>${L(pos(q.reponse))} ${esc(q.options[q.reponse])}</b>`;
      else head = `Bonne réponse : <b>${L(pos(q.reponse))} ${esc(q.options[q.reponse])}</b>`;
      const rows = [['Ce qu\'il fallait repérer', q.reperer], ['La règle', q.regle_courte], ['Traduction', q.traduction]].filter(x => x[1]);
      const others = q.type === 'qcm' && q.pourquoi ? order.filter(k => k !== q.reponse).map(k => `<li><b>${L(pos(k))} ${esc(q.options[k])}</b> : ${esc(q.pourquoi[q.options[k]] || '')}</li>`).join('') : '';
      $('#fb', v).innerHTML = `<div class="corr-box ${ok ? 'good' : 'bad'}">
        <div class="verdict"><span class="vd">${ok ? 'Juste' : 'Faux'}</span> ${head}</div>
        ${hl ? `<div class="phrase">${q.type === 'erreur' ? '<span class="tag-corr">Phrase corrigée</span> ' : ''}${hl}</div>` : ''}
        <dl class="corr-grid">${rows.map(x => `<dt>${esc(x[0])}</dt><dd>${esc(x[1])}</dd>`).join('')}</dl>
        ${others ? `<div class="why-title">Pourquoi pas les autres</div><ul class="why">${others}</ul>` : ''}
        <div class="row corr-foot"><button class="linkbtn" id="see-rule">Revoir la règle : Ch. ${esc(String(q.chapitre).slice(1))} · ${esc(r ? r.intitule : '')}</button><span class="spacer"></span><button class="btn primary" id="next">${QS.i + 1 < QS.list.length ? 'Question suivante' : 'Voir le résultat'}</button></div></div>`;
      $('#see-rule', v).addEventListener('click', () => openRule(q.regle));
      $('#next', v).addEventListener('click', () => { QS.i++; viewQuiz(v); window.scrollTo(0, 0); });
      $('#next', v).focus();
    };
    if (answered !== undefined) return;
    if (q.type === 'trou') {
      const inp = $('#fill', v);
      const go = () => {
        if (!inp.value.trim()) return;
        const ok = q.reponses.some(r => norm(r) === norm(inp.value));
        inp.disabled = true; $('#fill-ok', v).disabled = true;
        inp.classList.add(ok ? 'good' : 'bad');
        finish(ok);
      };
      $('#fill-ok', v).addEventListener('click', go);
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
      inp.focus();
    } else {
      $$('.opt', v).forEach(b => b.addEventListener('click', () => {
        const k = +b.dataset.k;
        const ok = k === q.reponse;
        $$('.opt', v).forEach(x => { x.disabled = true; if (+x.dataset.k === q.reponse) x.classList.add('good'); });
        if (!ok) b.classList.add('bad');
        finish(ok);
      }));
    }
  }
  function quizEnd(v) {
    stopTimer();
    const n = QS.list.length;
    const ok = QS.answers.filter(Boolean).length;
    const note = n ? ok / n * 20 : 0;
    const wrong = QS.list.filter((x, i) => QS.answers[i] === false).map(x => x.q);
    const unanswered = QS.list.filter((x, i) => QS.answers[i] === undefined).length;
    const ch = QS.chapter;
    v.innerHTML = `<div class="qbox"><div class="panel center">
      <div class="small muted">${esc(QS.mode)}</div>
      <div class="score">${fmtNote(note)} <small>sur 20</small></div>
      <p>${ok} bonnes réponses sur ${n}${unanswered ? ` · ${unanswered} sans réponse (temps écoulé)` : ''}</p>
      <div class="row" style="justify-content:center">
        ${wrong.length ? `<button class="btn primary" id="redo">Refaire les ${wrong.length} ratées</button>` : ''}
        ${ch ? `<a class="btn" href="#qcm-mini-${ch}">Nouveau mini-QCM</a>` : ''}
        <a class="btn" href="#qcm">Retour</a></div></div>
      ${wrong.length ? `<h3 style="margin:22px 0 8px">À revoir</h3><div class="recap">${wrong.map(q => `<div class="it ko"><div>${esc(q.enonce)}</div><div class="small" style="margin-top:4px"><b>${esc(q.type === 'trou' ? q.reponses[0] : q.options[q.reponse])}</b> — ${esc(q.explication)} <button class="linkbtn" data-rule="${q.regle}">Voir la règle</button></div></div>`).join('')}</div>` : ''}
    </div>`;
    $$('[data-rule]', v).forEach(b => b.addEventListener('click', () => openRule(b.dataset.rule)));
    const redo = $('#redo', v);
    if (redo) redo.addEventListener('click', () => startQuiz({ mode: 'Questions ratées', pool: wrong, n: wrong.length }));
    QS = null;
  }

  /* =========================================================
     ONGLET MES ERREURS
     ========================================================= */
  function viewErreurs(v) {
    const ids = Object.keys(S.err).filter(id => D.rules[id]);
    const byCh = {};
    ids.forEach(id => { const c = D.rules[id].chapitre; (byCh[c] = byCh[c] || []).push(id); });
    const stats = activeChaps().filter(c => D.qcm[c.id]).map(c => {
      const qs = D.qcm[c.id];
      let seen = 0, okc = 0;
      qs.forEach(q => { const h = S.q[q.id]; if (h) { seen += h.seen; okc += h.ok; } });
      return { c, seen, rate: seen ? okc / seen : null };
    });
    v.innerHTML = `
      <div class="page-head"><h1>Mes erreurs</h1><p>Tout ce que tu as raté, dans tous les onglets. Une règle sort de la liste après 3 bonnes réponses d'affilée.</p></div>
      ${ids.length ? `
        <div class="row" style="margin-bottom:16px"><button class="btn primary" id="e-all">Reprendre mes erreurs (${ids.length} règle${ids.length > 1 ? 's' : ''})</button></div>
        ${Object.keys(byCh).sort().map(c => `<div class="part"><div class="part-title">${esc(c)} · ${esc(chap(c).titre)}</div>
          ${byCh[c].sort((a, b) => S.err[b].count - S.err[a].count).map(id => `<div class="err-row">
            <span class="n">${S.err[id].count}</span>
            <span class="t"><button class="linkbtn" data-rule="${id}" style="color:inherit;text-decoration:none;text-align:left;font-weight:600">${esc(D.rules[id].intitule)}</button>
            <div class="small muted">Bonnes réponses d'affilée : <span class="dots">${[0, 1, 2].map(i => `<i class="${i < S.err[id].streak ? 'on' : ''}"></i>`).join('')}</span></div></span>
            <button class="btn small" data-redo="${id}">Reprendre</button></div>`).join('')}</div>`).join('')}`
      : `<div class="panel empty"><h2>Aucune erreur en cours</h2><p>Tes erreurs de QCM, de flashcards et de révision express apparaîtront ici.</p></div>`}
      <h2 style="margin:28px 0 10px">Taux de réussite par chapitre</h2>
      <div class="panel">${stats.map(s => `<div class="set-row"><span class="lbl">${esc(s.c.id)} · ${esc(s.c.titre)}</span>
        <span style="width:40%"><div class="bar"><i style="width:${s.rate == null ? 0 : Math.round(s.rate * 100)}%"></i></div></span>
        <span class="small muted" style="width:110px;text-align:right">${s.rate == null ? 'pas encore' : Math.round(s.rate * 100) + ' % (' + s.seen + ' rép.)'}</span></div>`).join('')}</div>`;
    $$('[data-rule]', v).forEach(b => b.addEventListener('click', () => openRule(b.dataset.rule)));
    const redoRules = list => {
      // Les questions ratées reviennent telles quelles (même format) ;
      // on complète uniquement avec des QCM à choix, jamais avec des phrases à trou.
      const missed = new Set(list.flatMap(id => (S.err[id] && S.err[id].missed) || []));
      const all = allQuestions().filter(q => list.includes(q.regle));
      const first = shuffle(all.filter(q => missed.has(q.id)));
      const extra = pickQuestions(all.filter(q => !missed.has(q.id) && q.type !== 'trou'), 15);
      const pool = first.concat(extra).slice(0, Math.max(15, first.length));
      if (!pool.length) { openRule(list[0]); return; }
      startQuiz({ mode: 'Reprise des erreurs', pool, n: pool.length, keepOrder: true });
    };
    const all = $('#e-all', v);
    if (all) all.addEventListener('click', () => redoRules(ids));
    $$('[data-redo]', v).forEach(b => b.addEventListener('click', () => redoRules([b.dataset.redo])));
  }

  /* =========================================================
     ONGLET RÉGLAGES (personnalisation)
     ========================================================= */
  function viewReglages(v) {
    const st = S.settings;
    const sample = allRules()[13] || allRules()[0];
    v.innerHTML = `
      <div class="page-head"><h1>Personnalisation</h1><p>Règle l'apparence des flashcards à ta façon. L'aperçu se met à jour en direct.</p></div>
      <div class="set-grid">
        <div>
          <div class="panel">
            <h3 style="margin-bottom:8px">Thèmes prêts</h3>
            <div class="chips">${Object.keys(PRESETS).map(p => `<button class="chip" data-preset="${esc(p)}">${esc(p)}</button>`).join('')}</div>
          </div>
          <div class="panel">
            <h3 style="margin-bottom:4px">Blocs de la carte</h3>
            <p class="small muted" style="margin:0 0 6px">Fond · bordure · replié à l'ouverture · masqué · ordre</p>
            <div id="blocks"></div>
          </div>
          <div class="panel">
            <h3 style="margin-bottom:4px">Carte et application</h3>
            <div class="field"><label for="s-cbg">Fond de carte</label><input type="color" id="s-cbg" value="${st.cardBg}"></div>
            <div class="field"><label for="s-fs">Taille du texte</label><input type="range" id="s-fs" min="13" max="22" value="${st.fontSize}"><span class="small" id="s-fsv">${st.fontSize} px</span></div>
            <div class="field"><label for="s-th">Thème de l'application</label><select class="sel" id="s-th"><option value="light"${st.theme === 'light' ? ' selected' : ''}>Clair</option><option value="dark"${st.theme === 'dark' ? ' selected' : ''}>Sombre</option></select></div>
            <div class="field"><label for="s-np">Nouvelles cartes par jour</label><input type="number" id="s-np" min="1" max="200" value="${st.newPerDay}"></div>
          </div>
          <div class="panel">
            <h3 style="margin-bottom:8px">Ma progression</h3>
            <p class="small muted" style="margin:0 0 10px">Ta progression est enregistrée sur cet appareil. Exporte-la pour la transférer sur un autre.</p>
            <div class="row">
              <button class="btn small" id="s-exp">Exporter</button>
              <label class="btn small" style="cursor:pointer">Importer<input type="file" id="s-imp" accept="application/json" hidden></label>
              <span class="spacer"></span>
              <button class="btn small" id="s-reset-look">Réinitialiser l'apparence</button>
              <button class="btn small" id="s-reset-all" style="color:var(--ko)">Effacer la progression</button>
            </div>
          </div>
        </div>
        <div class="preview-sticky"><div class="small muted" style="margin-bottom:6px">Aperçu</div><div id="preview"></div></div>
      </div>`;
    const preview = () => {
      $('#preview', v).innerHTML = sample ? ruleCardHTML(sample, { noFiche: true }) : '';
      const c = $('#preview .fcard', v); if (c) applyCardVars(c);
    };
    const drawBlocks = () => {
      $('#blocks', v).innerHTML = st.blocks.map((b, i) => `<div class="set-row" data-i="${i}">
        <span class="lbl">${esc(b.label)}</span>
        <input type="color" data-f="bg" value="${b.bg}" title="Fond">
        <input type="color" data-f="border" value="${b.border}" title="Bordure et titre">
        <label class="tg"><input type="checkbox" data-f="collapsed"${b.collapsed ? ' checked' : ''}>replié</label>
        <label class="tg"><input type="checkbox" data-f="hidden"${b.hidden ? ' checked' : ''}>masqué</label>
        <button class="icon-btn" data-mv="-1"${i === 0 ? ' disabled' : ''} aria-label="Monter">↑</button>
        <button class="icon-btn" data-mv="1"${i === st.blocks.length - 1 ? ' disabled' : ''} aria-label="Descendre">↓</button>
      </div>`).join('');
      $$('#blocks .set-row', v).forEach(row => {
        const b = st.blocks[+row.dataset.i];
        $$('input[type=color]', row).forEach(inp => inp.addEventListener('input', () => { b[inp.dataset.f] = inp.value; save(); preview(); }));
        $$('input[type=checkbox]', row).forEach(inp => inp.addEventListener('change', () => { b[inp.dataset.f] = inp.checked; save(); preview(); }));
        $$('[data-mv]', row).forEach(btn => btn.addEventListener('click', () => {
          const i = +row.dataset.i, j = i + (+btn.dataset.mv);
          [st.blocks[i], st.blocks[j]] = [st.blocks[j], st.blocks[i]];
          save(); drawBlocks(); preview();
        }));
      });
    };
    drawBlocks(); preview();
    $$('[data-preset]', v).forEach(b => b.addEventListener('click', () => {
      const p = PRESETS[b.dataset.preset];
      st.cardBg = p.cardBg;
      st.blocks.forEach(bl => {
        const d = DEFAULT_BLOCKS.find(x => x.key === bl.key);
        const c = p.colors[bl.key];
        bl.bg = c ? c[0] : d.bg; bl.border = c ? c[1] : d.border;
      });
      save(); viewReglages(v); toast('Thème « ' + b.dataset.preset + ' » appliqué');
    }));
    $('#s-cbg', v).addEventListener('input', e => { st.cardBg = e.target.value; save(); preview(); });
    $('#s-fs', v).addEventListener('input', e => { st.fontSize = +e.target.value; $('#s-fsv', v).textContent = st.fontSize + ' px'; save(); preview(); });
    $('#s-th', v).addEventListener('change', e => { st.theme = e.target.value; save(); applyTheme(); });
    $('#s-np', v).addEventListener('change', e => { st.newPerDay = Math.max(1, Math.min(200, +e.target.value || 20)); save(); });
    $('#s-exp', v).addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'progression-grammaire-' + today() + '.json';
      document.body.appendChild(a); a.click(); a.remove();
    });
    $('#s-imp', v).addEventListener('change', e => {
      const f = e.target.files[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        try {
          const x = JSON.parse(rd.result);
          if (!x || typeof x !== 'object' || !x.settings) throw new Error();
          localStorage.setItem(KEY, JSON.stringify(x)); S = load(); applyTheme(); updateBadge(); viewReglages(v); toast('Progression importée');
        } catch (err) { toast('Fichier non reconnu'); }
      };
      rd.readAsText(f);
    });
    $('#s-reset-look', v).addEventListener('click', () => { S.settings = defaultSettings(); save(); applyTheme(); viewReglages(v); toast('Apparence réinitialisée'); });
    $('#s-reset-all', v).addEventListener('click', () => {
      if (!$('#s-reset-all', v).dataset.confirm) { $('#s-reset-all', v).dataset.confirm = '1'; $('#s-reset-all', v).textContent = 'Confirmer l’effacement'; return; }
      S.srs = {}; S.q = {}; S.err = {}; S.daily = {}; save(); updateBadge(); viewReglages(v); toast('Progression effacée');
    });
  }

  /* ---------- Thème et routeur ---------- */
  function applyTheme() { document.documentElement.dataset.theme = S.settings.theme === 'dark' ? 'dark' : 'light'; }
  function route() {
    const v = $('#view');
    if (!D.ready) return;
    closeModal();
    if (location.hash !== '#qcm-session') stopTimer();
    const parts = (location.hash.replace(/^#\/?/, '') || 'fiches').split(/[-\/]/);
    const tab = parts[0];
    $$('.nav a').forEach(a => a.classList.toggle('active', a.dataset.tab === (tab === 'fiche' ? 'fiches' : tab)));
    window.scrollTo(0, 0);
    switch (tab) {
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

  document.addEventListener('DOMContentLoaded', async () => {
    applyTheme();
    $('#modal-close').addEventListener('click', closeModal);
    $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
    try { await loadData(); }
    catch (e) { $('#view').innerHTML = `<div class="panel">Impossible de charger les données (${esc(e.message)}).</div>`; return; }
    updateBadge();
    window.addEventListener('hashchange', route);
    route();
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) { /* ignoré */ }
    }
  });
})();
