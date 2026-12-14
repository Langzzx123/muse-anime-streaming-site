/* NIMÉKU — streaming anime dari YouTube Muse Indonesia. Tanpa akun, tanpa API key.
   UI: ikon SVG inline (tanpa emoji), satu halaman utama: billboard + lanjutkan + populer. */
(function () {
  'use strict';
  var DATA = window.MUSE_CATALOG || { anime: [], channel: {} };
  var ANIME = DATA.anime || [];
  var CHANNEL = DATA.channel || {};
  var app = document.getElementById('app');
  var toastEl = document.getElementById('toast');

  /* ---------- ikon SVG ---------- */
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
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>'
  };

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function thumb(vid, q) { return 'https://i.ytimg.com/vi/' + vid + '/' + (q || 'hqdefault') + '.jpg'; }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function initials(title) {
    return title.split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase();
  }
  function imgFallback(vid, alt) {
    return '<img loading="lazy" alt="' + esc(alt || '') + '" src="' + thumb(vid) + '" onerror="this.remove()">';
  }

  var toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2400);
  }

  /* ---------- penyimpanan lokal: favorit & riwayat ---------- */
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

  /* ---------- tema ---------- */
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    var btn = document.getElementById('themeBtn');
    if (btn) btn.innerHTML = t === 'dark' ? IC.sun : IC.moon;
    saveJSON('nimeku:theme', t);
  }
  applyTheme(loadJSON('nimeku:theme', 'light') || 'light');
  document.getElementById('themeBtn').addEventListener('click', function () {
    var cur = document.documentElement.getAttribute('data-theme');
    applyTheme(cur === 'dark' ? 'light' : 'dark');
  });

  /* ---------- model ---------- */
  function findAnime(id) {
    for (var i = 0; i < ANIME.length; i++) if (ANIME[i].id === id) return ANIME[i];
    return null;
  }
  function getSource(anime, srcId) {
    for (var i = 0; i < anime.sources.length; i++) if (anime.sources[i].id === srcId) return anime.sources[i];
    return anime.sources[0];
  }
  function getSeason(source, seasonId) {
    for (var i = 0; i < source.seasons.length; i++) if (source.seasons[i].id === seasonId) return source.seasons[i];
    for (var j = 0; j < source.seasons.length; j++) if (source.seasons[j].episodes.length) return source.seasons[j];
    return source.seasons[0];
  }
  function flatEpisodes(source) {
    var out = [];
    source.seasons.forEach(function (s) {
      s.episodes.forEach(function (e) { if (!e.bonus) out.push({ ep: e, season: s }); });
    });
    return out;
  }
  function firstPlayable(anime, source) {
    var src = source || anime.sources[0];
    var sea = getSeason(src, null);
    var ep = sea.episodes.filter(function (e) { return !e.bonus; })[0] || sea.episodes[0];
    return { src: src, season: sea, ep: ep };
  }
  function watchHash(animeId, srcId, seasonId, videoId) {
    return '#/watch/' + encodeURIComponent(animeId) + '?src=' + encodeURIComponent(srcId) +
           '&s=' + encodeURIComponent(seasonId) + '&v=' + encodeURIComponent(videoId);
  }
  function epLabel(ep, idx) { return ep.bonus ? 'Marathon' : 'Episode ' + (ep.n != null ? ep.n : idx + 1); }

  /* ---------- komponen ---------- */
  function cardHTML(a) {
    var fp = firstPlayable(a);
    var fav = isFav(a.id);
    return '<article class="pop-card">' +
      '<a class="pop-thumb" href="#/anime/' + encodeURIComponent(a.id) + '" aria-label="Detail ' + esc(a.title) + '">' +
        '<span class="rank-badge' + (a.rank === 1 ? ' top1' : '') + '">#' + a.rank + '</span>' +
        '<span style="position:absolute;inset:0;display:grid;place-items:center;color:#8b93a3;font-weight:800;font-size:26px">' + esc(initials(a.title)) + '</span>' +
        (a.posterVideoId ? imgFallback(a.posterVideoId, a.title) : '') +
      '</a>' +
      '<div class="pop-body">' +
        '<h3><a href="#/anime/' + encodeURIComponent(a.id) + '">' + esc(a.title) + '</a></h3>' +
        '<div class="alt">' + esc(a.alt || '') + '</div>' +
        '<div class="pop-meta">' +
          '<span class="star">' + IC.star + Number(a.rating).toFixed(1) + '</span>' +
          '<span>' + esc(a.year) + '</span><span>' + a.episodeCount + ' episode</span>' +
          '<span class="genres">' + esc(a.genres.join(' · ')) + '</span>' +
        '</div>' +
        '<div class="pop-actions">' +
          (fp.ep ? '<a class="play-btn" href="' + esc(watchHash(a.id, fp.src.id, fp.season.id, fp.ep.videoId)) + '">' + IC.play + 'Putar</a>' : '') +
          '<a class="detail-link" href="#/anime/' + encodeURIComponent(a.id) + '">Detail</a>' +
          '<button type="button" class="fav-btn' + (fav ? ' on' : '') + '" data-fav="' + esc(a.id) + '" aria-pressed="' + fav + '" aria-label="Favoritkan ' + esc(a.title) + '">' + IC.heart + '</button>' +
        '</div>' +
      '</div></article>';
  }

  function footerHTML() {
    return '<footer><p>NIMÉKU tidak menghosting berkas video. Semua episode diputar dari kanal YouTube resmi ' +
      '<a href="' + esc(CHANNEL.url || 'https://www.youtube.com/@MuseIndonesia') + '" target="_blank" rel="noopener">Muse Indonesia</a> ' +
      '(Muse Communication). Favorit dan riwayat hanya tersimpan di perangkat ini, tanpa akun.</p></footer>';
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

  /* ---------- routing ---------- */
  function parseHash() {
    var h = (location.hash || '#/').replace(/^#\/?/, '');
    var parts = h.split('?');
    var path = parts[0].split('/').filter(Boolean);
    var q = {};
    if (parts[1]) {
      parts[1].split('&').forEach(function (kv) {
        var a = kv.split('=');
        try { q[decodeURIComponent(a[0])] = decodeURIComponent(a.slice(1).join('=') || ''); } catch (e) { q[a[0]] = a[1] || ''; }
      });
    }
    return { path: path, q: q };
  }

  var ytPlayer = null, progressTimer = null, countdownTimer = null, ytApiPromise = null;
  var keyHandler = null, isPlaying = false;
  var homeState = { q: '', genre: 'Semua', sort: 'populer' };

  function cleanupWatch() {
    if (progressTimer) { clearInterval(progressTimer); progressTimer = null; }
    if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
    if (keyHandler) { document.removeEventListener('keydown', keyHandler); keyHandler = null; }
    if (ytPlayer) { try { ytPlayer.destroy(); } catch (e) {} ytPlayer = null; }
    isPlaying = false;
    document.documentElement.classList.remove('lights-off');
  }

  function setActiveNav(name) {
    $$('[data-nav]').forEach(function (el) {
      var on = el.getAttribute('data-nav') === name;
      el.classList.toggle('on', on);
      if (el.tagName === 'A') el.classList.toggle('on', on);
    });
  }

  function render() {
    cleanupWatch();
    var r = parseHash();
    $$('[data-nav]').forEach(function (el) { el.classList.remove('on'); });
    if (!r.path.length) { renderHome(); setActiveNav('home'); }
    else if (r.path[0] === 'favorit') { renderFavorites(); setActiveNav('favorit'); }
    else if (r.path[0] === 'anime' && r.path[1]) { renderDetail(r.path[1], r.q); setActiveNav('home'); }
    else if (r.path[0] === 'watch' && r.path[1]) { renderWatch(r.path[1], r.q); setActiveNav('home'); }
    else { location.hash = '#/'; return; }
    /* tombol favorit diikat oleh masing-masing pengelola tampilan (grid dibuat ulang tiap render) */
  }
  window.addEventListener('hashchange', render);

  /* navigasi Popular: dari halaman lain kembali ke beranda lalu gulir ke seksi populer */
  $$('[data-nav="populer"]').forEach(function (el) {
    el.addEventListener('click', function (ev) {
      ev.preventDefault();
      var go = function () {
        var t = document.getElementById('populer');
        if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setActiveNav('populer');
      };
      if (parseHash().path.length) { location.hash = '#/'; setTimeout(go, 140); }
      else go();
    });
  });

  /* ================= BERANDA ================= */
  function renderHome() {
    document.title = 'NIMÉKU — Nonton Anime Muse Indonesia Sub Indo & Dub Indo';
    var featured = findAnime('attack-on-titan') || ANIME[0];
    var fp = featured ? firstPlayable(featured) : null;
    var hist = getHistory();
    var allGenres = ['Semua'];
    ANIME.forEach(function (a) { a.genres.forEach(function (g) { if (allGenres.indexOf(g) < 0) allGenres.push(g); }); });

    var hero = featured && fp && fp.ep
      ? '<section class="billboard">' +
          '<img class="back" alt="" src="' + thumb(featured.posterVideoId, 'maxresdefault') + '" onerror="if(!this.dataset.f){this.dataset.f=1;this.src=\'' + thumb(featured.posterVideoId) + '\'}else{this.remove()}">' +
          '<div class="billboard-shade"></div>' +
          '<div class="billboard-content">' +
            '<div class="eyebrow">Dari Muse Indonesia</div>' +
            '<h1>' + esc(featured.title) + '</h1>' +
            '<div class="alt">' + esc(featured.alt || '') + '</div>' +
            '<p>' + esc(featured.synopsis) + '</p>' +
            '<div class="meta-line">' +
              '<span class="star">' + IC.star + '</span><span>' + Number(featured.rating).toFixed(1) + '</span><span class="sep">·</span>' +
              '<span>' + esc(featured.year) + '</span><span class="sep">·</span>' +
              '<span>' + featured.episodeCount + ' episode</span><span class="sep">·</span>' +
              '<span>' + esc(featured.genres.join(' · ')) + '</span>' +
            '</div>' +
            '<div class="billboard-cta">' +
              '<a class="btn btn-primary" href="' + esc(watchHash(featured.id, fp.src.id, fp.season.id, fp.ep.videoId)) + '">' + IC.play + 'Putar Episode 1</a>' +
              '<a class="btn btn-ghost-dark" href="#/anime/' + encodeURIComponent(featured.id) + '">Detail &amp; Episode</a>' +
            '</div>' +
          '</div></section>'
      : '';

    var cont = '';
    if (hist.length) {
      cont = '<section class="block"><div class="sec-head"><h2>Lanjutkan menonton</h2></div>' +
        '<div class="cont-row">' + hist.slice(0, 10).map(function (h) {
          var pct = Math.round((h.progress || 0) * 100);
          return '<a class="cont-card" href="' + esc(watchHash(h.animeId, h.srcId, h.seasonId, h.videoId)) + '">' +
            '<img loading="lazy" src="' + thumb(h.videoId, 'mqdefault') + '" alt="" onerror="this.style.visibility=\'hidden\'">' +
            '<div class="cont-body"><b>' + esc(h.animeTitle) + '</b><span>' + esc(h.epTitle) + '</span>' +
            (pct > 2 && pct < 98 ? '<div class="progress"><i style="width:' + pct + '%"></i></div>' : '') +
            '</div></a>';
        }).join('') + '</div></section>';
    }

    var populer =
      '<section class="block" id="populer"><div class="sec-head"><h2>Populer</h2>' +
        '<span class="sub">Seluruh katalog dalam satu daftar</span></div>' +
      '<div class="toolbar">' +
        '<label class="field">' + IC.search + '<input id="searchInput" type="search" placeholder="Cari judul…" value="' + esc(homeState.q) + '" aria-label="Cari anime"></label>' +
        '<label class="field select-wrap"><select id="genreSel" aria-label="Filter genre">' +
          allGenres.map(function (g) { return '<option value="' + esc(g) + '"' + (homeState.genre === g ? ' selected' : '') + '>' + esc(g) + '</option>'; }).join('') +
        '</select></label>' +
        '<label class="field select-wrap"><select id="sortSel" aria-label="Urutkan">' +
          '<option value="populer"' + (homeState.sort === 'populer' ? ' selected' : '') + '>Paling populer</option>' +
          '<option value="rating"' + (homeState.sort === 'rating' ? ' selected' : '') + '>Rating tertinggi</option>' +
          '<option value="az"' + (homeState.sort === 'az' ? ' selected' : '') + '>Judul A–Z</option>' +
          '<option value="newest"' + (homeState.sort === 'newest' ? ' selected' : '') + '>Tahun terbaru</option>' +
        '</select></label>' +
        '<span class="count" id="resultCount"></span>' +
      '</div>' +
      '<div class="pop-grid" id="popGrid"></div>' +
      '<div class="empty hidden" id="popEmpty"><p>Tidak ada judul yang cocok dengan pencarian ini.</p></div>' +
      '</section>';

    app.innerHTML = hero + cont + populer + footerHTML();

    function applyCatalog() {
      var list = ANIME.filter(function (a) {
        var okG = homeState.genre === 'Semua' || a.genres.indexOf(homeState.genre) >= 0;
        var hay = (a.title + ' ' + a.alt + ' ' + a.genres.join(' ')).toLowerCase();
        return okG && hay.indexOf(homeState.q.toLowerCase()) >= 0;
      });
      if (homeState.sort === 'rating') list.sort(function (x, y) { return y.rating - x.rating; });
      else if (homeState.sort === 'az') list.sort(function (x, y) { return x.title.localeCompare(y.title); });
      else if (homeState.sort === 'newest') list.sort(function (x, y) { return y.year - x.year; });
      else list.sort(function (x, y) { return x.rank - y.rank; });

      var grid = document.getElementById('popGrid');
      var empty = document.getElementById('popEmpty');
      var count = document.getElementById('resultCount');
      if (count) count.textContent = list.length + ' dari ' + ANIME.length + ' judul';
      if (grid) grid.innerHTML = list.map(cardHTML).join('');
      if (empty) empty.classList.toggle('hidden', list.length > 0);
      if (grid) bindFavButtons(grid);
    }
    var sIn = document.getElementById('searchInput');
    if (sIn) sIn.addEventListener('input', function () { homeState.q = sIn.value; applyCatalog(); });
    var gSel = document.getElementById('genreSel');
    if (gSel) gSel.addEventListener('change', function () { homeState.genre = gSel.value; applyCatalog(); });
    var sortSel = document.getElementById('sortSel');
    if (sortSel) sortSel.addEventListener('change', function () { homeState.sort = sortSel.value; applyCatalog(); });
    applyCatalog();
  }

  /* ================= FAVORIT ================= */
  function renderFavorites() {
    document.title = 'Favorit — NIMÉKU';
    var favs = getFavs().map(findAnime).filter(Boolean);
    app.innerHTML =
      '<section class="block" style="margin-top:26px"><div class="sec-head"><h2>Favorit</h2>' +
      '<span class="sub">' + favs.length + ' judul tersimpan di perangkat ini</span></div>' +
      (favs.length
        ? '<div class="pop-grid">' + favs.map(cardHTML).join('') + '</div>'
        : '<div class="empty"><p>Belum ada favorit. Tekan tombol hati pada kartu anime untuk menyimpannya di sini.</p>' +
          '<a class="btn btn-primary" href="#/">' + IC.play + 'Jelajahi katalog</a></div>') +
      '</section>' + footerHTML();
    bindFavButtons(app);
    /* setelah toggle di halaman favorit, muat ulang daftar */
    $$('[data-fav]', app).forEach(function (btn) {
      btn.addEventListener('click', function () { setTimeout(renderFavorites, 30); });
    });
  }

  /* ================= DETAIL ================= */
  function renderDetail(id, q) {
    var a = findAnime(id);
    if (!a) {
      app.innerHTML = '<div class="empty" style="margin-top:30px"><p>Anime tidak ditemukan.</p><a class="btn" href="#/">Kembali ke beranda</a></div>';
      return;
    }
    document.title = a.title + ' — NIMÉKU';
    var src = getSource(a, q.src || '');
    var sea = getSeason(src, q.s || '');
    var watched = watchedSet();
    var fp = firstPlayable(a, src);

    var crumbs = '<nav class="crumbs" aria-label="Jejak navigasi"><a href="#/">Beranda</a><span class="sep">/</span><span>' + esc(a.title) + '</span></nav>';

    var sourceTabs = '';
    if (a.sources.length > 1) {
      sourceTabs = '<div class="pick-label">Versi</div><div class="tabs">' + a.sources.map(function (s2) {
        return '<a class="tab' + (s2.id === src.id ? ' active' : '') + '" href="#/anime/' + encodeURIComponent(a.id) + '?src=' + encodeURIComponent(s2.id) + '&s=' + encodeURIComponent(sea.id) + '">' + esc(s2.label) + '</a>';
      }).join('') + '</div>';
    }

    var seasonTabs = '<div class="pick-label">Season</div><div class="tabs">' + src.seasons.map(function (s) {
      var empty = !s.episodes.length;
      if (empty) return '<span class="tab disabled" title="Belum tersedia pada versi ini">' + esc(s.label) + '</span>';
      return '<a class="tab' + (s.id === sea.id ? ' active' : '') + '" href="#/anime/' + encodeURIComponent(a.id) + '?src=' + encodeURIComponent(src.id) + '&s=' + encodeURIComponent(s.id) + '">' + esc(s.label) + '</a>';
    }).join('') + '</div>';

    var epsHTML = '';
    if (!sea.episodes.length) {
      var other = a.sources.filter(function (s2) { return s2.id !== src.id; })[0];
      epsHTML = '<div class="empty"><p>Season ini belum tersedia di versi ' + esc(src.label) + ' pada playlist Muse Indonesia.</p>' +
        (other ? '<a class="btn btn-primary" href="#/anime/' + encodeURIComponent(a.id) + '?src=' + encodeURIComponent(other.id) + '&s=' + encodeURIComponent(sea.id) + '">Buka versi ' + esc(other.label) + '</a>' : '') + '</div>';
    } else {
      epsHTML = '<div class="ep-list">' + sea.episodes.map(function (e, idx) {
        var isWatched = !!watched[e.videoId] && !e.bonus;
        return '<button type="button" class="ep-row" data-ep-open="' + esc(e.videoId) + '">' +
          '<span class="ep-no">' + (e.bonus ? IC.play : (e.n != null ? e.n : idx + 1)) + '</span>' +
          '<img class="ep-thumb" loading="lazy" src="' + thumb(e.videoId, 'mqdefault') + '" alt="" onerror="this.style.visibility=\'hidden\'">' +
          '<span class="t"><b>' + esc(epLabel(e, idx)) + (e.bonus ? ' — Semua Episode' : '') + '</b><span>' + esc(e.title) + '</span></span>' +
          (isWatched ? '<span class="watched" title="Sudah ditonton sebagian">' + IC.check + '</span>' : '') +
          '</button>';
      }).join('') + '</div>';
    }

    var favNow = isFav(a.id);
    app.innerHTML = crumbs +
      '<div class="backdrop"><img alt="" src="' + thumb(a.posterVideoId, 'maxresdefault') + '" onerror="if(!this.dataset.f){this.dataset.f=1;this.src=\'' + thumb(a.posterVideoId) + '\'}else{this.remove()}"></div>' +
      '<section class="detail-card">' +
        '<div class="detail-thumb">' + (a.posterVideoId ? imgFallback(a.posterVideoId, a.title) : '') + '</div>' +
        '<div class="detail-info">' +
          '<h1>' + esc(a.title) + '</h1><div class="alt">' + esc(a.alt || '') + '</div>' +
          '<div class="meta-line"><span class="star">' + IC.star + '</span><span>' + Number(a.rating).toFixed(1) + '</span><span class="sep">·</span><span>' + esc(a.year) + '</span><span class="sep">·</span><span>' + a.episodeCount + ' episode</span><span class="sep">·</span><span>' + esc(a.genres.join(' · ')) + '</span></div>' +
          '<p class="synopsis">' + esc(a.synopsis) + '</p>' +
          '<div class="detail-actions">' +
            (fp.ep ? '<a class="btn btn-primary" href="' + esc(watchHash(a.id, fp.src.id, fp.season.id, fp.ep.videoId)) + '">' + IC.play + 'Putar episode pertama</a>' : '') +
            '<button type="button" class="btn" id="detailFav">' + IC.heart + '<span>' + (favNow ? 'Di favorit' : 'Tambah ke favorit') + '</span></button>' +
          '</div>' +
          sourceTabs + seasonTabs +
        '</div>' +
      '</section>' +
      '<section style="margin-top:30px"><div class="pick-label" style="margin-top:0">Episode — ' + esc(sea.label) + ' · ' + esc(src.label) + '</div>' + epsHTML + '</section>' +
      footerHTML();

    var favBtn = document.getElementById('detailFav');
    if (favBtn) favBtn.addEventListener('click', function () {
      var on = toggleFav(a.id);
      favBtn.querySelector('span').textContent = on ? 'Di favorit' : 'Tambah ke favorit';
      favBtn.style.color = on ? 'var(--accent)' : '';
    });
    $$('[data-ep-open]').forEach(function (b) {
      b.addEventListener('click', function () {
        location.hash = watchHash(a.id, src.id, sea.id, b.getAttribute('data-ep-open'));
      });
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

  function renderWatch(id, q) {
    var a = findAnime(id);
    if (!a) {
      app.innerHTML = '<div class="empty" style="margin-top:30px"><p>Anime tidak ditemukan.</p><a class="btn" href="#/">Kembali ke beranda</a></div>';
      return;
    }
    var src = getSource(a, q.src || '');
    var sea = getSeason(src, q.s || '');
    var idx = sea.episodes.findIndex(function (e) { return e.videoId === q.v; });
    if (idx < 0) idx = sea.episodes.findIndex(function (e) { return !e.bonus; });
    if (idx < 0) idx = 0;
    var ep = sea.episodes[idx];
    if (!ep) { location.hash = '#/anime/' + encodeURIComponent(a.id); return; }

    var flat = flatEpisodes(src);
    var flatIdx = flat.findIndex(function (x) { return x.ep.videoId === ep.videoId; });
    var prev = flatIdx > 0 ? flat[flatIdx - 1] : null;
    var next = (flatIdx >= 0 && flatIdx < flat.length - 1) ? flat[flatIdx + 1] : null;
    var autoplayNext = loadJSON('nimeku:autoplayNext', true) !== false;
    var watched = watchedSet();
    var entry = pushHistory({
      animeId: a.id, animeTitle: a.title, srcId: src.id, seasonId: sea.id,
      videoId: ep.videoId, epTitle: epLabel(ep, idx) + ' — ' + sea.label
    });
    var initPct = Math.round((entry.progress || 0) * 100);

    document.title = a.title + ' ' + epLabel(ep, idx) + ' — NIMÉKU';

    var crumbs = '<nav class="crumbs" aria-label="Jejak navigasi"><a href="#/">Beranda</a><span class="sep">/</span>' +
      '<a href="#/anime/' + encodeURIComponent(a.id) + '?src=' + encodeURIComponent(src.id) + '&s=' + encodeURIComponent(sea.id) + '">' + esc(a.title) + '</a>' +
      '<span class="sep">/</span><span>' + esc(epLabel(ep, idx)) + '</span></nav>';

    var sideRows = sea.episodes.map(function (e, i) {
      var now = e.videoId === ep.videoId;
      var isW = !!watched[e.videoId] && !now && !e.bonus;
      return '<button type="button" class="side-row' + (now ? ' now' : '') + '" data-side-ep="' + esc(e.videoId) + '">' +
        '<span class="ep-no">' + (e.bonus ? IC.play : (e.n != null ? e.n : i + 1)) + '</span>' +
        '<img loading="lazy" src="' + thumb(e.videoId, 'mqdefault') + '" alt="" onerror="this.style.visibility=\'hidden\'">' +
        '<span class="t"><b>' + esc(epLabel(e, i)) + '</b><span>' + esc(e.title) + '</span></span>' +
        (now ? '<span class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span>'
             : (isW ? '<span class="watched" title="Sudah ditonton">' + IC.check + '</span>' : '')) +
        '</button>';
    }).join('');

    var otherSources = '';
    if (a.sources.length > 1) {
      otherSources = '<div class="pick-label">Versi lain</div><div class="tabs">' + a.sources.map(function (s2) {
        return '<a class="tab' + (s2.id === src.id ? ' active' : '') + '" href="' + esc(watchLinkFor(a, s2, sea, ep)) + '">' + esc(s2.label) + '</a>';
      }).join('') + '</div>';
    }

    app.innerHTML = crumbs +
      '<div class="watch-grid">' +
        '<div>' +
          '<div class="player-shell" id="playerShell"><div class="player-box" id="playerBox"><div class="yt-host" id="ytplayer"></div></div></div>' +
          '<section class="control-panel">' +
            '<h1>' + esc(a.title) + '</h1>' +
            '<p class="now-ep">' + esc(sea.label) + ' · ' + esc(src.label) + ' · ' + esc(epLabel(ep, idx)) + '</p>' +
            '<div class="progress-line" aria-hidden="true"><i id="progressFill" style="width:' + initPct + '%"></i></div>' +
            '<div class="control-row">' +
              (prev
                ? '<a class="ctl-btn" href="' + esc(watchHash(a.id, src.id, prev.season.id, prev.ep.videoId)) + '">' + IC.prev + 'Sebelumnya</a>'
                : '<button type="button" class="ctl-btn" disabled>' + IC.prev + 'Sebelumnya</button>') +
              '<button type="button" class="ctl-play" id="playToggle" aria-label="Putar atau jeda">' + IC.pause + '</button>' +
              (next
                ? '<a class="ctl-btn ctl-next" href="' + esc(watchHash(a.id, src.id, next.season.id, next.ep.videoId)) + '">Berikutnya' + IC.next + '</a>'
                : '<button type="button" class="ctl-btn" disabled>Berikutnya' + IC.next + '</button>') +
              '<div class="ctl-right">' +
                '<label class="switch"><input type="checkbox" id="autoNext" ' + (autoplayNext ? 'checked' : '') + '><span class="track"></span>Episode berikutnya otomatis</label>' +
                '<button type="button" class="ctl-btn" id="lightsBtn">Redupkan layar</button>' +
                '<button type="button" class="ctl-btn" id="fsBtn" aria-label="Layar penuh">' + IC.expand + 'Layar penuh</button>' +
              '</div>' +
            '</div>' +
            '<p class="kbd-hint">Pintasan: Spasi untuk putar/jeda, tombol panah untuk pindah episode, F untuk layar penuh.</p>' +
          '</section>' +
        '</div>' +
        '<aside class="side-panel">' +
          '<h3>' + esc(a.title) + '</h3><p class="sub2">' + esc(sea.label) + ' · ' + sea.episodes.length + ' episode · ' + esc(src.label) + '</p>' +
          otherSources +
          '<div class="side-list">' + sideRows + '</div>' +
        '</aside>' +
      '</div>' + footerHTML();

    $$('[data-side-ep]').forEach(function (b) {
      b.addEventListener('click', function () { location.hash = watchHash(a.id, src.id, sea.id, b.getAttribute('data-side-ep')); });
    });

    var autoEl = document.getElementById('autoNext');
    if (autoEl) autoEl.addEventListener('change', function () {
      saveJSON('nimeku:autoplayNext', autoEl.checked);
      toast(autoEl.checked ? 'Episode berikutnya akan diputar otomatis' : 'Putar otomatis dimatikan');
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
      try {
        if (isPlaying) ytPlayer.pauseVideo(); else ytPlayer.playVideo();
      } catch (e) {}
    }
    var pt = document.getElementById('playToggle');
    if (pt) pt.addEventListener('click', togglePlay);

    keyHandler = function (ev) {
      var tag = (ev.target && ev.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (ev.code === 'Space') { ev.preventDefault(); togglePlay(); }
      else if (ev.code === 'ArrowRight' && next) { location.hash = watchHash(a.id, src.id, next.season.id, next.ep.videoId); }
      else if (ev.code === 'ArrowLeft' && prev) { location.hash = watchHash(a.id, src.id, prev.season.id, prev.ep.videoId); }
      else if (ev.code === 'KeyF') toggleFullscreen();
    };
    document.addEventListener('keydown', keyHandler);

    function showEndOverlay() {
      var box = document.getElementById('playerBox');
      if (!box || !next) { if (!next) toast('Episode selesai'); return; }
      var auto = loadJSON('nimeku:autoplayNext', true) !== false;
      var ov = document.createElement('div');
      ov.className = 'end-overlay';
      ov.innerHTML =
        '<div class="end-card">' +
          '<img src="' + thumb(next.ep.videoId, 'mqdefault') + '" alt="" onerror="this.style.visibility=\'hidden\'">' +
          '<div style="min-width:0"><p style="font-size:11.5px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--accent)">Episode berikutnya</p>' +
          '<h3>' + esc(a.title) + ' — ' + esc(epLabel(next.ep, 0)) + '</h3>' +
          '<p>' + esc(next.season.label) + '</p>' +
          '<div class="row"><button type="button" class="btn btn-primary" id="endNow" style="padding:10px 18px">' + IC.play + 'Putar sekarang</button>' +
          '<button type="button" class="btn" id="endStay" style="padding:10px 18px">Tetap di sini</button></div>' +
          (auto ? '<p class="countdown" id="endCount"></p>' : '') +
          '</div></div>';
      box.appendChild(ov);
      var goNext = function () {
        if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
        location.hash = watchHash(a.id, src.id, next.season.id, next.ep.videoId);
      };
      var stay = document.getElementById('endStay');
      if (stay) stay.addEventListener('click', function () {
        if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
        if (autoEl) { autoEl.checked = false; saveJSON('nimeku:autoplayNext', false); }
        ov.remove();
      });
      var nowBtn = document.getElementById('endNow');
      if (nowBtn) nowBtn.addEventListener('click', goNext);
      if (auto) {
        var sec = 6;
        var cEl = document.getElementById('endCount');
        var tick = function () { if (cEl) cEl.textContent = 'Mulai otomatis dalam ' + sec + ' detik'; };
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
                    if (fill) fill.style.width = (ratio * 100).toFixed(1) + '%';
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

  function watchLinkFor(anime, source, likeSeason, likeEp) {
    var sea = getSeason(source, likeSeason.id);
    var found = null;
    sea.episodes.forEach(function (e) { if (!e.bonus && e.n === likeEp.n) found = e; });
    if (!found) { var fp = firstPlayable(anime, source); return watchHash(anime.id, source.id, fp.season.id, fp.ep.videoId); }
    return watchHash(anime.id, source.id, sea.id, found.videoId);
  }

  render();
})();
