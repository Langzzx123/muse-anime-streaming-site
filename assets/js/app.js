/* NIMÉKU — SPA streaming anime dari YouTube Muse Indonesia (tanpa login, tanpa API key) */
(function () {
  'use strict';
  var DATA = window.MUSE_CATALOG || { anime: [], channel: {} };
  var ANIME = DATA.anime || [];
  var CHANNEL = DATA.channel || {};
  var app = document.getElementById('app');
  var toastEl = document.getElementById('toast');

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function thumb(vid, q) { return 'https://i.ytimg.com/vi/' + vid + '/' + (q || 'hqdefault') + '.jpg'; }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  var toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }

  /* ---------- storage: favorit + riwayat (tanpa login, hanya di browser kamu) ---------- */
  var FAV_KEY = 'nimeku:favs', HIST_KEY = 'nimeku:history';
  function loadJSON(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; }
    catch (e) { return fallback; }
  }
  function saveJSON(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }
  function getFavs() { return loadJSON(FAV_KEY, []); }
  function isFav(id) { return getFavs().indexOf(id) >= 0; }
  function toggleFav(id) {
    var favs = getFavs(), i = favs.indexOf(id);
    if (i >= 0) { favs.splice(i, 1); toast('Dihapus dari favorit'); }
    else { favs.unshift(id); toast('Ditambahkan ke Favorit ❤️'); }
    saveJSON(FAV_KEY, favs);
    return i < 0;
  }
  function getHistory() { return loadJSON(HIST_KEY, []); }
  function pushHistory(entry) {
    var h = getHistory().filter(function (x) { return !(x.animeId === entry.animeId && x.videoId === entry.videoId); });
    var prev = getHistory().filter(function (x) { return x.animeId === entry.animeId && x.videoId === entry.videoId; })[0];
    entry.progress = (prev && entry.progress == null) ? prev.progress : (entry.progress || 0);
    entry.at = Date.now();
    h.unshift(entry);
    saveJSON(HIST_KEY, h.slice(0, 24));
  }
  function setProgress(animeId, videoId, ratio) {
    var h = getHistory();
    for (var i = 0; i < h.length; i++) {
      if (h[i].animeId === animeId && h[i].videoId === videoId) { h[i].progress = ratio; h[i].at = Date.now(); break; }
    }
    saveJSON(HIST_KEY, h);
  }

  /* ---------- theme ---------- */
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    var btn = document.getElementById('themeBtn');
    if (btn) btn.textContent = t === 'dark' ? '☀️' : '🌙';
    try { localStorage.setItem('nimeku:theme', t); } catch (e) {}
  }
  applyTheme(loadJSON('nimeku:theme', 'light') || 'light');
  document.getElementById('themeBtn').addEventListener('click', function () {
    var cur = document.documentElement.getAttribute('data-theme');
    applyTheme(cur === 'dark' ? 'light' : 'dark');
    toast(cur === 'dark' ? 'Mode terang ☀️' : 'Mode gelap 🌙');
  });

  /* ---------- model helpers ---------- */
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
  function flatEpisodes(source) { /* rantai putar lintas season, bonus marathon dikecualikan */
    var out = [];
    source.seasons.forEach(function (s) {
      s.episodes.forEach(function (e) { if (!e.bonus) out.push({ ep: e, season: s }); });
    });
    return out;
  }
  function firstPlayable(anime) {
    var src = anime.sources[0], sea = getSeason(src, null);
    return { srcId: src.id, seasonId: sea.id, ep: sea.episodes.filter(function (e) { return !e.bonus; })[0] || sea.episodes[0] };
  }
  function watchHash(animeId, srcId, seasonId, videoId) {
    return '#/watch/' + encodeURIComponent(animeId) + '?src=' + encodeURIComponent(srcId) +
           '&s=' + encodeURIComponent(seasonId) + '&v=' + encodeURIComponent(videoId);
  }
  function playLink(anime, ep, srcId, seasonId) {
    srcId = srcId || (firstPlayable(anime).srcId);
    seasonId = seasonId || (firstPlayable(anime).seasonId);
    return watchHash(anime.id, srcId, seasonId, ep.videoId);
  }

  /* ---------- komponen HTML ---------- */
  function posterHTML(anime, bigTitle) {
    return '<div class="poster" style="--g1:' + esc(anime.gradient[0]) + ';--g2:' + esc(anime.gradient[1]) + '">' +
      '<span class="poster-icon">' + esc(anime.icon) + '</span>' +
      (anime.posterVideoId ? '<img loading="lazy" alt="Poster ' + esc(anime.title) + '" src="' + thumb(anime.posterVideoId) + '" onerror="this.remove()">' : '') +
      (bigTitle ? '<span class="poster-title">' + esc(anime.title) + '</span>' : '') +
      '</div>';
  }
  function cardHTML(anime) {
    var fav = isFav(anime.id);
    var fp = firstPlayable(anime);
    return '<article class="anime-card" style="--g1:' + esc(anime.gradient[0]) + ';--g2:' + esc(anime.gradient[1]) + '">' +
      '<a href="#/anime/' + encodeURIComponent(anime.id) + '" aria-label="Detail ' + esc(anime.title) + '">' +
        '<div class="poster" style="--g1:' + esc(anime.gradient[0]) + ';--g2:' + esc(anime.gradient[1]) + '">' +
          '<span class="poster-icon">' + esc(anime.icon) + '</span>' +
          (anime.posterVideoId ? '<img loading="lazy" alt="" src="' + thumb(anime.posterVideoId) + '" onerror="this.remove()">' : '') +
          '<span class="badge-rate">⭐ ' + Number(anime.rating).toFixed(1) + '</span>' +
          '<span class="badge-eps">' + anime.episodeCount + ' Eps</span>' +
        '</div></a>' +
        '<div class="card-body"><a href="#/anime/' + encodeURIComponent(anime.id) + '"><h3>' + esc(anime.title) + '</h3></a><div class="alt">' + esc(anime.alt || '') + '</div>' +
          '<div class="genre-tags">' + anime.genres.slice(0, 3).map(function (g) { return '<span>' + esc(g) + '</span>'; }).join('') + '</div>' +
          '<div class="card-foot"><span class="play-mini" style="text-align:center;display:block" data-play="' + esc(anime.id) + '" role="button" tabindex="0">▶ Putar</span>' +
          '<button type="button" class="heart-btn' + (fav ? ' on' : '') + '" data-fav="' + esc(anime.id) + '" aria-label="Favorit ' + esc(anime.title) + '">' + (fav ? '❤️' : '🤍') + '</button></div>' +
        '</div></article>';
  }
  function footerHTML() {
    return '<footer class="clay">' +
      '<div class="logo"><span class="logo-badge">▶</span><span>NIMÉKU</span></div>' +
      '<p>Streaming anime <b>legal & gratis</b> — semua video di-embed langsung dari kanal YouTube resmi ' +
      '<a href="' + esc(CHANNEL.url || 'https://www.youtube.com/@MuseIndonesia') + '" target="_blank" rel="noopener">Muse Indonesia</a>. ' +
      'Situs ini tidak menghosting file video apa pun; hak cipta episode sepenuhnya milik pemilik lisensi masing-masing. ' +
      'Favorit & riwayat tersimpan lokal di browser kamu — tanpa login, tanpa akun.</p>' +
      '<p style="margin-top:10px">Poster memakai thumbnail episode dari YouTube • NIMÉKU © 2026</p></footer>';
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

  var heroTimer = null, heroIdx = 0, ytPlayer = null, progressTimer = null, ytApiPromise = null;
  var homeState = { q: '', genre: 'Semua', sort: 'populer' };

  function cleanupPlayer() {
    if (progressTimer) { clearInterval(progressTimer); progressTimer = null; }
    if (ytPlayer) { try { ytPlayer.destroy(); } catch (e) {} ytPlayer = null; }
  }
  function stopHeroTimer() { if (heroTimer) { clearInterval(heroTimer); heroTimer = null; } }

  function render() {
    cleanupPlayer();
    stopHeroTimer();
    var r = parseHash();
    window.scrollTo(0, 0);
    $$('.mnav').forEach(function (b) { b.classList.remove('on'); });
    if (!r.path.length) { renderHome(); setActiveNav('home'); }
    else if (r.path[0] === 'anime' && r.path[1]) renderDetail(r.path[1], r.q);
    else if (r.path[0] === 'watch' && r.path[1]) renderWatch(r.path[1], r.q);
    else { location.hash = '#/'; return; }
    bindFavButtons(app);
  }
  function setActiveNav(name) {
    $$('.mnav').forEach(function (b) { if (b.getAttribute('data-nav') === name) b.classList.add('on'); });
  }
  window.addEventListener('hashchange', render);

  function bindFavButtons(root) {
    $$('[data-fav]', root).forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        var on = toggleFav(btn.getAttribute('data-fav'));
        btn.classList.toggle('on', on);
        btn.textContent = on ? '❤️' : '🤍';
        var favGrid = document.getElementById('favGrid');
        if (favGrid) renderFavGrid(favGrid);
      });
    });
    $$('[data-play]', root).forEach(function (el) {
      el.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        var a = findAnime(el.getAttribute('data-play'));
        if (!a) return;
        var fp = firstPlayable(a);
        if (fp.ep) location.hash = playLink(a, fp.ep, fp.srcId, fp.seasonId);
      });
    });
  }

  /* ================= HOME ================= */
  function renderHome() {
    var featured = ANIME.filter(function (a) { return a.featured; });
    if (!featured.length) featured = ANIME.slice(0, 3);
    var totalEps = ANIME.reduce(function (s, a) { return s + a.episodeCount; }, 0);
    var hist = getHistory();
    var favs = getFavs();

    var continueHTML = '';
    if (hist.length) {
      continueHTML = '<section class="block" id="lanjutkan"><h2 class="section-title"><span class="dot"></span>Lanjutkan Menonton</h2>' +
        '<p class="section-sub">Dari riwayat browser ini — tanpa login.</p>' +
        '<div class="row-scroll">' + hist.slice(0, 10).map(function (h) {
          var pct = Math.round((h.progress || 0) * 100);
          return '<a class="cont-item" href="' + esc(watchHash(h.animeId, h.srcId, h.seasonId, h.videoId)) + '">' +
            '<img class="cont-thumb" loading="lazy" src="' + thumb(h.videoId, 'mqdefault') + '" alt="" onerror="this.style.visibility=\'hidden\'">' +
            '<span style="flex:1;min-width:0"><b>' + esc(h.animeTitle) + '</b><span>' + esc(h.epTitle) + '</span>' +
            (pct > 2 && pct < 98 ? '<span class="progress"><i style="width:' + pct + '%"></i></span>' : '') +
            '</span><span style="font-size:20px">▶</span></a>';
        }).join('') + '</div></section>';
    }

    var popSorted = ANIME.slice().sort(function (a, b) { return a.rank - b.rank; });
    var popHTML = '<section class="block" id="populer"><h2 class="section-title"><span class="dot"></span>Populer Minggu Ini</h2>' +
      '<p class="section-sub">Ranking berdasarkan playlist Muse Indonesia yang paling banyak ditonton di katalog ini.</p>' +
      '<div class="row-scroll">' + popSorted.map(function (a) {
        return '<div class="pop-item"><span class="rank-num">' + a.rank + '</span>' + cardHTML(a) + '</div>';
      }).join('') + '</div></section>';

    var feedCards = ANIME.map(function (a) {
      var src = a.sources[0];
      var lastSea = null;
      for (var i = src.seasons.length - 1; i >= 0; i--) { if (src.seasons[i].episodes.some(function (e) { return !e.bonus; })) { lastSea = src.seasons[i]; break; } }
      if (!lastSea) return '';
      var eps = lastSea.episodes.filter(function (e) { return !e.bonus; });
      var last = eps[eps.length - 1];
      return '<button type="button" class="feed-card" data-feed-watch="' + esc(watchHash(a.id, src.id, lastSea.id, last.videoId)) + '">' +
        '<img loading="lazy" src="' + thumb(last.videoId, 'mqdefault') + '" alt="" onerror="this.style.visibility=\'hidden\'">' +
        '<span style="min-width:0"><b>' + esc(a.title) + '</b><span>' + esc(lastSea.label) + ' — ' + esc(last.title.split(']').length ? ('Eps ' + (last.n != null ? last.n : '')) : '') + ' • episode terakhir di playlist</span></span>' +
        '<span class="go">▶</span></button>';
    }).join('');

    var feedHTML = '<section class="block" id="feed"><h2 class="section-title"><span class="dot"></span>Feed Terbaru</h2>' +
      '<p class="section-sub">Upload terbaru dari kanal resmi — video diputar langsung dari YouTube Muse Indonesia.</p>' +
      '<div class="feed-grid">' +
        '<div class="clay feed-player"><div class="feed-head"><b>📺 Semua Episode — Muse Indonesia</b>' +
          '<a class="pill-btn" style="padding:8px 16px;font-size:13px" href="' + esc(CHANNEL.url || 'https://www.youtube.com/@MuseIndonesia') + '/videos" target="_blank" rel="noopener">Buka Kanal ↗</a></div>' +
          '<iframe loading="lazy" title="Feed YouTube Muse Indonesia" src="https://www.youtube-nocookie.com/embed/videoseries?list=' + esc(CHANNEL.uploadsPlaylistId || '') + '&rel=0" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>' +
          '<p class="credit-note">Playlist “Semua Episode Anime Muse Indonesia” resmi dari kanal. Episode baru tayang sesuai jadwal Muse di YouTube.</p></div>' +
        '<div><div class="feed-list">' + feedCards + '</div></div>' +
      '</div></section>';

    var allGenres = ['Semua'];
    ANIME.forEach(function (a) { a.genres.forEach(function (g) { if (allGenres.indexOf(g) < 0) allGenres.push(g); }); });

    var katalogHTML = '<section class="block" id="katalog"><h2 class="section-title"><span class="dot"></span>Semua Anime</h2>' +
      '<p class="section-sub">' + ANIME.length + ' judul • ' + totalEps + '+ episode • Sub Indo & Dub Indo • klik kartu untuk sinopsis & daftar episode.</p>' +
      '<div class="clay toolbar">' +
        '<div class="search-box"><span aria-hidden="true">🔎</span><input id="searchInput" type="search" placeholder="Cari anime… mis. Titan, Elite, Frieren" value="' + esc(homeState.q) + '" aria-label="Cari anime">' +
          '<button type="button" class="pill-btn primary" id="searchBtn">Cari</button></div>' +
        '<div class="chip-row" id="genreChips"><span class="lbl">Genre</span>' +
          allGenres.map(function (g) { return '<button type="button" class="chip' + (homeState.genre === g ? ' active' : '') + '" data-genre="' + esc(g) + '">' + esc(g) + '</button>'; }).join('') +
        '</div>' +
        '<div class="chip-row"><span class="lbl">Urutkan</span>' +
          '<select class="sortsel" id="sortSel" aria-label="Urutkan anime">' +
            '<option value="populer"' + (homeState.sort === 'populer' ? ' selected' : '') + '>🔥 Paling Populer</option>' +
            '<option value="rating"' + (homeState.sort === 'rating' ? ' selected' : '') + '>⭐ Rating Tertinggi</option>' +
            '<option value="az"' + (homeState.sort === 'az' ? ' selected' : '') + '>A–Z</option>' +
            '<option value="newest"' + (homeState.sort === 'newest' ? ' selected' : '') + '>Tahun Terbaru</option>' +
          '</select>' +
          '<span class="chip" id="resultCount" style="cursor:default"></span>' +
        '</div>' +
      '</div>' +
      '<div class="grid" id="catalogGrid"></div>' +
      '<div class="clay empty hidden" id="catalogEmpty"><div class="big">🍃</div><p>Anime tidak ditemukan. Coba kata kunci atau genre lain.</p></div>' +
    '</section>';

    var favHTML = '<section class="block" id="favorit"><h2 class="section-title"><span class="dot"></span>Favorit Saya ❤️</h2>' +
      '<p class="section-sub">Tersimpan di browser ini (tanpa akun). Tekan 🤍 di kartu anime untuk menambah/menghapus.</p>' +
      '<div class="grid" id="favGrid"></div>' +
      '<div class="clay empty hidden" id="favEmpty"><div class="big">🤍</div><p>Belum ada favorit. Ketuk hati di kartu anime favoritmu!</p></div></section>';

    app.innerHTML =
      '<section class="clay hero" id="heroBox"></section>' +
      '<div class="stats-row">' +
        '<div class="stat"><b>' + ANIME.length + '</b><span>Judul Anime</span></div>' +
        '<div class="stat"><b>' + totalEps + '+</b><span>Episode</span></div>' +
        '<div class="stat"><b>Sub + Dub</b><span>Takarir & Bahasa Indonesia</span></div>' +
        '<div class="stat"><b>100% Gratis</b><span>Legal dari Muse Indonesia</span></div>' +
      '</div>' +
      continueHTML + popHTML + feedHTML + katalogHTML + favHTML + footerHTML();

    /* hero rotator */
    function paintHero() {
      var a = featured[heroIdx % featured.length];
      var fp = firstPlayable(a);
      var box = document.getElementById('heroBox');
      if (!box || !a) return;
      box.style.setProperty('--g1', a.gradient[0]); box.style.setProperty('--g2', a.gradient[1]);
      box.innerHTML =
        '<div class="hero-grid"><div class="hero-copy">' +
          '<span class="hero-kicker">🔥 Unggulan • Dari Muse Indonesia</span>' +
          '<h1>' + esc(a.title) + '<br><span class="grad">' + esc(a.alt || '') + '</span></h1>' +
          '<p>' + esc(a.synopsis) + '</p>' +
          '<div class="hero-meta"><span class="meta-chip">⭐ <b>' + Number(a.rating).toFixed(1) + '</b></span>' +
          '<span class="meta-chip">📅 ' + esc(a.year) + '</span><span class="meta-chip">🎬 ' + a.episodeCount + ' Episode</span>' +
          a.genres.slice(0, 3).map(function (g) { return '<span class="meta-chip">' + esc(g) + '</span>'; }).join('') + '</div>' +
          '<div class="hero-cta">' +
            (fp.ep ? '<a class="pill-btn primary" href="' + esc(playLink(a, fp.ep, fp.srcId, fp.seasonId)) + '">▶ Tonton Sekarang</a>' : '') +
            '<a class="pill-btn" href="#/anime/' + encodeURIComponent(a.id) + '">ℹ️ Detail & Episode</a>' +
            '<button type="button" class="pill-btn gold" data-fav-hero="' + esc(a.id) + '">' + (isFav(a.id) ? '❤️ Di Favorit' : '＋ Daftar Saya') + '</button>' +
          '</div></div>' +
          '<figure class="hero-visual" style="--g1:' + esc(a.gradient[0]) + ';--g2:' + esc(a.gradient[1]) + '">' +
            '<span class="poster-icon" style="position:absolute;inset:0;display:grid;place-items:center;font-size:90px">' + esc(a.icon) + '</span>' +
            (a.posterVideoId ? '<img alt="" src="' + thumb(a.posterVideoId, 'maxresdefault') + '" onerror="if(!this.dataset.f){this.dataset.f=1;this.src=\'' + thumb(a.posterVideoId) + '\'}else{this.remove()}">' : '') +
            (fp.ep ? '<a class="play-float" href="' + esc(playLink(a, fp.ep, fp.srcId, fp.seasonId)) + '" aria-label="Putar ' + esc(a.title) + '">▶</a>' : '') +
            '<figcaption><b>' + esc(a.title) + '</b><span>' + esc(a.genres.join(' • ')) + ' — ' + a.episodeCount + ' episode di Muse Indonesia</span></figcaption>' +
          '</figure></div>' +
        '<div class="hero-dots">' + featured.map(function (_, i) {
          return '<button type="button" data-hero-dot="' + i + '" class="' + (i === heroIdx % featured.length ? 'on' : '') + '" aria-label="Unggulan ' + (i + 1) + '"></button>';
        }).join('') + '</div>';
      $$('[data-hero-dot]', box).forEach(function (d) {
        d.addEventListener('click', function () { heroIdx = parseInt(d.getAttribute('data-hero-dot'), 10); paintHero(); restartHero(); });
      });
      var favBtn = $('[data-fav-hero]', box);
      if (favBtn) favBtn.addEventListener('click', function () { toggleFav(a.id); paintHero(); var fg = document.getElementById('favGrid'); if (fg) renderFavGrid(fg); });
    }
    function restartHero() { stopHeroTimer(); heroTimer = setInterval(function () { heroIdx++; paintHero(); }, 6500); }
    paintHero(); restartHero();

    /* feed watch buttons */
    $$('[data-feed-watch]').forEach(function (b) {
      b.addEventListener('click', function () { location.hash = b.getAttribute('data-feed-watch'); });
    });

    /* katalog filter */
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

      var grid = document.getElementById('catalogGrid');
      var empty = document.getElementById('catalogEmpty');
      var count = document.getElementById('resultCount');
      if (count) count.textContent = list.length + ' anime ditampilkan';
      if (grid) grid.innerHTML = list.map(cardHTML).join('');
      if (empty) empty.classList.toggle('hidden', list.length > 0);
      if (grid) bindFavButtons(grid);
    }
    var sIn = document.getElementById('searchInput');
    if (sIn) {
      sIn.addEventListener('input', function () { homeState.q = sIn.value; applyCatalog(); });
      document.getElementById('searchBtn').addEventListener('click', function () { homeState.q = sIn.value; applyCatalog(); });
    }
    $$('#genreChips [data-genre]').forEach(function (c) {
      c.addEventListener('click', function () {
        homeState.genre = c.getAttribute('data-genre');
        $$('#genreChips [data-genre]').forEach(function (x) { x.classList.toggle('active', x === c); });
        applyCatalog();
      });
    });
    var sortSel = document.getElementById('sortSel');
    if (sortSel) sortSel.addEventListener('change', function () { homeState.sort = sortSel.value; applyCatalog(); });
    applyCatalog();

    renderFavGrid(document.getElementById('favGrid'));
  }

  function renderFavGrid(grid) {
    if (!grid) return;
    var favs = getFavs().map(findAnime).filter(Boolean);
    grid.innerHTML = favs.map(cardHTML).join('');
    bindFavButtons(grid);
    var empty = document.getElementById('favEmpty');
    if (empty) empty.classList.toggle('hidden', favs.length > 0);
  }

  /* ================= DETAIL ================= */
  function renderDetail(id, q) {
    var a = findAnime(id);
    if (!a) { app.innerHTML = '<div class="clay empty" style="margin-top:30px"><div class="big">🔍</div><p>Anime tidak ditemukan.</p><br><a class="pill-btn primary" href="#/">← Kembali ke Beranda</a></div>'; return; }
    var src = getSource(a, q.src || '');
    var sea = getSeason(src, q.s || '');
    var isFavNow = isFav(a.id);

    var seasonPills = src.seasons.map(function (s) {
      var empty = !s.episodes.length;
      return '<a class="chip' + (s.id === sea.id ? ' active' : '') + '" ' +
        (empty ? 'disabled aria-disabled="true" title="Belum tersedia di versi ini pada playlist Muse"' : 'href="#/anime/' + encodeURIComponent(a.id) + '?src=' + encodeURIComponent(src.id) + '&s=' + encodeURIComponent(s.id) + '"') +
        '>' + esc(s.label) + (empty ? ' · kosong' : ' (' + s.episodes.length + ')') + '</a>';
    }).join('');

    var sourcePills = a.sources.length > 1
      ? '<span class="pick-row" style="display:block"><span class="lbl">Versi: Sub / Dub Indo</span><span class="chip-row">' +
        a.sources.map(function (s2) {
          return '<a class="chip' + (s2.id === src.id ? ' active' : '') + '" href="#/anime/' + encodeURIComponent(a.id) + '?src=' + encodeURIComponent(s2.id) + '&s=' + encodeURIComponent(sea.id) + '">' + esc(s2.label) + '</a>';
        }).join('') + '</span></span>'
      : '';

    var epsHTML = '';
    if (!sea.episodes.length) {
      var other = a.sources.filter(function (s2) { return s2.id !== src.id; })[0];
      epsHTML = '<div class="clay empty" style="margin-top:18px"><div class="big">🌱</div><p>Season ini belum ada di playlist ' + esc(src.label) + ' Muse Indonesia' +
        (other ? ' — <a style="color:var(--accent);font-weight:800" href="#/anime/' + encodeURIComponent(a.id) + '?src=' + encodeURIComponent(other.id) + '&s=' + encodeURIComponent(sea.id) + '">coba versi ' + esc(other.label) + '</a>' : '') + '.</p></div>';
    } else {
      epsHTML = '<div class="ep-grid">' + sea.episodes.map(function (e, idx) {
        return '<button type="button" class="ep-card" data-ep-open="' + esc(e.videoId) + '">' +
          (e.bonus
            ? '<span class="ep-num">★</span><img class="ep-thumb" loading="lazy" src="' + thumb(e.videoId, 'mqdefault') + '" alt="" onerror="this.style.visibility=\'hidden\'">'
            : '<img class="ep-thumb" loading="lazy" src="' + thumb(e.videoId, 'mqdefault') + '" alt="" onerror="this.style.visibility=\'hidden\'">') +
          '<span style="min-width:0"><span class="t">' + (e.bonus ? 'Marathon / Semua Episode' : ('Episode ' + (e.n != null ? e.n : idx + 1))) + (e.bonus ? '<span class="bonus-tag">BONUS</span>' : '') + '</span>' +
          '<span class="s">' + esc(e.title) + '</span></span></button>';
      }).join('') + '</div>';
    }

    app.innerHTML =
      '<a class="pill-btn back-btn" href="#/">← Kembali</a>' +
      '<section class="clay detail-hero" style="--g1:' + esc(a.gradient[0]) + ';--g2:' + esc(a.gradient[1]) + '">' +
        '<div class="detail-poster" style="--g1:' + esc(a.gradient[0]) + ';--g2:' + esc(a.gradient[1]) + '"><span class="poster-icon">' + esc(a.icon) + '</span>' +
          (a.posterVideoId ? '<img alt="Poster ' + esc(a.title) + '" src="' + thumb(a.posterVideoId) + '" onerror="this.remove()">' : '') + '</div>' +
        '<div class="detail-info"><h1>' + esc(a.title) + '</h1><div class="alt">' + esc(a.alt || '') + '</div>' +
          '<p class="synopsis">' + esc(a.synopsis) + '</p>' +
          '<div class="info-grid">' +
            '<span class="meta-chip">⭐ Rating <b>' + Number(a.rating).toFixed(1) + '</b>/10</span>' +
            '<span class="meta-chip">📅 Tahun ' + esc(a.year) + '</span>' +
            '<span class="meta-chip">🎬 ' + a.episodeCount + ' Episode (versi utama)</span>' +
            '<span class="meta-chip">🏆 Peringkat Populer #' + a.rank + '</span>' +
            a.genres.map(function (g) { return '<span class="meta-chip">' + esc(g) + '</span>'; }).join('') +
          '</div>' +
          '<div class="detail-actions">' +
            (function () { var fp = firstPlayable(a); return fp.ep ? '<a class="pill-btn primary" href="' + esc(playLink(a, fp.ep, fp.srcId, fp.seasonId)) + '">▶ Mulai Nonton</a>' : ''; })() +
            '<button type="button" class="pill-btn" id="detailFav">' + (isFavNow ? '❤️ Di Favorit' : '🤍 + Favorit') + '</button>' +
            '<a class="pill-btn" href="https://www.youtube.com/playlist?list=' + esc(src.playlistId) + '" target="_blank" rel="noopener">Playlist di YouTube ↗</a>' +
          '</div>' +
          sourcePills +
          '<div class="pick-row"><span class="lbl">Pilih Season</span><div class="chip-row">' + seasonPills + '</div></div>' +
        '</div></section>' +
      '<section style="margin-top:8px"><h2 class="section-title" style="font-size:21px"><span class="dot"></span>' + esc(sea.label) + ' — ' + esc(src.label) + '</h2>' + epsHTML + '</section>' +
      footerHTML();

    var favBtn = document.getElementById('detailFav');
    if (favBtn) favBtn.addEventListener('click', function () {
      var on = toggleFav(a.id);
      favBtn.textContent = on ? '❤️ Di Favorit' : '🤍 + Favorit';
    });
    $$('[data-ep-open]').forEach(function (b) {
      b.addEventListener('click', function () {
        location.hash = watchHash(a.id, src.id, sea.id, b.getAttribute('data-ep-open'));
      });
    });
  }

  /* ================= WATCH ================= */
  function loadYTAPI() {
    if (window.YT && window.YT.Player) return Promise.resolve();
    if (ytApiPromise) return ytApiPromise;
    ytApiPromise = new Promise(function (resolve, reject) {
      var timer = setTimeout(function () { reject(new Error('timeout')); }, 8000);
      window.onYouTubeIframeAPIReady = function () { clearTimeout(timer); resolve(); };
      var tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(tag);
    });
    return ytApiPromise;
  }

  function renderWatch(id, q) {
    var a = findAnime(id);
    if (!a) { app.innerHTML = '<div class="clay empty" style="margin-top:30px"><div class="big">🔍</div><p>Anime tidak ditemukan.</p></div>'; return; }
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

    pushHistory({
      animeId: a.id, animeTitle: a.title, srcId: src.id, seasonId: sea.id,
      videoId: ep.videoId, epTitle: ep.bonus ? 'Marathon / Semua Episode' : ('Episode ' + (ep.n != null ? ep.n : idx + 1) + ' — ' + sea.label)
    });

    document.title = 'Nonton ' + a.title + ' — ' + (ep.bonus ? 'Marathon' : 'Episode ' + (ep.n != null ? ep.n : '')) + ' | NIMÉKU';

    app.innerHTML =
      '<a class="pill-btn back-btn" href="#/anime/' + encodeURIComponent(a.id) + '?src=' + encodeURIComponent(src.id) + '&s=' + encodeURIComponent(sea.id) + '">← Semua Episode</a>' +
      '<div class="watch-layout"><div>' +
        '<div class="clay player-shell"><div class="player-box" id="playerBox"><div id="ytplayer"></div></div></div>' +
        '<section class="clay watch-info"><h1>' + esc(a.title) + '</h1>' +
          '<p style="color:var(--accent);font-weight:800;margin-top:5px">' + esc(sea.label) + ' • ' + esc(src.label) + ' • ' +
          (ep.bonus ? 'Marathon / Semua Episode' : 'Episode ' + (ep.n != null ? ep.n : idx + 1)) + '</p>' +
          '<p class="credit-note">' + esc(ep.title) + '</p>' +
          '<div class="watch-nav">' +
            (prev ? '<a class="pill-btn" href="' + esc(watchHash(a.id, src.id, prev.season.id, prev.ep.videoId)) + '">⏮ Episode Sebelumnya</a>' : '<button type="button" class="pill-btn" disabled>⏮ Episode Sebelumnya</button>') +
            (next ? '<a class="pill-btn primary" href="' + esc(watchHash(a.id, src.id, next.season.id, next.ep.videoId)) + '">Episode Berikutnya ⏭</a>' : '<button type="button" class="pill-btn" disabled>Episode Berikutnya ⏭</button>') +
            '<a class="pill-btn" href="https://www.youtube.com/watch?v=' + esc(ep.videoId) + '" target="_blank" rel="noopener">Buka di YouTube ↗</a>' +
            '<label class="toggle-row"><input type="checkbox" id="autoNext" ' + (autoplayNext ? 'checked' : '') + '> Putar episode berikutnya otomatis</label>' +
          '</div>' +
          '<p class="credit-note">Video diputar dari YouTube resmi <a href="' + esc(CHANNEL.url || 'https://www.youtube.com/@MuseIndonesia') + '" target="_blank" rel="noopener">Muse Indonesia</a>. ' +
          'Subtitle/Dub mengikuti audio video sumber. Jika video tidak bisa diputar di situs ini (kebijakan pemilik/regional), tombol “Buka di YouTube” di atas selalu tersedia.</p>' +
        '</section></div>' +
        '<aside class="clay side-list"><h3>📺 ' + esc(sea.label) + '</h3><div class="side-eps">' +
          sea.episodes.map(function (e, i) {
            return '<button type="button" class="ep-card' + (e.videoId === ep.videoId ? ' now' : '') + '" data-side-ep="' + esc(e.videoId) + '">' +
              (e.bonus ? '<span class="ep-num">★</span>' : '<span class="ep-num">' + (e.n != null ? e.n : i + 1) + '</span>') +
              '<img class="ep-thumb" loading="lazy" src="' + thumb(e.videoId, 'mqdefault') + '" alt="" onerror="this.style.visibility=\'hidden\'">' +
              '<span style="min-width:0"><span class="t">' + (e.bonus ? 'Marathon' : ('Eps ' + (e.n != null ? e.n : i + 1))) + '</span><span class="s">' + esc(e.title) + '</span></span></button>';
          }).join('') +
        '</div>' +
        (a.sources.length > 1 ? '<p class="credit-note">Versi lain: ' + a.sources.filter(function (s2) { return s2.id !== src.id; }).map(function (s2) {
          return '<a href="#/anime/' + encodeURIComponent(a.id) + '?src=' + encodeURIComponent(s2.id) + '&s=' + encodeURIComponent(sea.id) + '">' + esc(s2.label) + '</a>';
        }).join(' • ') + '</p>' : '') +
        '</aside></div>' + footerHTML();

    $$('[data-side-ep]').forEach(function (b) {
      b.addEventListener('click', function () { location.hash = watchHash(a.id, src.id, sea.id, b.getAttribute('data-side-ep')); });
    });
    var autoEl = document.getElementById('autoNext');
    if (autoEl) autoEl.addEventListener('change', function () {
      saveJSON('nimeku:autoplayNext', autoEl.checked);
      toast(autoEl.checked ? 'Autoplay episode berikutnya: ON ▶' : 'Autoplay episode berikutnya: OFF');
    });

    /* player: YouTube IFrame API (resmi), fallback iframe embed */
    function fallbackIframe() {
      var box = document.getElementById('playerBox');
      if (!box) return;
      box.innerHTML = '<iframe title="Player YouTube" src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(ep.videoId) + '?autoplay=1&rel=0&modestbranding=1" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>';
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
              progressTimer = setInterval(function () {
                try {
                  var cur = ev.target.getCurrentTime(), dur = ev.target.getDuration();
                  if (dur > 0 && cur > 0) setProgress(a.id, ep.videoId, Math.min(cur / dur, 1));
                } catch (e) {}
              }, 5000);
            },
            onStateChange: function (ev) {
              if (window.YT && ev.data === window.YT.PlayerState.ENDED) {
                setProgress(a.id, ep.videoId, 1);
                var auto = loadJSON('nimeku:autoplayNext', true) !== false;
                if (auto && next) { toast('Episode selesai — lanjut episode berikutnya ▶'); location.hash = watchHash(a.id, src.id, next.season.id, next.ep.videoId); }
                else toast('Episode selesai 🎉');
              }
            }
          }
        });
      } catch (e) { fallbackIframe(); }
    }).catch(function () { fallbackIframe(); });
  }

  /* ---------- navigasi utama ---------- */
  function goSection(name) {
    if (name === 'home') { stopHeroTimer(); location.hash = '#/'; window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    var doScroll = function () {
      var el = document.getElementById(name);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (name === 'katalog') { var s = document.getElementById('searchInput'); if (s) setTimeout(function () { s.focus({ preventScroll: true }); }, 600); }
    };
    if (parseHash().path.length) { location.hash = '#/'; setTimeout(doScroll, 120); }
    else doScroll();
  }
  $$('[data-nav]').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('.mnav').forEach(function (x) { x.classList.toggle('on', x === b); });
      goSection(b.getAttribute('data-nav'));
    });
  });
  setActiveNav('home');

  render();
})();
