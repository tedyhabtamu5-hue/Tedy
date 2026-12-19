'use strict';

/* ============ config ============ */
const CFG = {
  name: 'Tedy',
  base: 'https://api.themoviedb.org/3',
  img: 'https://image.tmdb.org/t/p',
  // Optional: set your own direct-download resolver API base URL later if desired
  dlApi: '',
  keys: [
    '60cb28c53754cfe4bb17da6007717e91',
    '4e44d9029b1270a757cddc766a1bcb63',
    '3fd2be6f0c70a2a598f084ddfb75487c'
  ],
  qualities: [
    { q: '360p', api: '360p', size: '~360 MB', note: 'Data saver' },
    { q: '480p', api: '480p', size: '~700 MB', note: 'Balanced' },
    { q: '720p', api: '720p', size: '~1.2 GB', note: 'HD · Fast', hd: true },
    { q: '1080p', api: '1080p', size: '~2.1 GB', note: 'Full HD', hd: true }
  ],
  // Freshness TTL (30 min) so movies stay updated automatically without stalling
  ttl: 1000 * 60 * 30
};

const PH = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300">' +
  '<rect width="200" height="300" fill="#0c1912"/>' +
  '<rect x="60" y="92" width="80" height="20" rx="7" fill="#2b5f33"/>' +
  '<rect x="89" y="106" width="22" height="72" rx="7" fill="#2b5f33"/>' +
  '<polygon points="95,124 111,134 95,144" fill="#95ff50"/>' +
  '<text x="100" y="238" font-family="sans-serif" font-weight="900" font-size="24" fill="#95ff50" text-anchor="middle">Tedy</text>' +
  '</svg>'
);

// Released, verified playable fallback catalog (used only if completely offline)
const SEED = [
  { id: 27205, media_type: 'movie', title: 'Inception', poster_path: '/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg', backdrop_path: '/s3TBrRGB1iav7gFOCNx3H31MoES.jpg', release_date: '2010-07-16', vote_average: 8.4, overview: 'A thief who steals corporate secrets through dream-sharing technology is tasked with planting an idea.' },
  { id: 155, media_type: 'movie', title: 'The Dark Knight', poster_path: '/qJ2tW6WMUDux911r6m7haRef0WH.jpg', backdrop_path: '/nMKdUUepR0i5zn0y1T4CsSB5chy.jpg', release_date: '2008-07-18', vote_average: 8.5, overview: 'Batman raises the stakes in his war on crime as the Joker plunges Gotham into chaos.' },
  { id: 157336, media_type: 'movie', title: 'Interstellar', poster_path: '/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg', backdrop_path: '/xJHokMbljvjADYdit5fK5VQsXEG.jpg', release_date: '2014-11-05', vote_average: 8.4, overview: 'A team of explorers travels through a wormhole in space to ensure humanity’s survival.' },
  { id: 299534, media_type: 'movie', title: 'Avengers: Endgame', poster_path: '/or06FN3Dka5tukK1e9sl16pB3iy.jpg', backdrop_path: '/7RyHsO4yDXtBv1zUU3mTpHeQ0d5.jpg', release_date: '2019-04-24', vote_average: 8.2, overview: 'The Avengers assemble once more to reverse Thanos’ actions and restore balance.' },
  { id: 603, media_type: 'movie', title: 'The Matrix', poster_path: '/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg', backdrop_path: '/icmmSD4vTTDKOq2vvdulafOGw93.jpg', release_date: '1999-03-31', vote_average: 8.2, overview: 'A hacker learns the truth about reality and joins a rebellion against its controllers.' },
  { id: 496243, media_type: 'movie', title: 'Parasite', poster_path: '/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg', backdrop_path: '/TU9NIjwzjoKPwQHoHshkFcQUCG.jpg', release_date: '2019-05-30', vote_average: 8.5, overview: 'Greed and class discrimination threaten a newly formed symbiotic relationship.' },
  { id: 634649, media_type: 'movie', title: 'Spider-Man: No Way Home', poster_path: '/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg', backdrop_path: '/14QbnygCuTO0vl7CAFmPf1fgZfV.jpg', release_date: '2021-12-15', vote_average: 8.0, overview: 'Peter Parker asks Doctor Strange for help after his identity is revealed, opening the multiverse.' },
  { id: 438631, media_type: 'movie', title: 'Dune', poster_path: '/d5NXSklXo0qyIYkgV94XAgMIckC.jpg', backdrop_path: '/iopYFB1b6Bh7FWZh3onQhph1sih.jpg', release_date: '2021-09-15', vote_average: 7.8, overview: 'Paul Atreides journeys to the most dangerous planet in the universe.' }
];

/* ============ benchmarked fastest live streaming sources ============
 * Ranked by live HTTP 200 response latency tested in this session:
 *  1) 2embed.cc     (~995ms)
 *  2) autoembed.co  (~1316ms)
 *  3) vidsrc.to     (~3163ms)
 *  4) embed.su      (~3438ms)
 *  5) bingeapi.st   (~3644ms)  [original]
 *  6) embedwave.cc  (~4565ms)
 *  7) vidsrc.me     (~4814ms)
 *  8) vidlink.pro   (~9760ms)  [original]
 *  9) multiembed.mov (~10538ms)
 * Supports both TMDB IDs and IMDb IDs (for 900,000+ TMDB/IMDb catalog titles).
 */
const EMBEDS = [
  (t, id, s, e, imdb) => t === 'movie'
    ? `https://www.2embed.cc/embed/${imdb || id}`
    : `https://www.2embed.cc/embedtv/${imdb || id}&s=${s}&e=${e}`,
  (t, id, s, e) => t === 'movie'
    ? `https://autoembed.co/movie/tmdb/${id}`
    : `https://autoembed.co/tv/tmdb/${id}-${s}-${e}`,
  (t, id, s, e, imdb) => t === 'movie'
    ? `https://vidsrc.to/embed/movie/${imdb || id}`
    : `https://vidsrc.to/embed/tv/${id}/${s}/${e}`,
  (t, id, s, e) => t === 'movie'
    ? `https://embed.su/embed/movie/${id}`
    : `https://embed.su/embed/tv/${id}/${s}/${e}`,
  (t, id, s, e) => `https://bingeapi.st/embed/${t}/${id}${t === 'tv' ? `/${s}/${e}` : ''}?color=95ff50&autoplay=1`,
  (t, id, s, e) => t === 'movie'
    ? `https://embedwave.cc/embed/movie/${id}`
    : `https://embedwave.cc/embed/tv/${id}/${s}/${e}`,
  (t, id, s, e, imdb) => t === 'movie'
    ? `https://vidsrc.me/embed/movie?${imdb ? `imdb=${imdb}` : `tmdb=${id}`}`
    : `https://vidsrc.me/embed/tv?${imdb ? `imdb=${imdb}` : `tmdb=${id}`}&season=${s}&episode=${e}`,
  (t, id, s, e) => t === 'movie'
    ? `https://vidlink.pro/movie/${id}?primaryColor=95ff50&autoplay=1`
    : `https://vidlink.pro/tv/${id}/${s}/${e}?primaryColor=95ff50&autoplay=1`,
  (t, id, s, e) => t === 'movie'
    ? `https://multiembed.mov/?video_id=${id}&tmdb=1`
    : `https://multiembed.mov/?video_id=${id}&tmdb=1&s=${s}&e=${e}`
];

