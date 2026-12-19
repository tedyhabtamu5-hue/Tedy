/* Tedy External Player & Fast Phone-Storage Launcher
 * Downloads never buffer inside the app — they hand off straight to SPlayer,
 * 1DM, ADM, VLC, MX Player, PLAYit, Android's auto-detected chooser, or your
 * phone's native browser/download manager.
 */
(() => {
  'use strict';
  if (window.__tedyDl) return;
  window.__tedyDl = true;

  const PREF_KEY = 'tedy:pref-app';

  const isAndroid = /android/i.test(navigator.userAgent || '');
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent || '');

  const playStoreUrl = pkg => `https://play.google.com/store/apps/details?id=${pkg}`;
  const safeName = (title, y, q) =>
    `Tedy - ${String(title || 'Movie').replace(/[\\/:*?"<>|]/g, '').trim()} (${y || 'x'}) [${q || '720p'}].mp4`;

  /* Verified live stream pages ordered by benchmarked speed (with IMDb ID support) */
  function liveSources(type, id, s, e, imdb) {
    const ss = s || 1;
    const ee = e || 1;
    if (Array.isArray(window.EMBEDS) && window.EMBEDS.length) {
      return window.EMBEDS.map(fn => fn(type, id, ss, ee, imdb || ''));
    }
    return type === 'movie'
      ? [
          `https://www.2embed.cc/embed/${imdb || id}`,
          `https://autoembed.co/movie/tmdb/${id}`,
          `https://vidsrc.to/embed/movie/${imdb || id}`,
          `https://embed.su/embed/movie/${id}`,
          `https://bingeapi.st/embed/movie/${id}?color=95ff50&autoplay=1`,
          `https://embedwave.cc/embed/movie/${id}`,
          `https://vidsrc.me/embed/movie?${imdb ? `imdb=${imdb}` : `tmdb=${id}`}`
        ]
      : [
          `https://www.2embed.cc/embedtv/${imdb || id}&s=${ss}&e=${ee}`,
          `https://autoembed.co/tv/tmdb/${id}-${ss}-${ee}`,
          `https://vidsrc.to/embed/tv/${id}/${ss}/${ee}`,
          `https://embed.su/embed/tv/${id}/${ss}/${ee}`,
          `https://bingeapi.st/embed/tv/${id}/${ss}/${ee}?color=95ff50&autoplay=1`
        ];
  }

  function stripProto(u) {
    return String(u).replace(/^https?:\/\//i, '');
  }

  function getScheme(u) {
    return /^http:\/\//i.test(u) ? 'http' : 'https';
  }

  function isDirectMedia(u) {
    return /\.(mp4|mkv|webm|m3u8|mpd|avi|mov)(\?|$)/i.test(String(u || ''));
  }

  /* Optional direct MP4/M3U8 resolver — only runs when CFG.dlApi is explicitly configured */
  async function fastResolveDirect(type, id, s, e, q) {
    const base = window.CFG && window.CFG.dlApi;
    if (!base) return null;
    const mq = ['360p', '480p', '720p', '1080p'].includes(q) ? q : '720p';
    const ep = `${base}/api/download/${type}/${id}${type === 'tv' ? `/${s || 1}/${e || 1}` : ''}?quality=${mq}`;
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 1600);
    try {
      const r = await fetch(ep, { signal: ctl.signal, headers: { accept: 'application/json' } });
      if (!r.ok) return null;
      const j = await r.json();
      const link =
        j.url ||
        j.download ||
        j.file ||
        (j.qualities && (j.qualities[mq] || j.qualities[q])) ||
        (Array.isArray(j.sources) && (j.sources.find(x => x.quality === mq) || j.sources[0])?.url);
      return link ? new URL(link, base).href : null;
    } catch {
      return null;
    } finally {
      clearTimeout(t);
    }
  }

  /* External apps registry (verified Google Play package names) */
  const APPS = [
    {
      id: '1dm',
      name: '1DM Fast Downloader',
      sub: 'MovieBox-style grabber — senses stream & saves to phone',
      tag: 'FAST DL',
      tagClass: 'hot',
      ico: '1D',
      icoClass: 'orange',
      rowClass: 'hot-dl',
      pkg: 'idm.internet.download.manager',
      launch(url) {
        if (isAndroid) {
          const fb = encodeURIComponent(playStoreUrl('idm.internet.download.manager'));
          location.href = `intent:${url}#Intent;package=idm.internet.download.manager;scheme=1dmdownload;S.browser_fallback_url=${fb};end`;
        } else {
          window.open(url, '_blank', 'noopener,noreferrer');
          copyLink(url, 'Link copied — open in 1DM on your phone');
        }
      }
    },
    {
      id: 'splayer',
      name: 'SPlayer',
      sub: 'Fast external player — opens app or Play Store',
      tag: 'POPULAR',
      tagClass: '',
      ico: 'S',
      icoClass: '',
      rowClass: 'primary',
      pkg: 'com.ttee.leeplayer',
      launch(url, title) {
        const encU = encodeURIComponent(url);
        const encT = encodeURIComponent(title || 'Tedy');
        if (isAndroid) {
          const fb = encodeURIComponent(playStoreUrl('com.ttee.leeplayer'));
          location.href = `intent://player?url=${encU}&title=${encT}#Intent;scheme=splayer;package=com.ttee.leeplayer;S.browser_fallback_url=${fb};end`;
        } else if (isIOS) {
          location.href = `splayer://player?url=${encU}&title=${encT}`;
        } else {
          window.open(playStoreUrl('com.ttee.leeplayer'), '_blank', 'noopener,noreferrer');
          copyLink(url, 'Link copied — paste into SPlayer');
        }
      }
    },
    {
      id: 'auto',
      name: 'Any Installed Player',
      sub: 'Auto-sense SPlayer, VLC, MX, 1DM & more on your phone',
      tag: 'AUTO-SENSE',
      tagClass: '',
      ico: '⚡',
      icoClass: '',
      rowClass: 'primary',
      launch(url) {
        if (isAndroid) {
          const scheme = getScheme(url);
          const mime = isDirectMedia(url) ? 'type=video/*;' : '';
          location.href = `intent://${stripProto(url)}#Intent;action=android.intent.action.VIEW;scheme=${scheme};${mime}S.browser_fallback_url=${encodeURIComponent(url)};end`;
        } else {
          window.open(url, '_blank', 'noopener,noreferrer');
        }
      }
    },
    {
      id: 'adm',
      name: 'ADM Download Manager',
      sub: 'Fast multi-thread save straight to phone storage',
      tag: 'FAST DL',
      tagClass: 'hot',
      ico: 'AD',
      icoClass: 'orange',
      rowClass: '',
      pkg: 'com.dv.adm',
      launch(url) {
        if (isAndroid) {
          const fb = encodeURIComponent(playStoreUrl('com.dv.adm'));
          location.href = `intent:${url}#Intent;package=com.dv.adm;action=android.intent.action.VIEW;S.browser_fallback_url=${fb};end`;
        } else {
          window.open(url, '_blank', 'noopener,noreferrer');
          copyLink(url, 'Link copied — open in ADM on your phone');
        }
      }
    },
    {
      id: 'vlc',
      name: 'VLC Media Player',
      sub: 'Open direct video stream with full subtitle support',
      tag: 'PLAYER',
      tagClass: '',
      ico: 'V',
      icoClass: 'orange',
      rowClass: '',
      pkg: 'org.videolan.vlc',
      launch(url, title) {
        if (isAndroid) {
          const fb = encodeURIComponent(playStoreUrl('org.videolan.vlc'));
          location.href = `intent://${stripProto(url)}#Intent;action=android.intent.action.VIEW;scheme=${getScheme(url)};package=org.videolan.vlc;type=video/*;S.title=${encodeURIComponent(title || 'Tedy')};S.browser_fallback_url=${fb};end`;
        } else if (isIOS) {
          location.href = `vlc-x-callback://x-callback-url/stream?url=${encodeURIComponent(url)}`;
        } else {
          window.open(url, '_blank', 'noopener,noreferrer');
        }
      }
    },
    {
      id: 'mx',
      name: 'MX Player',
      sub: 'Hardware-accelerated Android video playback',
      tag: 'PLAYER',
      tagClass: '',
      ico: 'MX',
      icoClass: 'blue',
      rowClass: '',
      pkg: 'com.mxtech.videoplayer.ad',
      launch(url, title) {
        if (isAndroid) {
          const fb = encodeURIComponent(playStoreUrl('com.mxtech.videoplayer.ad'));
          location.href = `intent://${stripProto(url)}#Intent;action=android.intent.action.VIEW;scheme=${getScheme(url)};package=com.mxtech.videoplayer.ad;type=video/*;S.title=${encodeURIComponent(title || 'Tedy')};S.browser_fallback_url=${fb};end`;
        } else {
          window.open(url, '_blank', 'noopener,noreferrer');
        }
      }
    },
    {
      id: 'playit',
      name: 'PLAYit',
      sub: 'Lightweight all-format phone player',
      tag: 'PLAYER',
      tagClass: '',
      ico: 'PI',
      icoClass: 'purple',
      rowClass: '',
      pkg: 'com.playit.videoplayer',
      launch(url, title) {
        if (isAndroid) {
          const fb = encodeURIComponent(playStoreUrl('com.playit.videoplayer'));
          location.href = `intent://${stripProto(url)}#Intent;action=android.intent.action.VIEW;scheme=${getScheme(url)};package=com.playit.videoplayer;type=video/*;S.title=${encodeURIComponent(title || 'Tedy')};S.browser_fallback_url=${fb};end`;
        } else {
          window.open(url, '_blank', 'noopener,noreferrer');
        }
      }
    },
    {
      id: 'browser',
      name: 'Open / Save via Phone Browser',
      sub: 'Launch working stream page or save MP4 to Downloads',
      tag: 'STORAGE',
      tagClass: '',
      ico: '↓',
      icoClass: 'teal',
      rowClass: '',
      launch(url, title, meta) {
        if (isDirectMedia(url)) {
          triggerBrowserDownload(url, safeName(title, meta.year, meta.quality));
        } else {
          window.open(url, '_blank', 'noopener,noreferrer');
        }
      }
    },
    {
      id: 'copy',
      name: 'Copy / Share Stream Link',
      sub: 'Send to any player or downloader you installed',
      tag: '',
      tagClass: '',
      ico: '↗',
      icoClass: 'alt',
      rowClass: '',
      async launch(url, title) {
        if (navigator.share) {
          try {
            await navigator.share({ title: `${title} — Tedy`, url });
            return;
          } catch { }
        }
        copyLink(url, 'Stream link copied — open in your player');
      }
    }
  ];

  function triggerBrowserDownload(url, filename) {
    const a = document.createElement('a');
    a.href = url;
    if (filename) a.download = filename;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => a.remove(), 1200);
  }

  async function copyLink(url, msg = 'Link copied') {
    try {
      await navigator.clipboard.writeText(url);
      if (window.toast) toast(msg);
    } catch {
      const inp = document.createElement('input');
      inp.value = url;
      document.body.appendChild(inp);
      inp.select();
      try { document.execCommand('copy'); } catch { }
      inp.remove();
      if (window.toast) toast(msg);
    }
  }

  function closeSheet() {
    const sh = document.getElementById('sheet');
    if (!sh) return;
    sh.hidden = true;
    sh.innerHTML = '';
  }

  function refreshSaved() {
    if (document.getElementById('grid') && location.hash.includes('downloads') && window.renderDownloads) {
      window.renderDownloads();
    }
    if (document.getElementById('myDl') && window.renderMyDownloads) {
      window.renderMyDownloads();
    }
  }

  /* Save lightweight metadata ONLY (never stores movie video blobs in the app) */
  async function saveMeta(type, id, title, d, quality, s, e, url, appName) {
    const key = `${type}:${id}`;
    const y = window.year ? window.year(d.release_date || d.first_air_date) : '';
    try {
      await window.dlPut({
        key,
        type,
        id,
        quality,
        title: title || d.title || d.name || 'Untitled',
        overview: d.overview || '',
        year: y,
        rating: d.vote_average || 0,
        poster: d.poster_path ? IMG(d.poster_path, 'w500') : (d.poster || null),
        backdrop: d.backdrop_path ? IMG(d.backdrop_path, 'w780') : (d.backdrop || null),
        s,
        e,
        file: url,
        appName,
        savedAt: Date.now()
      });
    } catch { }
    const btn = document.getElementById('btnDl');
    if (btn) {
      btn.classList.add('on');
      btn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 4v10"/><path d="M8 11l4 4 4-4"/><path d="M5 20h14"/></svg> Download / Saved';
    }
    refreshSaved();
  }

  /* Step 1: Choose quality, then open external player / downloader sheet */
  window.askQuality = function (type, id, title, d) {
    const sh = document.getElementById('sheet');
    if (!sh) return;
    sh.hidden = false;
    sh.innerHTML = `<div class="panel">
      <div class="grab"></div>
      <h3>Download “${esc(title)}”</h3>
      <p class="sdesc">Pick a quality. Nothing downloads inside Tedy — it hands straight off to your player or phone storage.</p>
      <div class="qrow">
        ${CFG.qualities.map(q => `<button type="button" class="${q.hd ? 'hd' : ''}" data-q="${q.q}">
          <span>${q.q}${q.hd ? ' · HD' : ''}</span><small>${q.note} · ${q.size}</small>
        </button>`).join('')}
      </div>
      <div class="sheet-foot"><button type="button" id="shCancel">Cancel</button></div>
    </div>`;

    sh.onclick = ev => { if (ev.target === sh) closeSheet(); };
    document.getElementById('shCancel').onclick = closeSheet;
    sh.querySelectorAll('[data-q]').forEach(b => {
      b.onclick = ev => {
        ev.preventDefault();
        ev.stopPropagation();
        sh.querySelectorAll('[data-q]').forEach(x => x.classList.remove('pick'));
        b.classList.add('pick');
        window.openExternalSheet(type, id, title, d, b.dataset.q, 'download');
      };
    });
  };

  /* Step 2: External player & fast downloader picker */
  window.openExternalSheet = async function (type, id, title, d = {}, quality = '720p', mode = 'download') {
    const sh = document.getElementById('sheet');
    if (!sh) return;

    const s = document.getElementById('selS')?.value || d.s || 1;
    const e = document.getElementById('selE')?.value || d.e || 1;
    const y = window.year ? window.year(d.release_date || d.first_air_date || d.year) : '';
    const prefId = (() => { try { return localStorage.getItem(PREF_KEY) || ''; } catch { return ''; } })();

    const sources = liveSources(type, id, s, e, d.imdb_id || '');
    let sourceIdx = 0;
    let activeUrl = sources[0];

    const ordered = [...APPS].sort((a, b) => (a.id === prefId ? -1 : b.id === prefId ? 1 : 0));
    const heading = mode === 'play' ? `Open “${esc(title)}” in…` : `Download “${esc(title)}” (${esc(quality)})`;
    const desc = mode === 'play'
      ? 'Choose SPlayer or any player installed on your phone. If missing, Android opens Google Play Store.'
      : 'Use 1DM to sniff & download straight to phone storage, or open directly in SPlayer / any installed app.';

    sh.hidden = false;
    sh.innerHTML = `<div class="panel">
      <div class="grab"></div>
      <h3>${heading}</h3>
      <p class="sdesc">${desc}</p>
      <div class="pl-grid" id="plGrid">
        ${ordered.map(app => {
          const isLast = app.id === prefId;
          const badge = isLast
            ? '<span class="pl-tag">LAST USED</span>'
            : (app.tag ? `<span class="pl-tag ${app.tagClass}">${app.tag}</span>` : '');
          return `<button type="button" class="pl-item ${app.rowClass}" data-app="${app.id}">
            <span class="pl-ico ${app.icoClass}">${app.ico}</span>
            <span class="pl-meta">
              <b>${esc(app.name)} ${badge}</b>
              <small>${esc(app.sub)}</small>
            </span>
            <svg class="pl-arrow" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>
          </button>`;
        }).join('')}
      </div>
      <div class="custom-url">
        <input id="customStream" type="url" placeholder="Have a direct .mp4 / .m3u8 link? Paste here…" autocomplete="off">
        <button type="button" id="useCustom">Use</button>
      </div>
      <div class="note-box">
        <strong>Best fast download tip:</strong> Open with <strong>1DM Fast Downloader</strong> — it catches the video stream automatically and saves it fast to your phone storage. For playback only, choose <strong>SPlayer</strong>, <strong>VLC</strong>, or <strong>MX Player</strong>.
      </div>
      <div class="sheet-foot">
        <button type="button" id="shMirror">Switch Link</button>
        <button type="button" id="shClose">Close</button>
      </div>
    </div>`;

    sh.onclick = ev => { if (ev.target === sh) closeSheet(); };
    document.getElementById('shClose').onclick = closeSheet;

    // Non-blocking check for direct MP4/M3U8 if available
    fastResolveDirect(type, id, s, e, quality).then(direct => {
      if (direct) {
        activeUrl = direct;
        if (window.toast) toast('Direct video link ready');
      }
    }).catch(() => { });

    document.getElementById('useCustom').onclick = () => {
      const val = (document.getElementById('customStream')?.value || '').trim();
      if (!val || !/^https?:\/\//i.test(val)) {
        if (window.toast) toast('Paste a valid http/https video link');
        return;
      }
      activeUrl = val;
      if (window.toast) toast('Custom link set — tap any player above');
    };

    document.getElementById('shMirror').onclick = () => {
      sourceIdx = (sourceIdx + 1) % sources.length;
      activeUrl = sources[sourceIdx];
      if (window.toast) toast(`Switched to backup link ${sourceIdx + 1}/${sources.length}`);
    };

    sh.querySelectorAll('[data-app]').forEach(btn => {
      btn.onclick = async ev => {
        ev.preventDefault();
        ev.stopPropagation();
        const app = APPS.find(a => a.id === btn.dataset.app);
        if (!app) return;

        try { localStorage.setItem(PREF_KEY, app.id); } catch { }
        const targetUrl = activeUrl || sources[0];
        await saveMeta(type, id, title, d, quality, s, e, targetUrl, app.name);

        if (window.toast) {
          toast(
            app.id === 'copy'
              ? 'Preparing share link…'
              : app.id === 'browser'
                ? 'Opening working source…'
                : `Opening in ${app.name}…`
          );
        }

        app.launch(targetUrl, title, { year: y, quality });
        if (app.id !== 'copy') setTimeout(closeSheet, 500);
      };
    });
  };

  /* ---------- app self-update banner ---------- */
  (function updates() {
    if (!('serviceWorker' in navigator)) return;
    let banner = null;
    const show = () => {
      if (banner) return;
      banner = document.createElement('button');
      banner.type = 'button';
      banner.textContent = 'New Tedy update ready — tap to refresh';
      banner.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:150px;z-index:550;padding:11px 18px;border-radius:999px;background:#95ff50;color:#08170a;font-weight:800;font-size:12.5px;box-shadow:0 10px 30px #000b;border:0;cursor:pointer';
      banner.onclick = async () => {
        banner.textContent = 'Updating…';
        try {
          const reg = await navigator.serviceWorker.getRegistration();
          if (reg && reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' });
          else location.reload();
        } catch {
          location.reload();
        }
      };
      document.body.appendChild(banner);
    };

    navigator.serviceWorker.ready.then(reg => {
      if (reg.waiting) show();
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) show();
        });
      });
      const check = () => reg.update().catch(() => { });
      setInterval(check, 30 * 60 * 1000);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
      window.addEventListener('online', check);
    }).catch(() => { });

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!document.getElementById('player')?.hidden) return;
      location.reload();
    });
  })();
})();
