/* NIMÉKU — nonton anime dari YouTube Muse Indonesia, tanpa akun.
   Satu katalog = satu season. Navigasi utama pakai route: #/ , #/daftar , #/favorit */
(function () {
  'use strict';
  var DATA = window.MUSE_CATALOG || { anime: [], channel: {} };
  var ANIME = DATA.anime || [];
  var CHANNEL = DATA.channel || {};
  var app = document.getElementById('app');
  var toastEl = document.getElementById('toast');

  var IC = {
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5-13-7.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1.2"/><rect x="14" y="4" width="4" height="16" rx="1.2"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.5S3.5 15.4 3.5 9.6A4.6 4.6 0 0 1 12 6a4.6 4.6 0 0 1 8.5 3.6c0 5.8-8.5 10.9-8.5 10.9z"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5l2.9 6.2 6.8.8-5 4.7 1.3 6.7L12 17.5 6 20.9l1.3-6.7-5-4.7 6.8-.8z"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.8-3.8"/></svg>',
    prev: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 5h2.5v14H6zM20 5.5v13L9.5 12z"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M15.5 5H18v14h-2.5zM4 5.5v13L14.5 12z"/></svg>',
    expand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 12.5l5 5L19.5 7"/></svg>',
    chevR: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>'
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function thumb(vid, q) { return 'https://i.ytimg.com/vi/' + vid + '/' + (q || 'hqdefault') + '.jpg'; }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function cleanTitle(t) {
    return String(t || '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu, '').replace(/\s+/g, ' ').trim();
  }
  function initials(title) {
    return title.split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase();
  }

  var toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }

  /* favorit & riwayat: tersimpan di browser, tanpa akun */
  function loadJSON(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; }
    catch (e) { return fallback; }
  }
  function saveJSON(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }
  function getFavs() { return loadJSON('nimeku:favs', []); }
  function isFav(id) { return getFavs().indexOf(id) >= 0; }
  function toggleFav(id) {
    var favs = getFavs(), i = favs.indexOf(id);
    if (i >= 0) { favs.splice(i, 1); toast('Dihapus dari favorit'); }
    else { favs.unshift(id); toast('Ditambahkan ke favorit'); }
    saveJSON('nimeku:favs', favs);
    return i < 0;
  }
  function bindFavButtons(root) {
    $$('[data-fav]', root).forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        var on = toggleFav(btn.getAttribute('data-fav'));
        btn.classList.toggle('on', on);
        btn.setAttribute('aria-pressed', String(on));
      });
    });
  }
  function getHistory() { return loadJSON('nimeku:history', []); }
  function pushHistory(entry) {
    var prev = null;
    getHistory().forEach(function (x) { if (x.animeId === entry.animeId && x.videoId === entry.videoId) prev = x; });
    entry.progress = prev ? (prev.progress || 0) : 0;
    entry.at = Date.now();
    var h = getHistory().filter(function (x) { return !(x.animeId === entry.animeId && x.videoId === entry.videoId); });
    h.unshift(entry);
    saveJSON('nimeku:history', h.slice(0, 24));
    return entry;
  }
  function setProgress(animeId, videoId, ratio) {
    var h = getHistory();
    for (var i = 0; i < h.length; i++) {
      if (h[i].animeId === animeId && h[i].videoId === videoId) { h[i].progress = ratio; h[i].at = Date.now(); break; }
    }
    saveJSON('nimeku:history', h);
  }
  function watchedSet() {
    var s = {};
    getHistory().forEach(function (h) { s[h.videoId] = h; });
    return s;
  }

  /* tema: default gelap */
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    var btn = document.getElementById('themeBtn');
    if (btn) btn.innerHTML = t === 'light' ? IC.moon : IC.sun;
    saveJSON('nimeku:theme', t);
  }
  applyTheme(loadJSON('nimeku:theme', 'dark') || 'dark');
  document.getElementById('themeBtn').addEventListener('click', function () {
    var cur = document.documentElement.getAttribute('data-theme');
    applyTheme(cur === 'light' ? 'dark' : 'light');
  });

  /* pencarian dari header */
  var headForm = document.getElementById('headSearch');
  if (headForm) headForm.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var v = document.getElementById('headSearchInput').value.trim();
    location.hash = '#/daftar' + (v ? '?q=' + encodeURIComponent(v) : '');
  });

  /* model: satu entri katalog = satu season */
  function findEntry(id) {
    for (var i = 0; i < ANIME.length; i++) if (ANIME[i].id === id) return ANIME[i];
    return null;
  }
  function getSource(entry, srcId) {
    for (var i = 0; i < entry.sources.length; i++) if (entry.sources[i].id === srcId) return entry.sources[i];
    return entry.sources[0];
  }
  function defaultSource(entry) { return getSource(entry, 'sub'); }
  function firstEp(source) {
    return source.episodes.filter(function (e) { return !e.bonus; })[0] || source.episodes[0];
  }
  function countEps(source) { return source.episodes.filter(function (e) { return !e.bonus; }).length; }
  function siblingsOf(entry) {
    return ANIME.filter(function (a) { return a.seriesId === entry.seriesId; })
      .sort(function (a, b) { return a.seasonNum - b.seasonNum; });
  }
  function watchHash(entryId, srcId, videoId) {
    return '#/watch/' + encodeURIComponent(entryId) + '?src=' + encodeURIComponent(srcId) + '&v=' + encodeURIComponent(videoId);
  }
  function epLabel(ep, idx) {
    if (ep.bonus) return 'Semua Episode';
    if (ep.title && ep.title.indexOf('OVA') >= 0) return 'OVA';
    return 'Episode ' + (ep.n != null ? ep.n : idx + 1);
  }
  function versionsText(entry) {
    return entry.sources.map(function (s) { return s.shortLabel; }).join(' · ');
  }

  /* kartu poster */
  function cardHTML(a) {
    var src = defaultSource(a);
    var ep = firstEp(src);
    var fav = isFav(a.id);
    return '<article class="p-card">' +
      '<div class="p-poster">' +
        '<span class="p-fallback">' + esc(initials(a.baseTitle)) + '</span>' +
        '<a class="poster-link" style="position:absolute;inset:0;z-index:1" href="#/anime/' + encodeURIComponent(a.id) + '" aria-label="' + esc(a.title) + '">' +
          (a.posterVideoId ? '<img loading="lazy" alt="" src="' + thumb(a.posterVideoId) + '" onerror="this.remove()">' : '') +
        '</a>' +
        '<span class="p-badge rate">' + IC.star + Number(a.rating).toFixed(1) + '</span>' +
        '<span class="p-badge eps">' + a.episodeCount + ' Eps</span>' +
        (ep ? '<a class="p-play" href="' + esc(watchHash(a.id, src.id, ep.videoId)) + '" aria-label="Putar ' + esc(a.title) + '">' + IC.play + '</a>' : '') +
      '</div>' +
      '<div class="p-body">' +
        '<a class="p-title" href="#/anime/' + encodeURIComponent(a.id) + '">' + esc(a.title) + '</a>' +
        '<div class="p-meta">' + esc(a.year) + ' · ' + esc(versionsText(a)) + '</div>' +
        '<div class="p-foot"><span class="p-ver">' + esc(a.seasonLabel) + '</span>' +
          '<button type="button" class="fav-btn' + (fav ? ' on' : '') + '" data-fav="' + esc(a.id) + '" aria-pressed="' + fav + '" aria-label="Favoritkan ' + esc(a.title) + '">' + IC.heart + '</button>' +
        '</div>' +
      '</div></article>';
  }

  function footerHTML() {
    return '<footer><p>Video diambil dari kanal YouTube ' +
      '<a href="' + esc(CHANNEL.url || 'https://www.youtube.com/@MuseIndonesia') + '" target="_blank" rel="noopener">Muse Indonesia</a>. ' +
      'Situs ini tidak menyimpan video. Riwayat dan favorit hanya ada di browser ini.</p></footer>';
  }

  /* routing */
  function parseHash() {
    var h = (location.hash || '#/').replace(/^#\/?/, '');
    var parts = h.split('?');
    var path = parts[0].split('/').filter(Boolean);
    var q = {};
    if (parts[1]) parts[1].split('&').forEach(function (kv) {
      var a = kv.split('=');
      try { q[decodeURIComponent(a[0])] = decodeURIComponent(a.slice(1).join('=') || ''); } catch (e) { q[a[0]] = a[1] || ''; }
    });
    return { path: path, q: q };
  }

  var ytPlayer = null, progressTimer = null, countdownTimer = null, ytApiPromise = null;
  var keyHandler = null, isPlaying = false;
  var daftarState = { q: '', genre: 'Semua', sort: 'order' };

  function cleanupWatch() {
    if (progressTimer) { clearInterval(progressTimer); progressTimer = null; }
    if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
    if (keyHandler) { document.removeEventListener('keydown', keyHandler); keyHandler = null; }
    if (ytPlayer) { try { ytPlayer.destroy(); } catch (e) {} ytPlayer = null; }
    isPlaying = false;
    document.documentElement.classList.remove('lights-off');
  }
  function setActiveNav(name) {
    $$('[data-nav]').forEach(function (el) { el.classList.toggle('on', el.getAttribute('data-nav') === name); });
  }
  function render() {
    cleanupWatch();
    var r = parseHash();
    if (!r.path.length) { renderHome(); setActiveNav('home'); }
    else if (r.path[0] === 'daftar') { renderDaftar(r.q); setActiveNav('daftar'); }
    else if (r.path[0] === 'favorit') { renderFavorites(); setActiveNav('favorit'); }
    else if (r.path[0] === 'anime' && r.path[1]) { renderDetail(r.path[1], r.q); setActiveNav('daftar'); }
    else if (r.path[0] === 'watch' && r.path[1]) { renderWatch(r.path[1], r.q); setActiveNav('daftar'); }
    else { location.hash = '#/'; return; }
  }
  window.addEventListener('hashchange', render);

  function filterEntries(state) {
    var list = ANIME.filter(function (a) {
      var okG = state.genre === 'Semua' || a.genres.indexOf(state.genre) >= 0;
      var hay = (a.title + ' ' + a.baseTitle + ' ' + a.alt + ' ' + a.genres.join(' ')).toLowerCase();
      return okG && hay.indexOf(state.q.toLowerCase()) >= 0;
    });
    if (state.sort === 'rating') list.sort(function (x, y) { return y.rating - x.rating; });
    else if (state.sort === 'title') list.sort(function (x, y) { return x.title.localeCompare(y.title); });
    else if (state.sort === 'year') list.sort(function (x, y) { return y.year - x.year; });
    else list.sort(function (x, y) { return x.order - y.order; });
    return list;
  }
  function allGenres() {
    var gs = ['Semua'];
    ANIME.forEach(function (a) { a.genres.forEach(function (g) { if (gs.indexOf(g) < 0) gs.push(g); }); });
    return gs;
  }

  /* ================= BERANDA ================= */
  function renderHome() {
    document.title = 'NIMÉKU — Nonton Anime Sub Indo & Dub Indo';
    var featured = findEntry('attack-on-titan-season-1') || ANIME[0];
    var fSrc = featured ? defaultSource(featured) : null;
    var fEp = fSrc ? firstEp(fSrc) : null;
    var hist = getHistory();

    var hero = featured && fEp
      ? '<section class="billboard">' +
          '<img class="back" alt="" src="' + thumb(featured.posterVideoId, 'maxresdefault') + '" onerror="if(!this.dataset.f){this.dataset.f=1;this.src=\'' + thumb(featured.posterVideoId) + '\'}else{this.remove()}">' +
          '<div class="bb-shade"></div>' +
          '<div class="bb-content">' +
            '<div class="bb-badges">' +
              '<span class="bb-badge">' + IC.star + Number(featured.rating).toFixed(1) + '</span>' +
              '<span class="bb-badge">' + esc(featured.year) + '</span>' +
              '<span class="bb-badge">' + featured.episodeCount + ' episode</span>' +
            '</div>' +
            '<h1>' + esc(featured.title) + '</h1>' +
            '<p class="bb-desc">' + esc(featured.synopsis) + '</p>' +
            '<div class="bb-actions">' +
              '<a class="btn btn-primary" href="' + esc(watchHash(featured.id, fSrc.id, fEp.videoId)) + '">' + IC.play + 'Putar</a>' +
              '<a class="btn btn-glass" href="#/anime/' + encodeURIComponent(featured.id) + '">Lihat episode</a>' +
            '</div>' +
          '</div></section>'
      : '';

    var cont = '';
    if (hist.length) {
      cont = '<section class="block"><div class="sec-head"><h2>Lanjutkan menonton</h2></div>' +
        '<div class="cont-row">' + hist.slice(0, 10).map(function (h) {
          var pct = Math.round((h.progress || 0) * 100);
          return '<a class="cont-card" href="' + esc(watchHash(h.animeId, h.srcId, h.videoId)) + '">' +
            '<img loading="lazy" src="' + thumb(h.videoId, 'mqdefault') + '" alt="" onerror="this.style.visibility=\'hidden\'">' +
            '<div class="cont-body"><b>' + esc(h.animeTitle) + '</b><span>' + esc(h.epTitle) + '</span>' +
            (pct > 2 && pct < 98 ? '<div class="progress"><i style="width:' + pct + '%"></i></div>' : '') +
            '</div></a>';
        }).join('') + '</div></section>';
    }

    var preview = ANIME.slice().sort(function (a, b) { return a.order - b.order; }).slice(0, 12);
    var pop = '<section class="block"><div class="sec-head"><h2>Populer</h2><span class="spacer"></span>' +
      '<a class="sec-link" href="#/daftar">Lihat semua ' + IC.chevR + '</a></div>' +
      '<div class="poster-grid">' + preview.map(cardHTML).join('') + '</div></section>';

    app.innerHTML = hero + cont + pop + footerHTML();
    bindFavButtons(app);
  }

  /* ================= DAFTAR ANIME ================= */
  function renderDaftar(q) {
    document.title = 'Daftar Anime — NIMÉKU';
    if (q && q.q != null) daftarState.q = q.q;
    var gs = allGenres();
    app.innerHTML =
      '<section class="block" style="margin-top:26px"><div class="sec-head"><h2>Daftar anime</h2>' +
      '<span class="sub">Satu season, satu judul</span></div>' +
      '<div class="toolbar">' +
        '<label class="field">' + IC.search + '<input id="searchInput" type="search" placeholder="Cari anime" value="' + esc(daftarState.q) + '" aria-label="Cari anime"></label>' +
        '<label class="field select"><select id="genreSel" aria-label="Genre">' +
          gs.map(function (g) { return '<option value="' + esc(g) + '"' + (daftarState.genre === g ? ' selected' : '') + '>' + esc(g) + '</option>'; }).join('') +
        '</select></label>' +
        '<label class="field select"><select id="sortSel" aria-label="Urutkan">' +
          '<option value="order"' + (daftarState.sort === 'order' ? ' selected' : '') + '>Urutan</option>' +
          '<option value="title"' + (daftarState.sort === 'title' ? ' selected' : '') + '>Judul A-Z</option>' +
          '<option value="rating"' + (daftarState.sort === 'rating' ? ' selected' : '') + '>Rating</option>' +
          '<option value="year"' + (daftarState.sort === 'year' ? ' selected' : '') + '>Tahun</option>' +
        '</select></label>' +
        '<span class="count" id="resultCount"></span>' +
      '</div>' +
      '<div class="poster-grid" id="catalogGrid"></div>' +
      '<div class="empty hidden" id="catalogEmpty"><p>Tidak ditemukan.</p></div>' +
      '</section>' + footerHTML();

    function apply() {
      var list = filterEntries(daftarState);
      var grid = document.getElementById('catalogGrid');
      if (grid) grid.innerHTML = list.map(cardHTML).join('');
      var empty = document.getElementById('catalogEmpty');
      if (empty) empty.classList.toggle('hidden', list.length > 0);
      var count = document.getElementById('resultCount');
      if (count) count.textContent = list.length + ' dari ' + ANIME.length + ' judul';
      if (grid) bindFavButtons(grid);
    }
    var sIn = document.getElementById('searchInput');
    if (sIn) sIn.addEventListener('input', function () { daftarState.q = sIn.value; apply(); });
    var gSel = document.getElementById('genreSel');
    if (gSel) gSel.addEventListener('change', function () { daftarState.genre = gSel.value; apply(); });
    var sSel = document.getElementById('sortSel');
    if (sSel) sSel.addEventListener('change', function () { daftarState.sort = sSel.value; apply(); });
    apply();
  }

  /* ================= FAVORIT ================= */
  function renderFavorites() {
    document.title = 'Favorit — NIMÉKU';
    var favs = getFavs().map(findEntry).filter(Boolean);
    app.innerHTML =
      '<section class="block" style="margin-top:26px"><div class="sec-head"><h2>Favorit</h2>' +
      '<span class="sub">' + favs.length + ' judul</span></div>' +
      (favs.length
        ? '<div class="poster-grid">' + favs.map(cardHTML).join('') + '</div>'
        : '<div class="empty"><p>Belum ada anime di favorit.</p><a class="btn btn-primary" href="#/daftar">Lihat daftar anime</a></div>') +
      '</section>' + footerHTML();
    bindFavButtons(app);
    $$('[data-fav]', app).forEach(function (btn) {
      btn.addEventListener('click', function () { setTimeout(renderFavorites, 40); });
    });
  }

  /* ================= DETAIL (satu season) ================= */
  function renderDetail(id, q) {
    var a = findEntry(id);
    if (!a) {
      app.innerHTML = '<div class="empty" style="margin-top:28px"><p>Anime tidak ditemukan.</p><a class="btn" href="#/daftar">Lihat daftar anime</a></div>';
      return;
    }
    document.title = a.title + ' — NIMÉKU';
    var src = getSource(a, q.src || '');
    var ep1 = firstEp(src);
    var watched = watchedSet();
    var sibs = siblingsOf(a);

    var crumbs = '<nav class="crumbs" aria-label="Jejak navigasi"><a href="#/">Beranda</a><span class="sep">/</span><a href="#/daftar">Daftar Anime</a><span class="sep">/</span><span>' + esc(a.title) + '</span></nav>';

    var versionTabs = '';
    if (a.sources.length > 1) {
      versionTabs = '<div class="pick-label">Versi</div><div class="tabs">' + a.sources.map(function (s2) {
        return '<a class="tab' + (s2.id === src.id ? ' active' : '') + '" href="#/anime/' + encodeURIComponent(a.id) + '?src=' + encodeURIComponent(s2.id) + '">' + esc(s2.label) + '</a>';
      }).join('') + '</div>';
    }

    var sibHTML = '';
    if (sibs.length > 1) {
      sibHTML = '<div class="pick-label">Season lain</div><div class="sib-row">' + sibs.map(function (s) {
        var cur = s.id === a.id;
        return '<a class="sib-card' + (cur ? ' current' : '') + '" href="#/anime/' + encodeURIComponent(s.id) + '">' +
          '<span class="sib-poster"><span class="p-fallback" style="position:absolute;inset:0;display:grid;place-items:center;color:#7c8595;font-weight:800;background:var(--card-hi)">' + esc(initials(s.baseTitle)) + '</span>' +
          (s.posterVideoId ? '<img loading="lazy" alt="" src="' + thumb(s.posterVideoId) + '" onerror="this.remove()">' : '') + '</span>' +
          '<span>' + esc(s.seasonLabel) + '</span></a>';
      }).join('') + '</div>';
    }

    var epsHTML = '<div class="ep-list">' + src.episodes.map(function (e, idx) {
      var isW = !!watched[e.videoId] && !e.bonus;
      return '<button type="button" class="ep-row" data-ep-open="' + esc(e.videoId) + '">' +
        '<span class="ep-no">' + (e.bonus ? IC.play : (e.title && e.title.indexOf('OVA') >= 0 ? 'OVA' : (e.n != null ? e.n : idx + 1))) + '</span>' +
        '<img class="ep-thumb" loading="lazy" src="' + thumb(e.videoId, 'mqdefault') + '" alt="" onerror="this.style.visibility=\'hidden\'">' +
        '<span class="t"><b>' + esc(epLabel(e, idx)) + '</b><span>' + esc(cleanTitle(e.title)) + '</span></span>' +
        (isW ? '<span class="watched" title="Sudah ditonton">' + IC.check + '</span>' : '') +
        '</button>';
    }).join('') + '</div>';

    var favNow = isFav(a.id);
    app.innerHTML = crumbs +
      '<div class="backdrop"><img alt="" src="' + thumb(a.posterVideoId, 'maxresdefault') + '" onerror="if(!this.dataset.f){this.dataset.f=1;this.src=\'' + thumb(a.posterVideoId) + '\'}else{this.remove()}"></div>' +
      '<section class="detail-card">' +
        '<div class="detail-poster"><span class="p-fallback">' + esc(initials(a.baseTitle)) + '</span>' + (a.posterVideoId ? '<img alt="" src="' + thumb(a.posterVideoId) + '" onerror="this.remove()">' : '') + '</div>' +
        '<div class="detail-info">' +
          '<h1>' + esc(a.title) + '</h1><div class="alt">' + esc(a.alt || '') + '</div>' +
          '<div class="meta-line"><span class="star">' + IC.star + '</span><span>' + Number(a.rating).toFixed(1) + '</span><span class="sep">·</span><span>' + esc(a.year) + '</span><span class="sep">·</span><span>' + countEps(src) + ' episode</span><span class="sep">·</span><span>' + esc(a.genres.join(' · ')) + '</span></div>' +
          '<p class="synopsis">' + esc(a.synopsis) + '</p>' +
          '<div class="detail-actions">' +
            (ep1 ? '<a class="btn btn-primary" href="' + esc(watchHash(a.id, src.id, ep1.videoId)) + '">' + IC.play + 'Putar episode pertama</a>' : '') +
            '<button type="button" class="btn' + (favNow ? ' on' : '') + '" id="detailFav" aria-pressed="' + favNow + '">' + IC.heart + 'Favorit</button>' +
          '</div>' +
          versionTabs + sibHTML +
        '</div>' +
      '</section>' +
      '<section style="margin-top:28px"><div class="pick-label" style="margin-top:0">' + esc(a.seasonLabel) + ' · ' + countEps(src) + ' episode · ' + esc(src.label) + '</div>' + epsHTML + '</section>' +
      footerHTML();

    var favBtn = document.getElementById('detailFav');
    if (favBtn) favBtn.addEventListener('click', function () {
      var on = toggleFav(a.id);
      favBtn.classList.toggle('on', on);
      favBtn.setAttribute('aria-pressed', String(on));
    });
    $$('[data-ep-open]').forEach(function (b) {
      b.addEventListener('click', function () { location.hash = watchHash(a.id, src.id, b.getAttribute('data-ep-open')); });
    });
  }

  /* ================= PLAYER ================= */
  function loadYTAPI() {
    if (window.YT && window.YT.Player) return Promise.resolve();
    if (ytApiPromise) return ytApiPromise;
    ytApiPromise = new Promise(function (resolve, reject) {
      var timer = setTimeout(function () { ytApiPromise = null; reject(new Error('timeout')); }, 8000);
      window.onYouTubeIframeAPIReady = function () { clearTimeout(timer); resolve(); };
      var tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(tag);
    });
    return ytApiPromise;
  }

  function buildChain(entry, srcId) {
    var chain = [];
    siblingsOf(entry).forEach(function (sib) {
      var s = getSource(sib, srcId);
      s.episodes.forEach(function (e) { if (!e.bonus) chain.push({ entry: sib, source: s, ep: e }); });
    });
    return chain;
  }
  function watchLinkFor(entry, source, likeEp) {
    var found = null;
    source.episodes.forEach(function (e) {
      if (e.bonus) return;
      var sameOVA = (e.title || '').indexOf('OVA') >= 0 && (likeEp.title || '').indexOf('OVA') >= 0;
      if (sameOVA || (likeEp.n != null && e.n === likeEp.n)) found = e;
    });
    if (!found) found = firstEp(source);
    return found ? watchHash(entry.id, source.id, found.videoId) : '#/anime/' + encodeURIComponent(entry.id);
  }

  function renderWatch(id, q) {
    var a = findEntry(id);
    if (!a) {
      app.innerHTML = '<div class="empty" style="margin-top:28px"><p>Anime tidak ditemukan.</p><a class="btn" href="#/daftar">Lihat daftar anime</a></div>';
      return;
    }
    var src = getSource(a, q.src || '');
    var idx = src.episodes.findIndex(function (e) { return e.videoId === q.v; });
    if (idx < 0) idx = src.episodes.findIndex(function (e) { return !e.bonus; });
    if (idx < 0) idx = 0;
    var ep = src.episodes[idx];
    if (!ep) { location.hash = '#/anime/' + encodeURIComponent(a.id); return; }

    var chain = buildChain(a, src.id);
    var cIdx = chain.findIndex(function (x) { return x.entry.id === a.id && x.ep.videoId === ep.videoId; });
    var prev = cIdx > 0 ? chain[cIdx - 1] : null;
    var next = (cIdx >= 0 && cIdx < chain.length - 1) ? chain[cIdx + 1] : null;
    var autoplayNext = loadJSON('nimeku:autoplayNext', true) !== false;
    var watched = watchedSet();
    var entry = pushHistory({
      animeId: a.id, animeTitle: a.title, srcId: src.id,
      videoId: ep.videoId, epTitle: epLabel(ep, idx)
    });
    var initPct = Math.round((entry.progress || 0) * 100);
    document.title = a.title + ' ' + epLabel(ep, idx) + ' — NIMÉKU';

    var crumbs = '<nav class="crumbs" aria-label="Jejak navigasi"><a href="#/">Beranda</a><span class="sep">/</span>' +
      '<a href="#/daftar">Daftar Anime</a><span class="sep">/</span>' +
      '<a href="#/anime/' + encodeURIComponent(a.id) + '?src=' + encodeURIComponent(src.id) + '">' + esc(a.title) + '</a>' +
      '<span class="sep">/</span><span>' + esc(epLabel(ep, idx)) + '</span></nav>';

    var sideRows = src.episodes.map(function (e, i) {
      var now = e.videoId === ep.videoId;
      var isW = !!watched[e.videoId] && !now && !e.bonus;
      return '<button type="button" class="side-row' + (now ? ' now' : '') + '" data-side-ep="' + esc(e.videoId) + '">' +
        '<span class="ep-no">' + (e.bonus ? IC.play : (e.title && e.title.indexOf('OVA') >= 0 ? 'OVA' : (e.n != null ? e.n : i + 1))) + '</span>' +
        '<img loading="lazy" src="' + thumb(e.videoId, 'mqdefault') + '" alt="" onerror="this.style.visibility=\'hidden\'">' +
        '<span class="t"><b>' + esc(epLabel(e, i)) + '</b><span>' + esc(cleanTitle(e.title)) + '</span></span>' +
        (now ? '<span class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span>'
             : (isW ? '<span class="watched" title="Sudah ditonton">' + IC.check + '</span>' : '')) +
        '</button>';
    }).join('');

    var versionTabs = '';
    if (a.sources.length > 1) {
      versionTabs = '<div class="pick-label">Versi</div><div class="tabs">' + a.sources.map(function (s2) {
        return '<a class="tab' + (s2.id === src.id ? ' active' : '') + '" href="' + esc(watchLinkFor(a, s2, ep)) + '">' + esc(s2.label) + '</a>';
      }).join('') + '</div>';
    }

    function ctlHref(x) { return esc(watchHash(x.entry.id, x.source.id, x.ep.videoId)); }

    app.innerHTML = crumbs +
      '<div class="watch-grid">' +
        '<div>' +
          '<div class="player-shell" id="playerShell"><div class="player-box" id="playerBox"><div class="yt-host" id="ytplayer"></div></div></div>' +
          '<section class="control-panel">' +
            '<h1>' + esc(a.title) + '</h1>' +
            '<p class="now-ep">' + esc(src.label) + ' · ' + esc(epLabel(ep, idx)) + '</p>' +
            '<div class="progress-line" aria-hidden="true"><i id="progressFill" style="width:' + initPct + '%"></i></div>' +
            '<div class="control-row">' +
              (prev ? '<a class="ctl-btn" href="' + ctlHref(prev) + '">' + IC.prev + 'Sebelumnya</a>'
                    : '<button type="button" class="ctl-btn" disabled>' + IC.prev + 'Sebelumnya</button>') +
              '<button type="button" class="ctl-play" id="playToggle" aria-label="Putar atau jeda">' + IC.pause + '</button>' +
              (next ? '<a class="ctl-btn ctl-next" href="' + ctlHref(next) + '">Berikutnya' + IC.next + '</a>'
                    : '<button type="button" class="ctl-btn" disabled>Berikutnya' + IC.next + '</button>') +
              '<div class="ctl-right">' +
                '<label class="switch"><input type="checkbox" id="autoNext" ' + (autoplayNext ? 'checked' : '') + '><span class="track"></span><span>Otomatis lanjut</span></label>' +
                '<button type="button" class="ctl-btn" id="lightsBtn">Redupkan layar</button>' +
                '<button type="button" class="ctl-btn" id="fsBtn" aria-label="Layar penuh">' + IC.expand + '<span class="lbl-long">Layar penuh</span></button>' +
              '</div>' +
            '</div>' +
            '<p class="kbd-hint">Spasi: putar/jeda · Panah: pindah episode · F: layar penuh</p>' +
          '</section>' +
        '</div>' +
        '<aside class="side-panel">' +
          '<h3>' + esc(a.title) + '</h3><p class="sub2">' + esc(src.label) + ' · ' + countEps(src) + ' episode</p>' +
          versionTabs +
          '<div class="side-list">' + sideRows + '</div>' +
        '</aside>' +
      '</div>' + footerHTML();

    $$('[data-side-ep]').forEach(function (b) {
      b.addEventListener('click', function () { location.hash = watchHash(a.id, src.id, b.getAttribute('data-side-ep')); });
    });
    var autoEl = document.getElementById('autoNext');
    if (autoEl) autoEl.addEventListener('change', function () {
      saveJSON('nimeku:autoplayNext', autoEl.checked);
      toast(autoEl.checked ? 'Otomatis lanjut aktif' : 'Otomatis lanjut mati');
    });
    var lightsBtn = document.getElementById('lightsBtn');
    if (lightsBtn) lightsBtn.addEventListener('click', function () {
      var on = document.documentElement.classList.toggle('lights-off');
      lightsBtn.textContent = on ? 'Nyala terang' : 'Redupkan layar';
    });
    var shell = document.getElementById('playerShell');
    function toggleFullscreen() {
      try {
        if (document.fullscreenElement) document.exitFullscreen();
        else if (shell.requestFullscreen) shell.requestFullscreen();
        else if (shell.webkitRequestFullscreen) shell.webkitRequestFullscreen();
      } catch (e) {}
    }
    var fsBtn = document.getElementById('fsBtn');
    if (fsBtn) fsBtn.addEventListener('click', toggleFullscreen);

    function setPlayIcon() {
      var b = document.getElementById('playToggle');
      if (b) b.innerHTML = isPlaying ? IC.pause : IC.play;
    }
    function togglePlay() {
      if (!ytPlayer) return;
      try { if (isPlaying) ytPlayer.pauseVideo(); else ytPlayer.playVideo(); } catch (e) {}
    }
    var pt = document.getElementById('playToggle');
    if (pt) pt.addEventListener('click', togglePlay);

    keyHandler = function (ev) {
      var tag = (ev.target && ev.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (ev.code === 'Space') { ev.preventDefault(); togglePlay(); }
      else if (ev.code === 'ArrowRight' && next) location.hash = watchHash(next.entry.id, next.source.id, next.ep.videoId);
      else if (ev.code === 'ArrowLeft' && prev) location.hash = watchHash(prev.entry.id, prev.source.id, prev.ep.videoId);
      else if (ev.code === 'KeyF') toggleFullscreen();
    };
    document.addEventListener('keydown', keyHandler);

    function showEndOverlay() {
      var box = document.getElementById('playerBox');
      if (!box) return;
      if (!next) { toast('Episode selesai'); return; }
      var auto = loadJSON('nimeku:autoplayNext', true) !== false;
      var nIdx = next.source.episodes.findIndex(function (e) { return e.videoId === next.ep.videoId; });
      var ov = document.createElement('div');
      ov.className = 'end-overlay';
      ov.innerHTML =
        '<div class="end-card">' +
          '<img src="' + thumb(next.ep.videoId, 'mqdefault') + '" alt="" onerror="this.style.visibility=\'hidden\'">' +
          '<div style="min-width:0"><p style="font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--accent)">Episode berikutnya</p>' +
          '<h3>' + esc(next.entry.title) + ' — ' + esc(epLabel(next.ep, nIdx < 0 ? 0 : nIdx)) + '</h3>' +
          '<p>' + esc(next.source.label) + '</p>' +
          '<div class="row"><button type="button" class="btn btn-primary" id="endNow" style="min-height:42px;padding:9px 17px">' + IC.play + 'Putar sekarang</button>' +
          '<button type="button" class="btn" id="endStay" style="min-height:42px;padding:9px 17px">Tetap di sini</button></div>' +
          (auto ? '<p class="countdown" id="endCount"></p>' : '') +
          '</div></div>';
      box.appendChild(ov);
      var goNext = function () {
        if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
        location.hash = watchHash(next.entry.id, next.source.id, next.ep.videoId);
      };
      document.getElementById('endNow').addEventListener('click', goNext);
      document.getElementById('endStay').addEventListener('click', function () {
        if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
        if (autoEl) { autoEl.checked = false; saveJSON('nimeku:autoplayNext', false); }
        ov.remove();
      });
      if (auto) {
        var sec = 6;
        var cEl = document.getElementById('endCount');
        var tick = function () { if (cEl) cEl.textContent = 'Putar otomatis dalam ' + sec + ' detik'; };
        tick();
        countdownTimer = setInterval(function () {
          sec--;
          if (sec <= 0) { goNext(); return; }
          tick();
        }, 1000);
      }
    }

    function fallbackIframe() {
      var box = document.getElementById('playerBox');
      if (!box) return;
      box.innerHTML = '<iframe title="Pemutar video" src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(ep.videoId) + '?autoplay=1&rel=0&modestbranding=1&playsinline=1" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>';
      var pt2 = document.getElementById('playToggle');
      if (pt2) pt2.disabled = true;
    }

    loadYTAPI().then(function () {
      if (!document.getElementById('ytplayer')) return;
      try {
        ytPlayer = new window.YT.Player('ytplayer', {
          videoId: ep.videoId,
          playerVars: { autoplay: 1, rel: 0, modestbranding: 1, playsinline: 1 },
          events: {
            onReady: function (ev) {
              try { ev.target.playVideo(); } catch (e) {}
              var ticks = 0;
              progressTimer = setInterval(function () {
                try {
                  var cur = ev.target.getCurrentTime(), dur = ev.target.getDuration();
                  if (dur > 0 && cur >= 0) {
                    var ratio = Math.min(cur / dur, 1);
                    var fill = document.getElementById('progressFill');
                    if (fill) fill.style.width = (ratio * 100) + '%';
                    if (++ticks % 3 === 0) setProgress(a.id, ep.videoId, ratio);
                  }
                } catch (e) {}
              }, 2000);
            },
            onStateChange: function (ev) {
              if (!window.YT) return;
              if (ev.data === window.YT.PlayerState.PLAYING) { isPlaying = true; setPlayIcon(); }
              else if (ev.data === window.YT.PlayerState.PAUSED) { isPlaying = false; setPlayIcon(); }
              else if (ev.data === window.YT.PlayerState.ENDED) {
                isPlaying = false; setPlayIcon();
                setProgress(a.id, ep.videoId, 1);
                showEndOverlay();
              }
            }
          }
        });
      } catch (e) { fallbackIframe(); }
    }).catch(function () { fallbackIframe(); });
  }

  render();
})();