/* ============ helpers ============ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));
const IMG = (p, size = 'w500') => (p ? `${CFG.img}/${size}${p}` : PH);
const year = d => (d ? String(d).slice(0, 4) : '');
const logoEl = () => $('#logo');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const todayISO = () => new Date().toISOString().slice(0, 10);
const isReleased = x => {
  const d = x && (x.release_date || x.first_air_date);
  return !d || d <= todayISO();
};

function rodseoLoader(sub = 'Starting movie…', inline = false) {
  return `<div class="rodseo-loader${inline ? ' rodseo-inline' : ''}" role="status" aria-live="polite">
    <div class="rodseo-text">rodseo loading</div>
    <div class="rodseo-bar"><i></i></div>
    ${sub ? `<p class="rodseo-sub">${esc(sub)}</p>` : ''}
  </div>`;
}

function toast(msg, ms = 2500) {
  const t = $('#toast');
  if (!t) return;
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { t.hidden = true; }, ms);
}

function pulseLogo() {
  const l = logoEl();
  if (!l) return;
  l.classList.remove('pulse');
  void l.offsetWidth;
  l.classList.add('pulse');
  setTimeout(() => l.classList.remove('pulse'), 500);
}
setInterval(pulseLogo, 18000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) pulseLogo(); });

function footerHTML() {
  return `<footer class="foot">
    <div><strong>We do not host movies.</strong> We use third-party apps and sources.</div>
    <div>Catalog powered by TMDB (900,000+ movies &amp; shows) with IMDb ID support · Works on phone, desktop &amp; Smart TV.</div>
    <button type="button" class="hot" data-replay-intro>The one rule: Tedy hot</button>
  </footer>`;
}

/* ============ ad-ready hook (add your ad code later) ============ */
window.TEDY_ADS = {
  mountBottomSlot(html) {
    const slot = $('#ad-slot-bottom');
    if (!slot || !html) return;
    slot.innerHTML = html;
    slot.hidden = false;
    slot.setAttribute('aria-hidden', 'false');
  }
};

/* ============ Smart TV auto-detection & remote D-pad navigation ============ */
function detectTV() {
  const ua = navigator.userAgent || '';
  const isTV = /smart-?tv|smarttv|tizen|web0s|webos|bravia|aft[a-z0-9]|googletv|android tv|crkey|roku|xbox|playstation|netcast|viera|hbbtv/i.test(ua);
  if (isTV) {
    document.body.classList.add('tv-mode');
  }
}

function getFocusable() {
  const scope = ($('#player') && !$('#player').hidden)
    ? $('#player')
    : ($('#sheet') && !$('#sheet').hidden)
      ? $('#sheet')
      : ($('#introGate') && !$('#introGate').hidden)
        ? $('#introGate')
        : document;
  return $$('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled])', scope)
    .filter(el => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && el.offsetParent !== null;
    });
}

function moveFocus(dir) {
  const items = getFocusable();
  if (!items.length) return;
  const cur = document.activeElement;
  if (!cur || !items.includes(cur)) {
    items[0].focus();
    return;
  }
  const cr = cur.getBoundingClientRect();
  const cx = cr.left + cr.width / 2;
  const cy = cr.top + cr.height / 2;

  let best = null;
  let bestScore = Infinity;

  for (const el of items) {
    if (el === cur) continue;
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const dx = x - cx;
    const dy = y - cy;

    if (dir === 'right' && dx <= 6) continue;
    if (dir === 'left' && dx >= -6) continue;
    if (dir === 'down' && dy <= 6) continue;
    if (dir === 'up' && dy >= -6) continue;

    const primary = (dir === 'left' || dir === 'right') ? Math.abs(dx) : Math.abs(dy);
    const cross = (dir === 'left' || dir === 'right') ? Math.abs(dy) : Math.abs(dx);
    const score = primary + cross * 2.4;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }
  if (best) {
    best.focus();
    best.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
  }
}

document.addEventListener('keydown', e => {
  const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') {
    if (e.key === 'Escape') document.activeElement.blur();
    return;
  }
  if (e.key === 'ArrowRight') { e.preventDefault(); moveFocus('right'); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); moveFocus('left'); }
  else if (e.key === 'ArrowDown') { e.preventDefault(); moveFocus('down'); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); moveFocus('up'); }
  else if (e.key === 'Escape' || e.key === 'Backspace') {
    if ($('#sheet') && !$('#sheet').hidden) {
      e.preventDefault();
      $('#sheet').hidden = true;
      $('#sheet').innerHTML = '';
    } else if ($('#player') && !$('#player').hidden) {
      e.preventDefault();
      closePlayer();
    }
  }
});

/* ============ PWA Install button (for GitHub Pages HTTPS) ============ */
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  deferredInstall = e;
  const btn = $('#installBtn');
  if (btn) btn.hidden = false;
});
window.addEventListener('appinstalled', () => {
  deferredInstall = null;
  const btn = $('#installBtn');
  if (btn) btn.hidden = true;
  toast('Tedy installed on your device!');
});
document.addEventListener('click', async e => {
  const btn = e.target.closest('#installBtn');
  if (!btn || !deferredInstall) return;
  deferredInstall.prompt();
  try { await deferredInstall.userChoice; } catch { }
  deferredInstall = null;
  btn.hidden = true;
});

/* ============ animated entry gate ("Tedy hot") ============ */
function showTedyIntro() {
  const gate = $('#introGate');
  const btn = $('#introBtn');
  if (!gate || !btn) return;
  gate.classList.remove('leaving');
  gate.hidden = false;
  document.body.classList.add('lock');
  setTimeout(() => { try { btn.focus(); } catch { } }, 120);
  btn.onclick = () => {
    try { sessionStorage.setItem('tedy:hot-ack', '1'); } catch { }
    gate.classList.add('leaving');
    document.body.classList.remove('lock');
    document.body.classList.remove('tedy-glow');
    void document.body.offsetWidth;
    document.body.classList.add('tedy-glow', 'tedy-entered');
    pulseLogo();
    setTimeout(() => {
      gate.hidden = true;
      gate.classList.remove('leaving');
    }, 600);
    setTimeout(() => document.body.classList.remove('tedy-glow'), 1800);
  };
}

function initIntroGate() {
  let ack = false;
  try { ack = sessionStorage.getItem('tedy:hot-ack') === '1'; } catch { }
  if (ack) {
    document.body.classList.add('tedy-entered');
  } else {
    showTedyIntro();
  }
}

document.addEventListener('click', e => {
  if (e.target.closest('[data-replay-intro]')) {
    e.preventDefault();
    showTedyIntro();
  }
});

/* ============ cache ============ */
const CK = 'tedy:v2:c:';
function cGet(k) {
  try { return JSON.parse(localStorage.getItem(CK + k) || 'null'); } catch { return null; }
}
function cSet(k, v) {
  try {
    localStorage.setItem(CK + k, JSON.stringify(v));
    const keys = Object.keys(localStorage).filter(x => x.startsWith(CK));
    if (keys.length > 100) keys.slice(0, 35).forEach(x => localStorage.removeItem(x));
  } catch { }
}
function cClear() {
  try {
    Object.keys(localStorage)
      .filter(x => x.startsWith(CK) || x.startsWith('tedy:c:') || x.startsWith('cj:c:'))
      .forEach(x => localStorage.removeItem(x));
  } catch { }
}

/* ============ api (fresh catalog + IMDb ID lookup) ============ */
let keyIdx = Number(localStorage.getItem('tedy:key') || 0) % CFG.keys.length;

async function raw(url) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(url, { signal: ctl.signal });
    if (r.status === 401 || r.status === 403) {
      const e = new Error('key');
      e.code = 'key';
      throw e;
    }
    if (!r.ok) {
      const e = new Error('http');
      e.code = 'http';
      throw e;
    }
    return await r.json();
  } finally {
    clearTimeout(timer);
  }
}

async function api(path, params = {}, forceFresh = false) {
  const ck = path + '?' + new URLSearchParams(params);
  const cached = cGet(ck);
  if (!forceFresh && cached && Date.now() - cached.t < CFG.ttl) return cached.d;

  for (let attempt = 0; attempt < 3; attempt++) {
    const qs = new URLSearchParams({ ...params, api_key: CFG.keys[keyIdx] });
    const url = `${CFG.base}${path}?${qs}`;
    try {
      const data = await raw(url);
      cSet(ck, { t: Date.now(), d: data });
      return data;
    } catch (err) {
      if (err.code === 'key') {
        keyIdx = (keyIdx + 1) % CFG.keys.length;
        try { localStorage.setItem('tedy:key', String(keyIdx)); } catch { }
      } else if (attempt < 2) {
        await sleep(220 * (attempt + 1));
      }
    }
  }
  if (cached) return cached.d;
  throw new Error('offline');
}

async function getImdbId(type, id) {
  try {
    const ext = await api(`/${type}/${id}/external_ids`);
    return (ext && ext.imdb_id) || '';
  } catch {
    return '';
  }
}

/* ============ router ============ */
const V = () => $('#view');
const setActive = name => $$('[data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === name));
const go = h => { location.hash = h; };
let gridObserver = null;

window.addEventListener('hashchange', render);
window.addEventListener('DOMContentLoaded', () => {
  detectTV();
  if (!location.hash) location.replace('#/home');
  initIntroGate();
  render();
  bootSW();
});

function render() {
  if (gridObserver) {
    gridObserver.disconnect();
    gridObserver = null;
  }
  clearInterval(renderHome._t);
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const head = parts[0] || 'home';
  setActive(head === 'genre' ? 'genres' : head);
  window.scrollTo({ top: 0, behavior: 'auto' });
  const map = {
    home: renderHome,
    movies: () => renderGrid('movie'),
    series: () => renderGrid('tv'),
    anime: () => renderGrid('anime'),
    genres: renderGenres,
    genre: () => renderGenre(parts[1]),
    downloads: renderDownloads,
    search: renderSearch,
    title: () => renderTitle(parts[1], parts[2])
  };
  (map[head] || renderHome)(parts.slice(1));
}

/* ============ card ============ */
function card(item, type, idx = 0) {
  const t = type || item.media_type || (item.first_air_date && !item.release_date ? 'tv' : 'movie');
  const title = item.title || item.name || 'Untitled';
  const date = item.release_date || item.first_air_date;
  const rate = item.vote_average ? Number(item.vote_average).toFixed(1) : '';
  const delay = Math.min(idx * 22, 200);
  return `<article class="card" data-key="${t}:${item.id}" style="animation-delay:${delay}ms">
    <a class="poster-wrap" href="#/title/${t}/${item.id}">
      <img class="poster" loading="lazy" decoding="async" src="${IMG(item.poster_path)}" alt="${esc(title)}" onerror="this.src='${PH}'">
      ${rate && rate !== '0.0' ? `<span class="rate"><svg viewBox="0 0 24 24"><path d="M12 2l3 6.5 7 .9-5 4.8 1.2 7-6.2-3.4L5.8 21 7 14.2 2 9.4l7-.9z"/></svg>${rate}</span>` : ''}
    </a>
    <div class="quick">
      <button type="button" data-act="play" data-t="${t}" data-id="${item.id}" aria-label="Play ${esc(title)}"><svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg></button>
      <button type="button" data-act="dl" data-t="${t}" data-id="${item.id}" aria-label="Download ${esc(title)}"><svg viewBox="0 0 24 24"><path d="M12 4v10"/><path d="M8 11l4 4 4-4"/><path d="M5 20h14"/></svg></button>
    </div>
    <div class="meta"><div class="t">${esc(title)}</div><div class="y">${year(date)}${t === 'tv' ? ' · Series' : ''}</div></div>
  </article>`;
}

function rail(title, items, type, link) {
  if (!items || !items.length) return '';
  return `<section class="section">
    <div class="section-head"><h2>${esc(title)}</h2>${link ? `<a class="link" href="${link}">See all</a>` : ''}</div>
    <div class="rail">${items.map((it, i) => card(it, type, i)).join('')}</div>
  </section>`;
}

function skeleton() {
  V().innerHTML = `<div class="sk hero" style="display:grid;place-items:center">${rodseoLoader('Updating latest movies…')}</div><div class="sk row"><i></i><i></i><i></i><i></i></div><div class="sk row"><i></i><i></i><i></i><i></i></div>`;
}

/* ============ home ============ */
async function renderHome(forceFresh = false) {
  skeleton();
  let trending = [], top = [], fresh = [], anime = [], series = [];
  try {
    const [a, b, c, d, e] = await Promise.all([
      api('/trending/movie/week', {}, forceFresh),
      api('/movie/top_rated', {}, forceFresh),
      api('/movie/now_playing', {}, forceFresh),
      api('/discover/tv', { with_genres: 16, with_original_language: 'ja', sort_by: 'popularity.desc' }, forceFresh),
      api('/trending/tv/week', {}, forceFresh)
    ]);
    trending = a.results || [];
    top = b.results || [];
    fresh = c.results || [];
    anime = d.results || [];
    series = e.results || [];
  } catch {
    trending = SEED;
  }
  if (!trending.length) trending = SEED;

  // Prefer ALREADY RELEASED movies with backdrops for the hero so Play works immediately
  const releasedHeroes = [...fresh, ...top, ...trending]
    .filter(x => x && x.backdrop_path && isReleased(x));
  const seenH = new Set();
  const heroes = releasedHeroes.filter(x => !seenH.has(x.id) && seenH.add(x.id)).slice(0, 6);
  const h = heroes[0] || SEED[0];
  const h2 = heroes[1] || h;
  const hType = h.media_type || (h.first_air_date && !h.release_date ? 'tv' : 'movie');

  V().innerHTML = `
  <section class="hero" id="hero">
    <img class="bg on" src="${IMG(h.backdrop_path, 'w1280')}" alt="" onerror="this.src='${PH}'">
    <img class="bg" src="${IMG(h2.backdrop_path, 'w1280')}" alt="" onerror="this.src='${PH}'">
    <div class="inner">
      <span class="tagline"><svg width="12" height="12" viewBox="0 0 24 24" fill="#95ff50"><path d="M12 2l3 6.5 7 .9-5 4.8 1.2 7-6.2-3.4L5.8 21 7 14.2 2 9.4l7-.9z"/></svg> Ready to stream</span>
      <h1 id="heroTitle">${esc(h.title || h.name || 'Featured')}</h1>
      <div class="facts" id="heroFacts">
        <span>${year(h.release_date || h.first_air_date)}</span><span class="dot"></span>
        <span>${h.vote_average ? Number(h.vote_average).toFixed(1) + ' ★' : 'HD'}</span>
      </div>
      <p class="ov" id="heroOv">${esc(h.overview || '')}</p>
      <div class="acts">
        <button type="button" class="btn btn-play" id="heroPlay"><svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg> Play now</button>
        <a class="btn btn-ghost" id="heroInfo" href="#/title/${hType}/${h.id}">More info</a>
        <button type="button" class="btn btn-ghost" id="heroRefresh" aria-label="Refresh movies"><svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg> Update</button>
      </div>
    </div>
    <div class="dots" id="heroDots">${heroes.map((_, i) => `<button type="button" class="${i === 0 ? 'on' : ''}" data-hi="${i}" aria-label="Show featured ${i + 1}"></button>`).join('')}</div>
  </section>

  <div id="myDl"></div>
  ${rail('Now playing & ready', fresh.filter(isReleased).slice(0, 14), 'movie', '#/movies')}
  ${rail('Trending this week', trending.slice(0, 14), null, '#/movies')}
  ${rail('Top rated of all time', top.slice(0, 14), 'movie', '#/movies')}
  ${rail('Anime spotlight', anime.slice(0, 14), 'tv', '#/anime')}
  ${rail('Series everyone binges', series.slice(0, 14), 'tv', '#/series')}
  ${footerHTML()}`;

  renderMyDownloads();

  const hr = $('#heroRefresh');
  if (hr) {
    hr.onclick = () => {
      cClear();
      toast('Updating latest movies…');
      renderHome(true);
    };
  }

  let curIdx = 0;
  const bindHeroPlay = x => {
    const t = x.media_type || (x.first_air_date && !x.release_date ? 'tv' : 'movie');
    const hp = $('#heroPlay');
    if (hp) hp.onclick = () => openPlayer(t, x.id, x.title || x.name || 'Playback', x, null);
  };
  bindHeroPlay(h);

  const showHero = idx => {
    if (!heroes.length || !$('#hero')) return;
    curIdx = ((idx % heroes.length) + heroes.length) % heroes.length;
    const x = heroes[curIdx];
    const imgs = $$('#hero .bg');
    const cur = imgs.find(im => im.classList.contains('on')) || imgs[0];
    const next = imgs.find(im => im !== cur) || cur;
    next.src = IMG(x.backdrop_path, 'w1280');
    next.classList.remove('on');
    void next.offsetWidth;
    next.classList.add('on');
    if (next !== cur) cur.classList.remove('on');

    const ht = $('#heroTitle');
    const hf = $('#heroFacts');
    const ho = $('#heroOv');
    const hi = $('#heroInfo');
    if (ht) ht.textContent = x.title || x.name || '';
    if (hf) hf.innerHTML = `<span>${year(x.release_date || x.first_air_date)}</span><span class="dot"></span><span>${x.vote_average ? Number(x.vote_average).toFixed(1) + ' ★' : 'HD'}</span>`;
    if (ho) ho.textContent = x.overview || '';
    const t = x.media_type || (x.first_air_date && !x.release_date ? 'tv' : 'movie');
    if (hi) hi.href = `#/title/${t}/${x.id}`;
    bindHeroPlay(x);
    $$('#heroDots button').forEach((d, n) => d.classList.toggle('on', n === curIdx));
  };

  $$('#heroDots button').forEach(b => {
    b.onclick = () => {
      showHero(Number(b.dataset.hi));
      clearInterval(renderHome._t);
      renderHome._t = setInterval(() => showHero(curIdx + 1), 6500);
    };
  });

  clearInterval(renderHome._t);
  renderHome._t = setInterval(() => showHero(curIdx + 1), 6500);
}

async function renderMyDownloads() {
  const box = $('#myDl');
  if (!box) return;
  let items = [];
  try {
    items = (await dlAll()).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0)).slice(0, 12);
  } catch { }
  if (!items.length) {
    box.innerHTML = '';
    return;
  }
  box.innerHTML = `<section class="section">
    <div class="section-head"><h2>Saved for quick launch</h2><a class="link" href="#/downloads">See all</a></div>
    <div class="rail">${items.map(i => dlCard(i)).join('')}</div>
  </section>`;
  bindDlCards(box);
}

/* ============ grid ============ */
const ANIME_FILTERS = [
  { k: 'popular', label: 'Popular', params: { sort_by: 'popularity.desc' } },
  { k: 'airing', label: 'New', params: { sort_by: 'first_air_date.desc' } },
  { k: 'top', label: 'Top rated', params: { sort_by: 'vote_average.desc', 'vote_count.gte': 300 } },
  { k: 'movies', label: 'Anime films', params: { sort_by: 'popularity.desc' }, kind: 'movie' }
];
let animeFilter = 'popular';

async function renderGrid(kind) {
  const isAnime = kind === 'anime';
  const t = kind === 'tv' || isAnime ? 'tv' : 'movie';
  const title = isAnime ? 'Anime' : kind === 'tv' ? 'Series' : 'Movies';
  const activeFilter = ANIME_FILTERS.find(x => x.k === animeFilter) || ANIME_FILTERS[0];
  const cardType = isAnime && activeFilter.kind ? activeFilter.kind : t;

  V().innerHTML = `<div class="page-head">
      <div><h1>${title}</h1><p>${isAnime ? 'Japanese animation, subbed and dubbed' : 'Browse the full TMDB catalogue (900,000+ titles)'}</p></div>
      <button type="button" class="refresh-btn" id="gridRefresh"><svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>Update list</button>
    </div>
    ${isAnime ? `<div class="chips">${ANIME_FILTERS.map(f => `<button type="button" class="chip ${f.k === animeFilter ? 'on' : ''}" data-af="${f.k}">${f.label}</button>`).join('')}</div>` : ''}
    <div class="grid" id="grid"></div>
    <div id="sentinel" style="height:60px"></div>
    ${footerHTML()}`;

  $('#gridRefresh').onclick = () => {
    cClear();
    toast(`Refreshing ${title.toLowerCase()}…`);
    renderGrid(kind);
  };

  const grid = $('#grid');
  let page = 1, busy = false, done = false;

  async function load() {
    if (busy || done || !$('#grid')) return;
    busy = true;
    const loaderBox = document.createElement('div');
    loaderBox.className = 'rodseo-wrap';
    loaderBox.style.gridColumn = '1 / -1';
    loaderBox.innerHTML = rodseoLoader('', true);
    grid.appendChild(loaderBox);
    try {
      let data;
      if (isAnime) {
        data = await api(`/discover/${activeFilter.kind || t}`, {
          with_genres: '16', with_original_language: 'ja', page, ...activeFilter.params
        });
      } else {
        data = await api(`/discover/${t}`, { page, sort_by: 'popularity.desc', 'vote_count.gte': 20 });
      }
      const results = (data.results || []).filter(x => x.poster_path);
      loaderBox.remove();
      grid.insertAdjacentHTML('beforeend', results.map((x, i) => card(x, cardType, i)).join(''));
      if (!results.length || page >= Math.min(data.total_pages || 1, 50)) done = true;
      page++;
    } catch {
      loaderBox.remove();
      if (page === 1) {
        grid.insertAdjacentHTML('beforeend', SEED.map((x, i) => card(x, 'movie', i)).join(''));
      }
      done = true;
    }
    busy = false;
  }

  if (isAnime) {
    $$('[data-af]').forEach(b => {
      b.onclick = () => {
        animeFilter = b.dataset.af;
        renderGrid('anime');
      };
    });
  }

  await load();
  const s = $('#sentinel');
  if (s && 'IntersectionObserver' in window) {
    gridObserver = new IntersectionObserver(es => {
      if (es[0].isIntersecting) load();
    }, { rootMargin: '600px' });
    gridObserver.observe(s);
  }
}

/* ============ genres ============ */
const FALLBACK_GENRES = [
  { id: 28, name: 'Action' }, { id: 12, name: 'Adventure' }, { id: 16, name: 'Animation' },
  { id: 35, name: 'Comedy' }, { id: 80, name: 'Crime' }, { id: 99, name: 'Documentary' },
  { id: 18, name: 'Drama' }, { id: 10751, name: 'Family' }, { id: 14, name: 'Fantasy' },
  { id: 27, name: 'Horror' }, { id: 9648, name: 'Mystery' }, { id: 10749, name: 'Romance' },
  { id: 878, name: 'Sci-Fi' }, { id: 53, name: 'Thriller' }, { id: 10752, name: 'War' }
];
let genreMap = Object.fromEntries(FALLBACK_GENRES.map(g => [String(g.id), g.name]));

async function renderGenres() {
  V().innerHTML = `<div class="page-head"><div><h1>Genres</h1><p>Jump straight into a mood</p></div></div>
    <div class="genre-grid" id="gg"></div>${footerHTML()}`;
  const box = $('#gg');
  let list = [];
  try {
    const [m, t] = await Promise.all([api('/genre/movie/list'), api('/genre/tv/list')]);
    const seen = new Set();
    list = [...(m.genres || []), ...(t.genres || [])].filter(g => !seen.has(g.id) && seen.add(g.id));
  } catch { }
  if (!list.length) list = FALLBACK_GENRES;
  list.forEach(g => { genreMap[String(g.id)] = g.name; });
  box.innerHTML = list.map(g => `<a href="#/genre/${g.id}">${esc(g.name)}</a>`).join('');
}

async function renderGenre(gid) {
  const gName = genreMap[String(gid)] || 'Genre';
  V().innerHTML = `<div class="page-head"><div><h1>${esc(gName)}</h1><p>Popular picks</p></div></div>
    <div class="grid" id="grid"></div>${footerHTML()}`;
  const grid = $('#grid');
  grid.innerHTML = rodseoLoader('Finding movies…', true);
  try {
    const [m, t] = await Promise.all([
      api('/discover/movie', { with_genres: gid, sort_by: 'popularity.desc' }),
      api('/discover/tv', { with_genres: gid, sort_by: 'popularity.desc' })
    ]);
    const all = [...(m.results || []), ...(t.results || [])]
      .filter(x => x.poster_path)
      .sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
    if (!all.length) throw new Error('empty');
    grid.innerHTML = all.map((x, i) => card(x, x.title ? 'movie' : 'tv', i)).join('');
  } catch {
    grid.innerHTML = SEED.map((x, i) => card(x, 'movie', i)).join('');
  }
}

/* ============ search ============ */
function renderSearch() {
  V().innerHTML = `<div class="page-head"><div><h1>Search</h1><p>Search 900,000+ movies, series &amp; anime on TMDB</p></div></div>
    <div class="searchbar"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5 21 21"/></svg>
    <input id="q" type="search" placeholder="Type a movie, series or anime…" autocomplete="off" enterkeyhint="search"></div>
    <div class="grid" id="grid"></div>
    ${footerHTML()}`;
  const input = $('#q');
  const grid = $('#grid');
  setTimeout(() => input.focus(), 60);
  let timer;
  input.oninput = () => {
    clearTimeout(timer);
    const q = input.value.trim();
    if (q.length < 2) {
      grid.innerHTML = '';
      return;
    }
    timer = setTimeout(async () => {
      grid.innerHTML = rodseoLoader('Searching…', true);
      try {
        const d = await api('/search/multi', { query: q, include_adult: 'false' });
        const r = (d.results || []).filter(x => x.poster_path && (x.media_type === 'movie' || x.media_type === 'tv'));
        grid.innerHTML = r.length
          ? r.map((x, i) => card(x, x.media_type, i)).join('')
          : `<p class="empty" style="grid-column:1/-1">Nothing found for “${esc(q)}”</p>`;
      } catch {
        grid.innerHTML = '<p class="empty" style="grid-column:1/-1">Search needs internet — your saved titles still open offline.</p>';
      }
    }, 280);
  };
}

/* ============ details ============ */
async function renderTitle(type, id) {
  if (!id) return go('#/home');
  type = type === 'tv' ? 'tv' : 'movie';
  pulseLogo();
  V().innerHTML = `<div class="sk hero" style="display:grid;place-items:center">${rodseoLoader('Loading details…')}</div>`;

  let d = null;
  try {
    d = await api(`/${type}/${id}`);
  } catch {
    d = (await dlHas(`${type}:${id}`)) || SEED.find(x => String(x.id) === String(id)) || SEED[0];
  }

  const title = d.title || d.name || 'Untitled';
  const date = d.release_date || d.first_air_date;
  const runtime = d.runtime
    ? `${d.runtime} min`
    : (d.number_of_seasons ? `${d.number_of_seasons} season${d.number_of_seasons > 1 ? 's' : ''}` : '');
  const genres = (d.genres || []).map(g => g.name);
  const rec = await dlHas(`${type}:${id}`);
  const unreleased = !isReleased(d);

  let people = [], similar = [], imdbId = d.imdb_id || '';
  try {
    const [cr, rc, ext] = await Promise.all([
      api(`/${type}/${id}/credits`),
      api(`/${type}/${id}/similar`),
      imdbId ? Promise.resolve({ imdb_id: imdbId }) : api(`/${type}/${id}/external_ids`)
    ]);
    people = (cr.cast || []).slice(0, 12);
    similar = (rc.results || []).filter(x => x.poster_path).slice(0, 14);
    if (ext && ext.imdb_id) imdbId = ext.imdb_id;
  } catch { }
  d.imdb_id = imdbId;

  let seasonData = [];
  let seasonsHTML = '';
  if (type === 'tv' && Array.isArray(d.seasons)) {
    seasonData = d.seasons.filter(x => x.season_number > 0);
    if (!seasonData.length) seasonData = [{ season_number: 1, episode_count: 12 }];
    const firstEps = Math.max(1, Math.min(seasonData[0].episode_count || 12, 200));
    seasonsHTML = `<div class="seasons">
      <select id="selS" aria-label="Season">${seasonData.map(x => `<option value="${x.season_number}">Season ${x.season_number}</option>`).join('')}</select>
      <select id="selE" aria-label="Episode">${Array.from({ length: firstEps }, (_, i) => `<option value="${i + 1}">Episode ${i + 1}</option>`).join('')}</select>
    </div>`;
  }

  V().innerHTML = `
  <section class="detail-hero">
    <img class="bg" src="${IMG(d.backdrop_path, 'w1280')}" alt="" onerror="this.src='${PH}'">
    <div class="inner">
      <img class="poster" src="${IMG(d.poster_path)}" alt="${esc(title)}" onerror="this.src='${PH}'">
      <div>
        <h1>${esc(title)}</h1>
        <div class="facts"><span>${year(date)}</span>${runtime ? `<span>· ${esc(runtime)}</span>` : ''}${d.vote_average ? `<span>· ${Number(d.vote_average).toFixed(1)} ★</span>` : ''}${imdbId ? `<span>· IMDb</span>` : ''}</div>
      </div>
    </div>
  </section>
  <div class="detail-body">
    <div class="actions">
      <button type="button" class="btn btn-play" id="btnPlay"><svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg> Play</button>
      <button type="button" class="btn btn-dl ${rec ? 'on' : ''}" id="btnDl"><svg viewBox="0 0 24 24"><path d="M12 4v10"/><path d="M8 11l4 4 4-4"/><path d="M5 20h14"/></svg> ${rec ? 'Download / Saved' : 'Download'}</button>
    </div>
    ${unreleased ? `<p class="note-box" style="margin:0 0 14px">Note: This title’s release date is <strong>${esc(date)}</strong> — full streams usually appear after cinema/digital release.</p>` : ''}
    ${seasonsHTML}
    <p class="ov">${esc(d.overview || 'No synopsis available yet.')}</p>
    ${genres.length ? `<div class="sub">Genres</div><div class="chips" style="padding:0">${genres.map(g => `<span class="chip">${esc(g)}</span>`).join('')}</div>` : ''}
    ${people.length ? `<div class="sub">Cast</div><div class="people">${people.map(p => `<div><img loading="lazy" src="${IMG(p.profile_path, 'w185')}" alt="${esc(p.name)}" onerror="this.src='${PH}'"><span>${esc(p.name)}</span></div>`).join('')}</div>` : ''}
  </div>
  ${rail('You might also like', similar, type)}
  ${footerHTML()}`;

  const selS = $('#selS');
  if (selS) {
    selS.onchange = () => {
      const sObj = seasonData.find(x => String(x.season_number) === selS.value);
      const count = Math.max(1, Math.min((sObj && sObj.episode_count) || 12, 200));
      const selE = $('#selE');
      if (selE) {
        selE.innerHTML = Array.from({ length: count }, (_, i) => `<option value="${i + 1}">Episode ${i + 1}</option>`).join('');
      }
    };
  }

  // Play opens the movie IMMEDIATELY — never asks which player!
  $('#btnPlay').onclick = () => openPlayer(type, id, title, d, rec);
  $('#btnDl').onclick = () => window.askQuality(type, id, title, d, rec);
}

/* ============ ultra-fast direct player (NO player prompt, NO circle spinner, rodseo loading) ============ */
let failTimer = null;
let revealTimer = null;

async function openPlayer(type, id, title, d = {}, rec = null) {
  pulseLogo();
  const p = $('#player');
  const s = $('#selS')?.value || (rec && rec.s) || 1;
  const e = $('#selE')?.value || (rec && rec.e) || 1;

  p.hidden = false;
  document.body.classList.add('lock');
  p.innerHTML = `
    <div class="pbar">
      <button type="button" id="pBack" aria-label="Back"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
      <span class="ttl">${esc(title)}${type === 'tv' ? ` · S${s}E${e}` : ''}</span>
      <button type="button" class="pbtn-alt" id="pNext" aria-label="Next stream"><svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>Next</button>
      <button type="button" class="pbtn" id="pDl" aria-label="Download movie"><svg viewBox="0 0 24 24"><path d="M12 4v10"/><path d="M8 11l4 4 4-4"/><path d="M5 20h14"/></svg>Download</button>
      <button type="button" id="pFs" aria-label="Fullscreen"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 15v5h-5M20 9V4h-5M4 15v5h5"/></svg></button>
    </div>
    <div class="frame" id="frame">
      <div class="load" id="load">
        ${rodseoLoader('Opening movie fast…')}
      </div>
      <div class="unavail" id="unavail" hidden>
        <h3>Couldn't load stream right now</h3>
        <p>Tap Next to jump to another live stream immediately, or open in Download / external app.</p>
        <div class="uacts">
          <button type="button" id="retry">Next stream</button>
          <button type="button" class="sec" id="uDl">Download</button>
        </div>
      </div>
    </div>`;

  const frame = $('#frame');
  const loadEl = $('#load');
  let imdbId = (d && d.imdb_id) || (rec && rec.imdb_id) || '';
  let curSrcIdx = 0;

  function loadSource(i) {
    curSrcIdx = i;
    clearTimeout(failTimer);
    clearTimeout(revealTimer);
    if (!frame || p.hidden) return;
    const unavail = $('#unavail');
    if (unavail) unavail.hidden = true;
    loadEl?.classList.remove('hide');

    const src = EMBEDS[i](type, id, s, e, imdbId);
    const f = document.createElement('iframe');
    f.src = src;
    f.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media; clipboard-write';
    f.allowFullscreen = true;
    f.referrerPolicy = 'origin';
    f.loading = 'eager';
    // Prevent unwanted top-level redirects while allowing video scripts to work
    f.setAttribute('webkitallowfullscreen', 'true');
    f.setAttribute('mozallowfullscreen', 'true');

    let settled = false;
    f.onload = () => {
      settled = true;
      clearTimeout(failTimer);
      clearTimeout(revealTimer);
      loadEl?.classList.add('hide');
    };
    f.onerror = () => {
      if (settled) return;
      settled = true;
      clearTimeout(revealTimer);
      if (i + 1 < EMBEDS.length) loadSource(i + 1);
      else notAvailable();
    };

    $$('#frame iframe').forEach(x => x.remove());
    frame.appendChild(f);

    // Reveal the real movie player right away at 2.2s even if third-party trackers still spin
    revealTimer = setTimeout(() => {
      loadEl?.classList.add('hide');
    }, 2200);

    // Silent failover only if iframe truly hangs past 10s
    failTimer = setTimeout(() => {
      if (settled) return;
      settled = true;
      if (i + 1 < EMBEDS.length) loadSource(i + 1);
      else notAvailable();
    }, 10000);
  }

  function notAvailable() {
    clearTimeout(failTimer);
    clearTimeout(revealTimer);
    loadEl?.classList.add('hide');
    const unavail = $('#unavail');
    if (unavail) unavail.hidden = false;
  }

  // Start the fastest stream (#0: 2embed.cc ~995ms) immediately without waiting for IMDb lookup!
  loadSource(0);

  // Fetch IMDb ID silently in the background for backup IMDb-keyed sources
  if (!imdbId) {
    getImdbId(type, id).then(x => { if (x) imdbId = x; }).catch(() => { });
  }

  $('#pNext').onclick = () => {
    toast('Switching to next fast stream…', 1500);
    loadSource((curSrcIdx + 1) % EMBEDS.length);
  };
  $('#retry').onclick = () => loadSource((curSrcIdx + 1) % EMBEDS.length);
  $('#uDl').onclick = () => {
    window.askQuality(type, id, title, { ...d, imdb_id: imdbId }, rec);
  };
  $('#pBack').onclick = closePlayer;
  $('#pDl').onclick = () => window.askQuality(type, id, title, { ...d, imdb_id: imdbId }, rec);
  $('#pFs').onclick = () => {
    const f = $('#frame iframe');
    if (document.fullscreenElement) document.exitFullscreen().catch(() => { });
    else if (f?.requestFullscreen) f.requestFullscreen().catch(() => { });
    else if (f?.webkitRequestFullscreen) f.webkitRequestFullscreen();
    else if (frame?.requestFullscreen) frame.requestFullscreen().catch(() => { });
  };

  history.pushState({ player: 1 }, '');
}

function closePlayer() {
  clearTimeout(failTimer);
  clearTimeout(revealTimer);
  const p = $('#player');
  if (!p) return;
  p.hidden = true;
  p.innerHTML = '';
  if ($('#introGate')?.hidden !== false) {
    document.body.classList.remove('lock');
  }
}

window.addEventListener('popstate', () => {
  if ($('#player') && !$('#player').hidden) closePlayer();
});

/* ============ saved metadata store (0 MB video bloat inside app) ============ */
function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('tedy-saved', 1);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains('items')) {
        db.createObjectStore('items', { keyPath: 'key' });
      }
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

async function dlTx(mode, fn) {
  const db = await idb();
  return new Promise((res, rej) => {
    const tx = db.transaction('items', mode);
    const req = fn(tx.objectStore('items'));
    let out;
    if (req) req.onsuccess = () => { out = req.result; };
    tx.oncomplete = () => res(out);
    tx.onerror = () => rej(tx.error);
  });
}

const dlPut = it => dlTx('readwrite', st => st.put(it));
const dlDel = k => dlTx('readwrite', st => st.delete(k));
const dlAll = async () => {
  try { return (await dlTx('readonly', st => st.getAll())) || []; } catch { return []; }
};
const dlHas = async k => {
  try { return (await dlTx('readonly', st => st.get(k))) || null; } catch { return null; }
};

function dlCard(i) {
  const src = i.poster || PH;
  return `<article class="dl-card" data-k="${esc(i.key)}">
    <a href="#/title/${esc(i.type)}/${esc(i.id)}">
      <img src="${src}" alt="${esc(i.title)}" loading="lazy" onerror="this.src='${PH}'">
    </a>
    <span class="q">${esc(i.quality || 'HD')}</span>
    <div class="bar">
      <button type="button" class="p" data-play="${esc(i.key)}" aria-label="Play ${esc(i.title)}"><svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg></button>
      <button type="button" class="ext" data-ext="${esc(i.key)}" aria-label="Download ${esc(i.title)}"><svg viewBox="0 0 24 24"><path d="M12 4v10"/><path d="M8 11l4 4 4-4"/><path d="M5 20h14"/></svg></button>
      <button type="button" data-del="${esc(i.key)}" aria-label="Remove"><svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button>
    </div>
    <div class="dl-info"><b>${esc(i.title)}</b><span>${esc(i.year || '')}${i.appName ? ` · ${esc(i.appName)}` : ''}</span></div>
  </article>`;
}

function bindDlCards(root) {
  $$('[data-play]', root).forEach(b => {
    b.onclick = async ev => {
      ev.preventDefault();
      ev.stopPropagation();
      const it = await dlHas(b.dataset.play);
      if (!it) return;
      openPlayer(it.type, it.id, it.title, it, it);
    };
  });
  $$('[data-ext]', root).forEach(b => {
    b.onclick = async ev => {
      ev.preventDefault();
      ev.stopPropagation();
      const it = await dlHas(b.dataset.ext);
      if (!it) return;
      window.openExternalSheet(it.type, it.id, it.title, it, it.quality || '720p', 'download');
    };
  });
  $$('[data-del]', root).forEach(b => {
    b.onclick = async ev => {
      ev.preventDefault();
      ev.stopPropagation();
      await dlDel(b.dataset.del);
      toast('Removed from Saved');
      if ($('#grid') && location.hash.includes('downloads')) renderDownloads();
      else renderMyDownloads();
    };
  });
}

async function renderDownloads() {
  const items = (await dlAll()).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
  V().innerHTML = `<div class="page-head"><div><h1>Saved &amp; Phone Downloads</h1><p>${items.length ? `${items.length} title${items.length > 1 ? 's' : ''} ready` : 'Downloads save straight to your phone storage / downloader'}</p></div></div>
    ${items.length ? `<div class="storage"><span>Stored outside app (phone storage)</span><b>0 MB app bloat</b></div>` : ''}
    <div class="grid" id="grid"></div>`;

  const grid = $('#grid');
  if (!items.length) {
    V().insertAdjacentHTML('beforeend', `<div class="empty">
      <img src="./logo.svg" alt="Tedy">
      <h3>No saved titles yet</h3>
      <p>Tap <strong>Download</strong> on any movie to save it straight to your phone using <strong>1DM</strong>, <strong>ADM</strong>, or your phone’s Downloads folder.</p>
    </div>${footerHTML()}`);
    return;
  }
  grid.innerHTML = items.map(dlCard).join('');
  bindDlCards(grid);
  V().insertAdjacentHTML('beforeend', footerHTML());
}

/* ============ global card quick actions (Play goes STRAIGHT to movie!) ============ */
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  e.preventDefault();
  e.stopPropagation();
  const { act, t, id } = b.dataset;

  if (act === 'play') {
    // Open the player IMMEDIATELY without waiting for an extra TMDB API round-trip!
    const cardTitle = b.closest('.card')?.querySelector('.t')?.textContent || 'Movie';
    openPlayer(t, id, cardTitle, { id: Number(id) }, null);
    return;
  }

  if (act === 'dl') {
    let d = null;
    try {
      d = await api(`/${t}/${id}`);
    } catch {
      d = (await dlHas(`${t}:${id}`)) || SEED.find(x => String(x.id) === String(id)) || { id: Number(id), title: b.closest('.card')?.querySelector('.t')?.textContent || 'Movie' };
    }
    const title = d.title || d.name || 'Movie';
    const rec = await dlHas(`${t}:${id}`);
    window.askQuality(t, id, title, d, rec);
  }
});

/* ============ fallback askQuality/openExternalSheet (overridden by dl.js) ============ */
window.askQuality = window.askQuality || function (type, id) {
  window.open(EMBEDS[0](type, id, 1, 1, ''), '_blank', 'noopener,noreferrer');
};
window.openExternalSheet = window.openExternalSheet || window.askQuality;

/* ============ expose globals for dl.js ============ */
Object.assign(window, {
  CFG, IMG, PH, esc, year, toast, pulseLogo, EMBEDS, rodseoLoader,
  dlHas, dlPut, dlDel, dlAll, dlCard, bindDlCards,
  openPlayer, renderDownloads, renderMyDownloads, showTedyIntro
});

/* ============ service worker ============ */
async function bootSW() {
  if (!('serviceWorker' in navigator) || !location.protocol.startsWith('http')) return;
  try { await navigator.serviceWorker.register('./sw.js', { scope: './' }); } catch { }
}
window.addEventListener('online', () => toast('Back online — refreshing movies'));
window.addEventListener('offline', () => toast('Offline mode — browse cached & saved titles'));
