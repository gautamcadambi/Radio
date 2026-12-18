/* Dial — a web radio. No build step, no dependencies. */
(() => {
  "use strict";

  const STATIONS = (window.DIAL_STATIONS || []).filter(s => s && s.id && typeof s.dial === "number");
  if (!STATIONS.length) return;

  const MIN = 88, MAX = 108;
  const LOCK = 0.35;                  // MHz either side of a station where it comes in
  const SLEEP_STEPS = [0, 15, 30, 60, 90];
  // Used only if YouTube's thumbnail server won't let the page read colors directly.
  // Set to "" to turn it off; the page then falls back to each station's own colors.
  const COLOR_PROXY = "https://images.weserv.nl/?w=96&url=";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const UA = navigator.userAgent || "";
  const IOS = /iP(hone|ad|od)/.test(UA) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const TOUCH = IOS || window.matchMedia("(pointer: coarse)").matches;
  // opened from an iPhone's Home Screen as a web app (iOS stops audio when you leave those)
  const HOME_SCREEN_APP = IOS && (navigator.standalone === true || window.matchMedia("(display-mode: standalone)").matches);

  const $ = (sel, root = document) => root.querySelector(sel);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const byId = id => STATIONS.find(s => s.id === id);
  const byDial = STATIONS.slice().sort((a, b) => a.dial - b.dial);
  const esc = str => String(str ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pct = f => ((f - MIN) / (MAX - MIN)) * 100;

  /* ───────── saved settings ───────── */

  const KEY = "dial.v1";
  const loadSaved = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const saved = loadSaved();
  const startStation = byId(saved.station) || STATIONS[0];

  const state = {
    freq: startStation.dial,
    power: false,
    volume: typeof saved.volume === "number" ? clamp(saved.volume, 0, 1) : 0.8,
    staticOn: saved.staticOn !== false,
    active: null,          // id of the station whose audio is running
    status: {},            // id -> idle | connecting | playing | error
    glide: null,           // needle animation in progress
    dragging: false,
    needsTap: false,       // YouTube on phones sometimes wants a tap on the player itself
    track: { id: "", title: "", artist: "", album: "", art: "" },
    sleepIndex: 0,
    sleepAt: 0
  };
  STATIONS.forEach(s => { state.status[s.id] = "idle"; });

  let saveTimer = 0;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        localStorage.setItem(KEY, JSON.stringify({
          station: shownStation().id, volume: state.volume, staticOn: state.staticOn
        }));
      } catch (e) { /* private mode or storage blocked */ }
    }, 250);
  }

  /* ───────── elements ───────── */

  const el = {
    device: $("#device"), screen: $("#screen"), hint: $("#screenHint"),
    numeral: $("#numeral"), statusText: $("#statusText"), name: $("#stationName"), tagline: $("#tagline"),
    nowLabel: $("#nowLabel"), nowTitle: $("#nowTitle"), nowSub: $("#nowSub"),
    alert: $("#alert"), alertText: $("#alertText"), alertLink: $("#alertLink"), retry: $("#retry"),
    power: $("#power"), powerHint: $("#powerHint"),
    dial: $("#dial"), scale: $("#scale"), ticks: $("#ticks"), markers: $("#markers"), needle: $("#needle"), lamp: $("#lamp"),
    presets: $("#presets"), volume: $("#volume"), sleep: $("#sleep"), staticBtn: $("#staticToggle"),
    list: $("#stationList"), audio: $("#stream"), backdrop: $("#backdrop"),
    themeMetas: Array.from(document.querySelectorAll('meta[name="theme-color"]'))
  };

  /* ───────── build the UI from stations.js ───────── */

  function artHTML(s) {
    const a = s.art || {};
    const theme = s.theme ? ` art--${esc(s.theme)}` : " art--plain";
    const word = String(a.word ?? s.short ?? s.name);
    // shrink long names so they fit the tile
    const ws = Math.min(21, 140 / Math.max(word.length, 1)).toFixed(2);
    let style = `--ws:${ws}cqmin;`;
    if (!s.theme && s.colors) style += `--a:${esc(s.colors[0])};--b:${esc(s.colors[1])};`;
    const num = a.num ?? s.numeral ?? "";
    return `<div class="art${theme}" style="${style}" aria-hidden="true"><div class="art-text">` +
      `<span class="art-word" data-text="${esc(word)}">${esc(word)}</span>` +
      (num ? `<span class="art-num">${esc(num)}</span>` : "") +
      `<span class="art-place">${esc(a.place ?? s.tagline ?? "")}</span>` +
      `</div></div>`;
  }

  const covers = {};
  STATIONS.forEach(s => {
    const c = document.createElement("div");
    c.className = "cover";
    c.dataset.id = s.id;
    c.innerHTML = artHTML(s);
    el.screen.insertBefore(c, el.hint);
    covers[s.id] = c;
  });

  // the album cover, over a blur of itself, for live stations that share one
  const screenArt = document.createElement("div");
  screenArt.className = "screen-art";
  screenArt.innerHTML = `<div class="screen-art-blur"></div><img class="screen-art-img" alt="" decoding="async" referrerpolicy="no-referrer">`;
  const screenArtImg = $(".screen-art-img", screenArt);
  screenArtImg.addEventListener("load", () => { screenArt.classList.add("is-loaded"); });
  screenArtImg.addEventListener("error", () => { screenArt.classList.remove("is-loaded"); });
  el.screen.insertBefore(screenArt, el.hint);

  const presetBtns = {};
  STATIONS.forEach((s, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "preset";
    b.dataset.id = s.id;
    b.setAttribute("aria-pressed", "false");
    b.setAttribute("aria-label", `Preset ${i + 1}, ${s.name}`);
    b.innerHTML = `<span class="preset-num" aria-hidden="true">${i + 1}</span><span class="preset-name" aria-hidden="true">${esc(s.short || s.name)}</span>`;
    b.addEventListener("click", () => tuneTo(s.id));
    el.presets.appendChild(b);
    presetBtns[s.id] = b;
  });

  const markerEls = {};
  STATIONS.forEach(s => {
    const dot = document.createElement("i");
    dot.className = "marker-dot";
    dot.style.left = `${pct(s.dial)}%`;
    const label = document.createElement("span");
    label.className = "marker";
    label.textContent = s.mark || s.short || s.name;
    label.style.left = `${pct(s.dial)}%`;
    el.markers.appendChild(dot);
    el.markers.appendChild(label);
    markerEls[s.id] = { dot, label };
  });

  const cards = {};
  const groups = [];
  STATIONS.forEach(s => {
    const name = s.group || "Stations";
    let g = groups.find(x => x.name === name);
    if (!g) {
      const section = document.createElement("section");
      section.className = "station-group";
      const info = (window.DIAL_GROUPS || {})[name] || {};
      let note = info.note || "";
      if (note && HOME_SCREEN_APP && STATIONS.some(x => x.group === name && x.kind === "stream")) {
        note += " On iPhone that works in Safari: apps added to the Home Screen stop when you leave them.";
      }
      section.innerHTML = `<h3>${esc(name)}</h3>` + (note ? `<p class="group-note">${esc(note)}</p>` : "") +
        `<div class="station-grid"></div>`;
      el.list.appendChild(section);
      g = { name, grid: $(".station-grid", section) };
      groups.push(g);
    }
    const card = document.createElement("article");
    card.className = "card";
    card.dataset.id = s.id;
    card.innerHTML =
      `<div class="card-art">${artHTML(s)}</div>` +
      `<div class="card-body">` +
      `<h4>${esc(s.name)}</h4>` +
      `<p class="card-desc">${esc(s.description || "")}</p>` +
      `<p class="card-source">${esc(s.source || "")}</p>` +
      `<button type="button" class="pill"><span class="eq" aria-hidden="true"><i></i><i></i><i></i></span><span class="pill-label">Tune in</span></button>` +
      `</div>`;
    const btn = $(".pill", card);
    btn.addEventListener("click", () => {
      if (isPlaying(s.id)) togglePower(false);
      else {
        tuneTo(s.id);
        el.device.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "nearest" });
      }
    });
    g.grid.appendChild(card);
    cards[s.id] = { card, btn, label: $(".pill-label", card) };
  });

  /* dial ticks, drawn to the exact pixel width so they stay crisp */
  function drawScale() {
    const w = Math.round(el.scale.clientWidth);
    if (!w) return;
    const ns = "http://www.w3.org/2000/svg";
    const svg = el.ticks;
    svg.setAttribute("viewBox", `0 0 ${w} 52`);
    svg.innerHTML = "";
    const fine = w / 200 >= 3.2;            // room for 0.1 MHz ticks?
    const labelEvery = w < 460 ? 4 : 2;
    for (let k = 0; k <= 200; k++) {
      const whole = k % 10 === 0, half = k % 5 === 0;
      if (!whole && !half && !fine) continue;
      const x = Math.round((k / 200) * (w - 1)) + 0.5;
      const len = whole ? 16 : half ? 10 : 5;
      const line = document.createElementNS(ns, "line");
      line.setAttribute("x1", x); line.setAttribute("x2", x);
      line.setAttribute("y1", 0); line.setAttribute("y2", len);
      line.setAttribute("stroke-width", whole ? 1.25 : 1);
      line.setAttribute("opacity", whole ? .9 : half ? .6 : .32);
      svg.appendChild(line);
      const mhz = MIN + k / 10;
      if (whole && (mhz - MIN) % labelEvery === 0) {
        const t = document.createElementNS(ns, "text");
        t.setAttribute("x", x);
        t.setAttribute("y", 36);
        t.setAttribute("text-anchor", "middle");
        t.setAttribute("opacity", .82);
        t.textContent = String(mhz);
        svg.appendChild(t);
      }
    }
    lastLayoutKey = "";
    layoutMarkers(tunedNow);
    placeNeedle();
  }

  // Station names over the dial: two rows, the tuned station first, and any
  // that would overlap are left as a dot until there's room.
  let lastLayoutKey = "", tunedNow = null;
  function layoutMarkers(tunedId = null) {
    tunedNow = tunedId;
    const w = el.scale.clientWidth;
    if (!w) return;
    const key = `${w}|${tunedId}`;
    if (key === lastLayoutKey) return;
    lastLayoutKey = key;
    const rows = [[], []];
    const order = byDial.slice().sort((a, b) => (b.id === tunedId) - (a.id === tunedId));
    for (const s of order) {
      const m = markerEls[s.id];
      const lw = m.label.offsetWidth;
      const x = (pct(s.dial) / 100) * w;
      const a = x - lw / 2 - 5, b = x + lw / 2 + 5;
      let row = -1;
      for (let r = 0; r < rows.length; r++) {
        if (rows[r].every(([p, q]) => b <= p || a >= q)) { rows[r].push([a, b]); row = r; break; }
      }
      m.label.dataset.row = String(Math.max(row, 0));
      m.label.classList.toggle("is-hidden", row < 0);
    }
  }

  function placeNeedle() {
    const w = el.scale.clientWidth;
    el.needle.style.transform = `translateX(${((state.freq - MIN) / (MAX - MIN)) * w}px)`;
  }

  /* ───────── helpers about stations ───────── */

  function nearest(f) {
    return STATIONS.reduce((a, s) => (Math.abs(s.dial - f) < Math.abs(a.dial - f) ? s : a));
  }
  function shownStation() {
    return state.glide ? byId(state.glide.target) : nearest(state.freq);
  }
  function isPlaying(id) {
    return state.power && state.active === id && state.status[id] === "playing";
  }
  function signalFor(id) {
    const s = byId(id);
    const x = clamp(1 - Math.abs(s.dial - state.freq) / LOCK, 0, 1);
    return x * x * (3 - 2 * x);
  }
  const volCurve = v => Math.pow(v, 1.6);

  function zoned(s) {
    const tz = s.timeZone;
    if (!tz) return null;
    try {
      const now = new Date();
      const parts = {};
      new Intl.DateTimeFormat("en-US", {
        timeZone: tz, weekday: "short", hour: "2-digit", minute: "2-digit",
        month: "numeric", day: "numeric", hourCycle: "h23"
      }).formatToParts(now).forEach(p => { parts[p.type] = p.value; });
      const days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      return {
        day: days[parts.weekday],
        minutes: (+parts.hour % 24) * 60 + (+parts.minute),
        month: +parts.month,
        date: +parts.day,
        clock: new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(now)
      };
    } catch (e) { return null; }
  }

  const toMin = hhmm => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };

  function currentShow(s, z) {
    if (!s.schedule || !z) return null;
    return s.schedule.find(slot =>
      slot.days.includes(z.day) && z.minutes >= toMin(slot.start) && z.minutes < toMin(slot.end)) || null;
  }

  function taglineFor(s) {
    const z = zoned(s);
    if (s.seasonal && z) {
      const md = z.month * 100 + z.date;
      const [fm, fd] = s.seasonal.from.split("-").map(Number);
      const [tm, td] = s.seasonal.to.split("-").map(Number);
      const from = fm * 100 + fd, to = tm * 100 + td;
      const inside = from <= to ? md >= from && md <= to : md >= from || md <= to;
      if (inside) return s.seasonal.text;
    }
    return s.tagline || "";
  }

  /* ───────── tuning static (Web Audio, made on the fly) ───────── */

  let ac = null, noiseGain = null, lastStatic = -1, suspendTimer = 0;

  function ensureAudio() {
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { /* older Safari */ }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ac) {
      try {
        ac = new AC();
        const len = ac.sampleRate * 2;
        const buf = ac.createBuffer(1, len, ac.sampleRate);
        const d = buf.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          b0 = 0.99765 * b0 + w * 0.0990460;
          b1 = 0.96300 * b1 + w * 0.2965164;
          b2 = 0.57000 * b2 + w * 1.0526913;
          let v = (b0 + b1 + b2 + w * 0.1848) * 0.11 + w * 0.32;
          if (Math.random() < 0.0005) v += (Math.random() * 2 - 1) * 0.8;   // the odd crackle
          d[i] = v;
        }
        const src = ac.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const hp = ac.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 320;
        const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 6200;
        noiseGain = ac.createGain();
        noiseGain.gain.value = 0;
        src.connect(hp); hp.connect(lp); lp.connect(noiseGain); noiseGain.connect(ac.destination);
        src.start();
      } catch (e) { ac = null; noiseGain = null; return; }
    }
    clearTimeout(suspendTimer);
    if (ac.state === "suspended") ac.resume().catch(() => {});
  }

  function setStatic(level) {
    if (!ac || !noiseGain) return;
    const target = state.staticOn ? level * volCurve(state.volume) * 0.15 : 0;
    if (Math.abs(target - lastStatic) < 0.0015) return;
    lastStatic = target;
    noiseGain.gain.setTargetAtTime(target, ac.currentTime, 0.035);
    clearTimeout(suspendTimer);
    if (target === 0) {
      suspendTimer = setTimeout(() => {
        if (ac && lastStatic === 0 && ac.state === "running") ac.suspend().catch(() => {});
      }, 1500);
    } else if (ac.state === "suspended") {
      ac.resume().catch(() => {});
    }
  }

  /* ───────── engine: direct radio streams ───────── */

  const audio = el.audio;
  let streamWanted = null, streamIndex = 0, streamTimer = 0;
  const streamFailed = new Set();     // live stations that couldn't connect this visit

  // iPhones are happiest with MP3, so try a station's MP3 stream first there
  const streamsFor = s => (IOS
    ? s.streams.slice().sort((a, b) => /[.-]mp3(\?|$)/i.test(b) - /[.-]mp3(\?|$)/i.test(a))
    : s.streams);

  const streamEngine = {
    start(s) {
      streamWanted = s.id;
      streamIndex = 0;
      this.connect(s);
    },
    connect(s) {
      setStatus(s.id, "connecting");
      audio.src = streamsFor(s)[streamIndex];
      audio.volume = 0;
      const p = audio.play();
      if (p && p.catch) {
        p.catch(err => {
          if (streamWanted !== s.id) return;
          if (err && err.name === "NotAllowedError") {     // browser wants a click first
            setStatus(s.id, "idle");
            state.power = false;
            update();
          }
        });
      }
      clearTimeout(streamTimer);
      streamTimer = setTimeout(() => {
        if (streamWanted === s.id && state.status[s.id] === "connecting") this.fail(s);
      }, 15000);
    },
    fail(s) {
      if (streamIndex < streamsFor(s).length - 1) { streamIndex++; this.connect(s); return; }
      this.halt();
      stopNowPlaying();
      streamFailed.add(s.id);
      setStatus(s.id, "error");
      // keep the lock screen controls, so you can skip to a station that works
      setMediaSession(s, true, "paused");
      update();
    },
    halt() {
      clearTimeout(streamTimer);
      audio.pause();
      audio.removeAttribute("src");
      try { audio.load(); } catch (e) { /* ignore */ }
    },
    stop(s) {
      streamWanted = null;
      this.halt();
      stopNowPlaying();
      setStatus(s.id, "idle");
    },
    volume(v) {
      const val = clamp(v, 0, 1);
      if (Math.abs(audio.volume - val) > 0.003) { try { audio.volume = val; } catch (e) { /* iOS */ } }
    }
  };

  audio.addEventListener("playing", () => {
    const s = streamWanted && byId(streamWanted);
    if (!s) return;
    clearTimeout(streamTimer);
    streamFailed.delete(s.id);
    setStatus(s.id, "playing");
    setMediaSession(s, document.hidden);
    startNowPlaying();
    update();
  });
  // Paused by the phone rather than by the radio: a call, Siri, another app
  // taking over the sound, or iOS closing a Home Screen app. Show it as off,
  // so the lock screen's play button starts the station again.
  audio.addEventListener("pause", () => {
    const s = streamWanted && byId(streamWanted);
    if (!s || state.status[s.id] !== "playing" || audio.ended) return;
    togglePower(false);
  });
  audio.addEventListener("error", () => {
    const s = streamWanted && byId(streamWanted);
    if (s && audio.getAttribute("src")) streamEngine.fail(s);
  });
  audio.addEventListener("ended", () => {     // a live stream shouldn't end; reconnect
    const s = streamWanted && byId(streamWanted);
    if (s) streamEngine.connect(s);
  });

  /* ───────── what's on the live stations ─────────
     Some live stations publish the song they're playing. While one of them
     plays, the radio reads it every 25 seconds. If a station's list can't be
     read three times running, the radio stops asking for this visit. */

  const NP_EVERY = 25000;
  const npMisses = {};
  let npTimer = 0, npBusy = false;

  const httpsOnly = url => (/^https:\/\//i.test(url || "") ? url : "");

  function fetchJSON(url) {
    const ctl = window.AbortController ? new AbortController() : null;
    const timer = setTimeout(() => ctl && ctl.abort(), 8000);
    return fetch(url, { cache: "no-store", referrerPolicy: "no-referrer", signal: ctl ? ctl.signal : undefined })
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .finally(() => clearTimeout(timer));
  }

  const npReaders = {
    async somafm(cfg) {
      const d = await fetchJSON(`https://api.somafm.com/songs/${encodeURIComponent(cfg.channel)}.json`);
      const t = d && Array.isArray(d.songs) ? d.songs[0] : null;
      return t && t.title ? { title: t.title, artist: t.artist || "", album: t.album || "", art: httpsOnly(t.albumArt) } : null;
    },
    async radioparadise(cfg) {
      const d = await fetchJSON(`https://api.radioparadise.com/api/now_playing?chan=${encodeURIComponent(cfg.chan || 0)}`);
      return d && d.title
        ? { title: d.title, artist: d.artist || "", album: d.album || "", art: httpsOnly(d.cover_med || d.cover) }
        : null;
    }
  };

  async function readNowPlaying() {
    const s = state.active && byId(state.active);
    if (!s || s.kind !== "stream" || !s.nowPlaying || state.status[s.id] !== "playing") return;
    const read = npReaders[s.nowPlaying.from];
    if (!read || npBusy || (npMisses[s.id] || 0) >= 3) return;
    npBusy = true;
    try {
      const t = await read(s.nowPlaying);
      npMisses[s.id] = 0;
      if (!t || state.active !== s.id || state.status[s.id] !== "playing") return;
      const id = `${t.artist}\u2014${t.title}`;
      const changed = id !== state.track.id;
      if (changed) {
        state.track = { id, title: t.title, artist: t.artist, album: t.album, art: t.art };
        render();
      }
      // while the phone is locked the lock screen keeps the station's name:
      // the page may be asleep, and a song shown there could go stale
      if (!document.hidden && (changed || mediaStationOnly)) setMediaSession(s);
    } catch (e) {
      npMisses[s.id] = (npMisses[s.id] || 0) + 1;
    } finally {
      npBusy = false;
    }
  }

  function startNowPlaying() {
    clearInterval(npTimer);
    const s = state.active && byId(state.active);
    if (!s || !s.nowPlaying) return;
    readNowPlaying();
    npTimer = setInterval(readNowPlaying, NP_EVERY);
  }
  function stopNowPlaying() {
    clearInterval(npTimer);
    npTimer = 0;
  }

  /* ───────── engine: YouTube ─────────
     One player plays every YouTube station. Each station's playlists are read
     once, by a small hidden helper, into lists of song IDs, and the radio picks
     the songs itself, by ID. So a station only ever plays its own songs, the
     shuffle is real, and on an iPhone one tap on the artwork starts the music
     for the rest of the visit. */

  const ytOrigin = /^https?:$/.test(location.protocol) ? location.origin : "";

  let ytApiReady = false, ytApiFailed = false, ytApiLoading = false, ytPoll = 0;
  const apiWaiters = [];
  const yt = {
    player: null, layer: null, ready: false, waiters: [],
    unlocked: false,       // the browser has let this player play with sound
    vol: -1, errors: 0, token: 0, tapTimer: 0
  };

  function loadYouTubeAPI() {
    if (ytApiReady || ytApiLoading || !STATIONS.some(s => s.kind === "youtube")) return;
    ytApiLoading = true;
    ytApiFailed = false;
    window.onYouTubeIframeAPIReady = () => {
      ytApiReady = true;
      ytApiLoading = false;
      apiWaiters.splice(0).forEach(f => f(true));
    };
    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    tag.async = true;
    tag.onerror = () => {
      ytApiLoading = false;
      ytApiFailed = true;
      apiWaiters.splice(0).forEach(f => f(false));
    };
    document.head.appendChild(tag);
  }

  function whenApi() {
    if (ytApiReady) return Promise.resolve(true);
    if (ytApiFailed) return Promise.resolve(false);
    loadYouTubeAPI();
    return new Promise(resolve => {
      apiWaiters.push(resolve);
      setTimeout(() => resolve(ytApiReady), 20000);
    });
  }

  /* reading a playlist's songs, remembered for a few days */

  const LIST_KEY = "dial.lists.v1";
  const LIST_TTL = 3 * 24 * 3600 * 1000;
  let listCache = {};
  try { listCache = JSON.parse(localStorage.getItem(LIST_KEY)) || {}; } catch (e) { listCache = {}; }
  const saveLists = () => { try { localStorage.setItem(LIST_KEY, JSON.stringify(listCache)); } catch (e) { /* ignore */ } };
  const reading = {};
  let readChain = Promise.resolve();
  let helperBox = null;

  // opts.videoId: start the list from this video (needed for YouTube Mixes)
  // opts.ttl: how long to remember the answer
  function songsIn(list, opts = {}) {
    const key = list;
    const ttl = opts.ttl || LIST_TTL;
    const c = listCache[key];
    if (c && c.ids && c.ids.length && Date.now() - c.t < ttl) return Promise.resolve(c.ids);
    if (reading[key]) return reading[key];
    const p = readChain.then(() => readList(list, opts.videoId)).then(ids => {
      delete reading[key];
      if (ids.length) {
        listCache[key] = { ids, t: Date.now() };
        // keep the store small: forget the oldest lists beyond 80
        const keys = Object.keys(listCache);
        if (keys.length > 80) keys.sort((a, b) => listCache[a].t - listCache[b].t).slice(0, keys.length - 80).forEach(k => delete listCache[k]);
        saveLists();
      }
      return ids;
    });
    readChain = p.catch(() => []);
    reading[key] = p;
    return p;
  }

  function readList(list, videoId) {
    return whenApi().then(ok => new Promise(resolve => {
      if (!ok) { resolve([]); return; }
      if (!helperBox) {
        helperBox = document.createElement("div");
        helperBox.setAttribute("aria-hidden", "true");
        helperBox.style.cssText = "position:fixed;left:-10000px;top:0;width:240px;height:240px;opacity:0;pointer-events:none;overflow:hidden";
        document.body.appendChild(helperBox);
      }
      const host = document.createElement("div");
      helperBox.appendChild(host);
      let helper = null, poll = 0, done = false;
      const finish = ids => {
        if (done) return;
        done = true;
        clearInterval(poll);
        clearTimeout(timer);
        try { if (helper) helper.destroy(); } catch (e) { /* ignore */ }
        helperBox.innerHTML = "";
        resolve(Array.isArray(ids) ? ids.filter(Boolean) : []);
      };
      const timer = setTimeout(() => finish([]), 10000);
      const vars = { listType: "playlist", list, autoplay: 0, controls: 0 };
      if (ytOrigin) vars.origin = ytOrigin;
      const options = { width: 240, height: 240, playerVars: vars };
      if (videoId) options.videoId = videoId;
      try {
        helper = new window.YT.Player(host, {
          ...options,
          events: {
            onReady: () => {
              poll = setInterval(() => {
                try { const ids = helper.getPlaylist(); if (ids && ids.length) finish(ids.slice()); } catch (e) { /* not yet */ }
              }, 250);
            }
          }
        });
      } catch (e) { finish([]); }
    }));
  }

  /* each station's songs, shuffled, drawn from its playlists by weight */

  const queues = {};
  const shuffle = arr => {
    for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
    return arr;
  };

  function sourcesFor(s) {
    if (Array.isArray(s.sources) && s.sources.length) {
      return s.sources.map(x => (typeof x === "string" ? { list: x, weight: 1 } : { list: x.list, weight: x.weight || 1, fallback: x.fallback }));
    }
    return [{ list: s.playlist, weight: 1, fallback: s.fallbackPlaylist }];
  }

  function queueFor(s) {
    if (!queues[s.id]) {
      queues[s.id] = {
        sources: sourcesFor(s).map(x => ({ ...x, ids: null, order: [], pos: 0, loading: null })),
        recent: []
      };
    }
    return queues[s.id];
  }

  function loadSource(src) {
    if (src.ids) return Promise.resolve(src.ids);
    if (src.loading) return src.loading;
    src.loading = songsIn(src.list)
      .then(ids => {
        if (ids.length || !src.fallback) return ids;
        src.list = src.fallback;          // this playlist won't load; use its backup
        src.fallback = null;
        return songsIn(src.list);
      })
      .then(ids => { src.ids = ids; src.loading = null; return ids; }, () => { src.ids = []; src.loading = null; return []; });
    return src.loading;
  }

  function warmUp(s) {
    if (!s || s.kind !== "youtube") return;
    if (s.flow) flowFor(s).artists.forEach(loadArtist);
    else queueFor(s).sources.forEach(loadSource);
  }

  async function nextSong(s) {
    if (s.flow) return flowNext(s);
    const q = queueFor(s);
    const loads = q.sources.map(loadSource);
    if (!q.sources.some(x => x.ids && x.ids.length)) {
      // wait for the first playlist with songs, or for all of them to answer
      await new Promise(resolve => {
        let left = loads.length;
        const one = ids => { if (ids && ids.length) resolve(); if (--left <= 0) resolve(); };
        loads.forEach(p => p.then(one, () => one([])));
      });
    }
    const ready = q.sources.filter(x => x.ids && x.ids.length);
    if (!ready.length) return null;
    let src = ready[0];
    let r = Math.random() * ready.reduce((t, x) => t + x.weight, 0);
    for (const x of ready) { r -= x.weight; if (r <= 0) { src = x; break; } }
    let id = null;
    for (let tries = 0; tries < 6; tries++) {
      if (src.pos >= src.order.length) { src.order = shuffle(src.ids.slice()); src.pos = 0; }
      id = src.order[src.pos++];
      if (!q.recent.includes(id)) break;   // don't repeat anything from the last few songs
    }
    q.recent.push(id);
    if (q.recent.length > 6) q.recent.shift();
    return id;
  }

  /* ───── endless stations ─────
     A station with `flow` has no fixed list. It starts from songs by its
     artists, then follows YouTube's Mix (an endless chain of related songs)
     from those songs, starting a fresh Mix every few songs and coming back to
     its own artists regularly so it stays on course. Everything played is
     remembered in the browser, so songs don't come round again for a while. */

  const HOUR = 3600 * 1000, DAY = 24 * HOUR;
  const PLAYED_KEY = "dial.played.v1";
  let played = {};
  try { played = JSON.parse(localStorage.getItem(PLAYED_KEY)) || {}; } catch (e) { played = {}; }
  function markPlayed(id) {
    if (!id || (played[id] && Date.now() - played[id] < 60000)) return;   // already noted
    played[id] = Date.now();
    const keys = Object.keys(played);
    if (keys.length > 5000) keys.sort((a, b) => played[a] - played[b]).slice(0, keys.length - 5000).forEach(k => delete played[k]);
    try { localStorage.setItem(PLAYED_KEY, JSON.stringify(played)); } catch (e) { /* ignore */ }
  }
  const playedWithin = (id, ms) => !!played[id] && Date.now() - played[id] < ms;

  const pickWeighted = items => {
    let r = Math.random() * items.reduce((t, x) => t + (x.weight || 1), 0);
    for (const x of items) { r -= x.weight || 1; if (r <= 0) return x; }
    return items[items.length - 1];
  };

  // a song not heard lately, or else the one heard longest ago
  function freshest(ids, ms) {
    const fresh = ids.filter(id => !playedWithin(id, ms));
    if (fresh.length) return fresh[Math.floor(Math.random() * fresh.length)];
    return ids.slice().sort((a, b) => (played[a] || 0) - (played[b] || 0))[0] || null;
  }

  function flowFor(s) {
    if (!queues[s.id]) {
      queues[s.id] = {
        artists: (s.flow.artists || []).map(a => ({
          ...a, weight: a.weight || 1, pool: (a.videos || []).slice(), loading: null, loaded: false
        })),
        mix: [], fromMix: 0, mixNo: 0, count: 0, last: null, nextMix: null
      };
    }
    return queues[s.id];
  }

  function loadArtist(a) {
    if (a.loaded) return Promise.resolve();
    if (a.loading) return a.loading;
    a.loading = Promise.all((a.playlists || []).map(list => songsIn(list).catch(() => [])))
      .then(lists => {
        lists.forEach(ids => ids.forEach(id => { if (!a.pool.includes(id)) a.pool.push(id); }));
        a.loaded = true;
        a.loading = null;
      });
    return a.loading;
  }

  function artistSong(q) {
    const withSongs = q.artists.filter(a => a.pool.length);
    if (!withSongs.length) return null;
    return freshest(pickWeighted(withSongs).pool, 2 * DAY);
  }

  function mixFrom(seed) {
    return songsIn("RD" + seed, { videoId: seed, ttl: 12 * HOUR })
      .then(ids => ids.filter(id => id !== seed && !playedWithin(id, 14 * DAY)))
      .catch(() => []);
  }

  function prefetchMix(s, q) {
    const per = s.flow.songsPerMix || 5;
    if (q.nextMix || (q.mix.length > 2 && q.fromMix < per - 1)) return;
    // alternate: a Mix from one of the station's artists, then one from the song just played
    const seed = q.mixNo % 2 === 0 || !q.last ? artistSong(q) : q.last;
    if (seed) q.nextMix = mixFrom(seed);
  }

  async function flowNext(s) {
    const q = flowFor(s);
    const per = s.flow.songsPerMix || 5;
    const every = s.flow.artistEvery || 4;
    q.artists.forEach(loadArtist);          // grow the artists' song lists in the background
    if (!q.artists.some(a => a.pool.length)) await Promise.all(q.artists.map(loadArtist));
    q.count++;
    const artistTurn = q.count === 1 || q.count % every === 0;
    if (!artistTurn) {
      if (!q.mix.length || q.fromMix >= per) {
        let mix = q.nextMix ? await q.nextMix : [];
        q.nextMix = null;
        if (!mix.length) {
          const seed = q.mixNo % 2 === 0 || !q.last ? artistSong(q) : q.last;
          if (seed) mix = await mixFrom(seed);
        }
        q.mixNo++;
        q.mix = mix.slice();
        q.fromMix = 0;
      }
      while (q.mix.length) {
        const id = q.mix.shift();
        if (playedWithin(id, 14 * DAY)) continue;
        q.fromMix++;
        q.last = id;
        prefetchMix(s, q);
        return id;
      }
    }
    // one of the station's own artists (also the fallback whenever there's no Mix)
    const id = artistSong(q);
    if (id) { q.last = id; prefetchMix(s, q); }
    return id;
  }

  /* the player everyone hears */

  function ensurePlayer() {
    return whenApi().then(ok => new Promise(resolve => {
      if (!ok) { resolve(false); return; }
      if (yt.player && yt.ready) { resolve(true); return; }
      yt.waiters.push(resolve);
      if (yt.player) return;
      const layer = document.createElement("div");
      layer.className = "yt-layer";
      const host = document.createElement("div");
      layer.appendChild(host);
      el.screen.insertBefore(layer, el.screen.firstChild);
      yt.layer = layer;
      const vars = {
        autoplay: 0, controls: TOUCH ? 1 : 0, disablekb: 1, fs: 0,
        iv_load_policy: 3, playsinline: 1, rel: 0
      };
      if (ytOrigin) vars.origin = ytOrigin;
      try {
        yt.player = new window.YT.Player(host, {
          width: "100%", height: "100%", playerVars: vars,
          events: {
            onReady: () => {
              yt.ready = true;
              try { yt.player.getIframe().title = "Radio player"; } catch (e) { /* ignore */ }
              yt.waiters.splice(0).forEach(f => f(true));
            },
            onStateChange: ytOnState,
            onError: ytOnError
          }
        });
      } catch (e) {
        yt.player = null;
        yt.waiters.splice(0).forEach(f => f(false));
      }
      setTimeout(() => { if (!yt.ready) yt.waiters.splice(0).forEach(f => f(false)); }, 20000);
      render();
    }));
  }

  const ytActive = () => { const s = state.active && byId(state.active); return s && s.kind === "youtube" ? s : null; };

  function playSong(s, token, first) {
    nextSong(s).then(videoId => {
      if (token !== yt.token || state.active !== s.id) return;
      if (!videoId) { setStatus(s.id, "error"); update(); return; }
      const args = { videoId, startSeconds: first ? 20 + Math.floor(Math.random() * 40) : 0 };
      yt.wanted = videoId;
      try {
        yt.player.unMute();
        if (IOS && !yt.unlocked) {
          // iPhone and iPad only let YouTube start from a tap on the player itself:
          // get the song ready and ask for that tap
          yt.player.cueVideoById(args);
          state.needsTap = true;
          render();
        } else {
          yt.player.loadVideoById(args);
        }
      } catch (e) { setStatus(s.id, "error"); update(); return; }
      clearTimeout(yt.tapTimer);
      yt.tapTimer = setTimeout(() => {
        if (token !== yt.token || state.status[s.id] !== "connecting" || state.needsTap) return;
        // the browser held it back: show the song ready to start, and ask for a tap
        try { yt.player.cueVideoById(args); } catch (e) { /* ignore */ }
        state.needsTap = true;
        render();
      }, 6000);
    });
  }

  const ytEngine = {
    start(s) {
      setStatus(s.id, "connecting");
      const token = ++yt.token;
      yt.errors = 0;
      ensurePlayer().then(ok => {
        if (token !== yt.token || state.active !== s.id) return;
        if (!ok) { setStatus(s.id, "error"); update(); return; }
        playSong(s, token, true);
      });
    },
    advance(s) { playSong(s, yt.token, false); },
    stop(s) {
      yt.token++;
      clearTimeout(yt.tapTimer);
      clearInterval(ytPoll);
      setStatus(s.id, "idle");
      if (yt.ready) { try { yt.player.pauseVideo(); } catch (e) { /* ignore */ } }
    },
    volume(v) {
      if (!yt.ready) return;
      const n = Math.round(clamp(v, 0, 1) * 100);
      if (n !== yt.vol) { yt.vol = n; try { yt.player.setVolume(n); } catch (e) { /* ignore */ } }
    }
  };

  function ytOnState(e) {
    const YTS = window.YT && window.YT.PlayerState;
    if (!YTS) return;
    const s = ytActive();
    if (e.data === YTS.PLAYING) {
      if (!s || !state.power) { try { yt.player.pauseVideo(); } catch (err) { /* ignore */ } return; }
      yt.unlocked = true;
      yt.errors = 0;
      markPlayed(yt.wanted);
      state.needsTap = false;
      clearTimeout(yt.tapTimer);
      readTrack();
      clearInterval(ytPoll);
      ytPoll = setInterval(readTrack, 3000);
      setStatus(s.id, "playing");
      update();
    } else if (e.data === YTS.ENDED) {
      if (s && state.power) ytEngine.advance(s);
    } else if (e.data === YTS.PAUSED) {
      // paused from the player itself: treat it as switching the radio off
      if (s && state.power && state.status[s.id] === "playing") togglePower(false);
    }
  }

  function ytOnError() {
    const s = ytActive();
    if (!s || !state.power) return;
    yt.errors++;
    if (yt.errors > 8) { setStatus(s.id, "error"); update(); return; }
    ytEngine.advance(s);                    // skip songs that can't be played here
  }

  function readTrack() {
    if (!yt.ready || !ytActive()) return;
    try {
      const d = yt.player.getVideoData() || {};
      if (d.video_id && d.video_id !== state.track.id) {
        state.track = {
          id: d.video_id,
          title: d.title || "",
          artist: (d.author || "").replace(/\s+-\s+Topic$/i, "")
        };
        render();
      }
    } catch (e) { /* ignore */ }
  }

  /* ───────── page color from the album art (the Apple Music touch) ───────── */

  const toHex = n => n.toString(16).padStart(2, "0");
  const rgbHex = ([r, g, b]) => `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  const hexRgb = hex => {
    const h = hex.replace("#", "");
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
  };

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const l = (max + min) / 2;
    if (max === min) return [0, 0, l];
    const d = max - min;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let h;
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    return [h / 6, s, l];
  }

  function hslToRgb(h, s, l) {
    if (s === 0) { const v = Math.round(l * 255); return [v, v, v]; }
    const hue = t => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    return [hue(h + 1 / 3), hue(h), hue(h - 1 / 3)].map(v => Math.round(v * 255));
  }

  function luminance([r, g, b]) {
    const f = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  }

  // Lightest version of a hue that white text still reads on (4.6:1 or better)
  function maxLightForWhite(h, s) {
    let lo = 0, hi = 1;
    for (let i = 0; i < 14; i++) {
      const mid = (lo + hi) / 2;
      const ratio = 1.05 / (luminance(hslToRgb(h, s, mid)) + 0.05);
      if (ratio >= 4.6) lo = mid; else hi = mid;
    }
    return lo;
  }

  function paletteFrom(primary, secondary) {
    const [h, s0, l] = rgbToHsl(...primary);
    const s = Math.min(s0, 0.82);
    const top = clamp(l, 0.16, maxLightForWhite(h, s));
    const [h2, s20, l2] = rgbToHsl(...secondary);
    const s2 = Math.min(s20, 0.82);
    const alt = clamp(l2, 0.14, maxLightForWhite(h2, s2));
    return {
      glow: rgbHex(hslToRgb(h, s, top)),
      base: rgbHex(hslToRgb(h, s, Math.max(0.1, top - 0.1))),
      alt: rgbHex(hslToRgb(h2, s2, Math.max(0.1, alt - 0.04)))
    };
  }

  // Find the strongest color in an image, and a second, different one
  function extractColors(img) {
    const w = 48;
    const h = Math.max(1, Math.round(w * (img.naturalHeight || 9) / (img.naturalWidth || 16)));
    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;     // throws if the image isn't readable
    const BINS = 36;
    const bins = Array.from({ length: BINS }, () => ({ w: 0, r: 0, g: 0, b: 0 }));
    let ar = 0, ag = 0, ab = 0, an = 0;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const [hh, ss, ll] = rgbToHsl(r, g, b);
      if (ll < 0.06 || ll > 0.96) continue;               // skip letterboxing and paper white
      ar += r; ag += g; ab += b; an++;
      if (ss < 0.14) continue;
      const weight = ss * (1 - Math.abs(ll - 0.5) * 1.3);
      if (weight <= 0) continue;
      const bin = bins[Math.floor(hh * BINS) % BINS];
      bin.w += weight; bin.r += r * weight; bin.g += g * weight; bin.b += b * weight;
    }
    const avg = an ? [ar / an, ag / an, ab / an].map(Math.round) : [40, 40, 44];
    const score = i => bins[i].w + 0.5 * (bins[(i + 1) % BINS].w + bins[(i + BINS - 1) % BINS].w);
    const order = bins.map((_, i) => i).sort((a, b) => score(b) - score(a));
    const colorOf = i => { const x = bins[i]; return [x.r / x.w, x.g / x.w, x.b / x.w].map(Math.round); };
    const total = bins.reduce((t, x) => t + x.w, 0);
    if (!order.length || bins[order[0]].w < Math.max(1.5, total * 0.08)) {
      return { primary: avg, secondary: avg };            // mostly grey art
    }
    const p = order[0];
    const far = order.find(i => {
      const d = Math.min(Math.abs(i - p), BINS - Math.abs(i - p));
      return d >= 4 && bins[i].w >= bins[p].w * 0.15;
    });
    return { primary: colorOf(p), secondary: far != null ? colorOf(far) : avg };
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.referrerPolicy = "no-referrer";
      const timer = setTimeout(() => reject(new Error("timeout")), 8000);
      img.onload = () => { clearTimeout(timer); resolve(img); };
      img.onerror = () => { clearTimeout(timer); reject(new Error("load")); };
      img.src = src;
    });
  }

  // colors of any cover image; through the proxy if its server won't let the page read it
  const artCache = new Map();
  function artFrom(url) {
    if (artCache.has(url)) return artCache.get(url);
    const job = (async () => {
      const sources = [url];
      if (COLOR_PROXY) sources.push(COLOR_PROXY + encodeURIComponent(url.replace(/^https?:\/\//i, "")));
      let colors = null;
      for (const src of sources) {
        try { colors = extractColors(await loadImage(src)); break; } catch (e) { /* try the next */ }
      }
      return { colors, img: url };
    })();
    if (artCache.size > 60) artCache.delete(artCache.keys().next().value);
    artCache.set(url, job);
    return job;
  }
  const thumbFor = videoId => `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/mqdefault.jpg`;

  const stationPalette = s => {
    const [a, b] = s.backdrop || s.colors || ["#3A3A3C", "#1C1C1E"];
    return paletteFrom(hexRgb(a), hexRgb(b));
  };

  let backdropKey = null, backdropFlip = 0;
  const bdLayers = el.backdrop ? Array.from(el.backdrop.querySelectorAll(".bd-layer")) : [];

  function paintBackdrop(pal, img) {
    if (!bdLayers.length) return;
    backdropFlip = 1 - backdropFlip;
    const next = bdLayers[backdropFlip], prev = bdLayers[1 - backdropFlip];
    next.style.background =
      `radial-gradient(80% 65% at 12% 0%, ${pal.glow} 0%, ${pal.glow}00 72%),` +
      `radial-gradient(75% 70% at 100% 100%, ${pal.alt} 0%, ${pal.alt}00 70%),` +
      `${pal.base}`;
    const artLayer = next.querySelector(".bd-art");
    artLayer.style.backgroundImage = img ? `url("${img}")` : "none";
    next.classList.add("is-on");
    prev.classList.remove("is-on");
    document.body.classList.add("is-tinted");
    document.body.style.setProperty("--tint", pal.base);
    document.body.style.setProperty("--nav-bg", `${pal.base}b8`);
    el.themeMetas.forEach(m => m.setAttribute("content", pal.base));
  }

  function clearBackdrop() {
    bdLayers.forEach(l => l.classList.remove("is-on"));
    document.body.classList.remove("is-tinted");
    document.body.style.removeProperty("--tint");
    document.body.style.removeProperty("--nav-bg");
    el.themeMetas.forEach(m => m.setAttribute("content", m.dataset.default || m.getAttribute("content")));
  }
  el.themeMetas.forEach(m => { m.dataset.default = m.getAttribute("content"); });

  function updateBackdrop() {
    let key = null, station = null, coverUrl = null;
    if (state.power) {
      station = state.active ? byId(state.active) : shownStation();
      const mine = state.active === station.id;
      if (station.kind === "youtube" && mine && state.track.id) {
        coverUrl = thumbFor(state.track.id);
        key = `yt:${state.track.id}`;
      } else if (station.kind === "stream" && mine && state.status[station.id] === "playing" && state.track.art) {
        coverUrl = state.track.art;
        key = `art:${state.track.art}`;
      } else {
        key = `st:${station.id}`;
      }
    }
    if (key === backdropKey) return;
    backdropKey = key;
    if (!key) { clearBackdrop(); return; }
    if (!coverUrl) { paintBackdrop(stationPalette(station)); return; }
    // keep the current colors until the new artwork has been read
    artFrom(coverUrl).then(({ colors, img }) => {
      if (backdropKey !== key) return;
      const pal = colors ? paletteFrom(colors.primary, colors.secondary) : stationPalette(station);
      paintBackdrop(pal, img);
    });
  }

  /* ───────── switching stations on and off ───────── */

  const engineFor = s => (s.kind === "youtube" ? ytEngine : streamEngine);

  function setStatus(id, st) { state.status[id] = st; }

  function setActive(id) {
    const prev = state.active && byId(state.active);
    if (prev) engineFor(prev).stop(prev);
    state.active = id || null;
    state.needsTap = false;
    // YouTube shows its own song on the lock screen; drop the live station's
    if (id && byId(id).kind === "youtube" && "mediaSession" in navigator) {
      try { navigator.mediaSession.metadata = null; } catch (e) { /* ignore */ }
    }
    state.track = { id: "", title: "", artist: "", album: "", art: "" };
    if (id) {
      const s = byId(id);
      engineFor(s).start(s);
    }
  }

  function wanted() {
    if (!state.power) return null;
    if (state.glide) return state.glide.target;
    const n = nearest(state.freq);
    return Math.abs(n.dial - state.freq) < LOCK ? n.id : null;
  }

  let pendingId = null, pendingTimer = 0;

  function update() {
    const want = wanted();
    if (want !== state.active) {
      if (state.dragging && want) {
        // while dragging, only start a station once the needle rests in its band
        if (state.active) setActive(null);
        if (pendingId !== want) {
          clearTimeout(pendingTimer);
          pendingId = want;
          pendingTimer = setTimeout(() => {
            pendingId = null;
            if (wanted() === want && state.active !== want) { setActive(want); mix(); render(); }
          }, 160);
        }
      } else {
        clearTimeout(pendingTimer);
        pendingId = null;
        setActive(want);
      }
    } else if (pendingId) {
      clearTimeout(pendingTimer);
      pendingId = null;
    }
    mix();
    render();
  }

  function mix() {
    let music = 0, hiss = 0;
    if (state.power) {
      if (state.active) {
        const sig = signalFor(state.active);
        const st = state.status[state.active];
        if (st === "playing") { music = sig; hiss = 1 - sig; }
        else if (st === "connecting") hiss = state.needsTap ? 0.12 : Math.max(1 - sig, 0.3);
        else if (st === "error") hiss = 0;
        else hiss = 1 - sig;
      } else {
        hiss = 1;
      }
    }
    if (state.active) {
      const s = byId(state.active);
      engineFor(s).volume(volCurve(state.volume) * music, s);
    }
    setStatic(hiss);
  }

  /* ───────── tuning ───────── */

  let raf = 0;
  const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  // on phones the presets scroll sideways; bring the chosen one into view
  function revealPreset(id) {
    const b = presetBtns[id], box = el.presets;
    if (!b || box.scrollWidth <= box.clientWidth + 1) return;
    const r = b.getBoundingClientRect(), br = box.getBoundingClientRect();
    const behavior = reduceMotion.matches ? "auto" : "smooth";
    if (r.left < br.left + 12) box.scrollBy({ left: r.left - br.left - 18, behavior });
    else if (r.right > br.right - 12) box.scrollBy({ left: r.right - br.right + 18, behavior });
  }

  function tuneTo(id, { powerOn = true } = {}) {
    const s = byId(id);
    if (!s) return;
    if (!document.hidden) revealPreset(id);
    ensureAudio();
    if (powerOn) state.power = true;
    cancelAnimationFrame(raf);
    const from = state.freq, to = s.dial, dist = Math.abs(to - from);
    if (dist < 0.01 || reduceMotion.matches || document.hidden) {
      state.glide = null;
      state.freq = to;
      update();
      save();
      return;
    }
    state.glide = { from, to, t0: performance.now(), dur: clamp(260 + dist * 40, 260, 950), target: id };
    update();
    raf = requestAnimationFrame(stepGlide);
  }

  function stepGlide(now) {
    const g = state.glide;
    if (!g) return;
    const t = clamp((now - g.t0) / g.dur, 0, 1);
    state.freq = g.from + (g.to - g.from) * ease(t);
    if (t >= 1) {
      state.freq = g.to;
      state.glide = null;
      update();
      save();
      return;
    }
    update();
    raf = requestAnimationFrame(stepGlide);
  }

  function cancelGlide() {
    cancelAnimationFrame(raf);
    state.glide = null;
  }

  function stepStation(dir, { liveOnly = false } = {}) {
    const cur = shownStation();
    if (liveOnly) {
      // from the lock screen: YouTube won't start in the background, so skip
      // to the next live station, wrapping around the dial
      let live = byDial.filter(x => x.kind === "stream" && (x === cur || !streamFailed.has(x.id)));
      if (live.length < 2) live = byDial.filter(x => x.kind === "stream");
      if (!live.length) return;
      const after = dir > 0 ? live.find(x => x.dial > cur.dial) || live[0]
                            : live.slice().reverse().find(x => x.dial < cur.dial) || live[live.length - 1];
      if (after !== cur) tuneTo(after.id, { powerOn: true });
      return;
    }
    const i = byDial.indexOf(cur);
    const next = byDial[clamp(i + dir, 0, byDial.length - 1)];
    if (next !== cur || Math.abs(cur.dial - state.freq) > 0.01) tuneTo(next.id, { powerOn: state.power });
  }

  function togglePower(force) {
    const on = typeof force === "boolean" ? force : !state.power;
    if (on) ensureAudio();
    if (on === state.power) return;
    state.power = on;
    if (on) {
      const n = nearest(state.freq);
      if (Math.abs(n.dial - state.freq) > 0.01) { tuneTo(n.id); return; }
    } else {
      cancelGlide();
      const n = nearest(state.freq);
      state.freq = n.dial;
    }
    update();
    if ("mediaSession" in navigator) {
      try { navigator.mediaSession.playbackState = on ? "playing" : "paused"; } catch (e) { /* ignore */ }
    }
  }

  function retry() {
    const id = state.active;
    if (!id) return;
    ensureAudio();
    const s = byId(id);
    setActive(null);
    if (s.kind === "youtube") {
      delete queues[id];                 // read its playlists afresh
      if (ytApiFailed) ytApiFailed = false;
    }
    update();
  }

  /* dragging the dial */

  function freqFromX(x) {
    const r = el.scale.getBoundingClientRect();
    const f = MIN + clamp((x - r.left) / r.width, 0, 1) * (MAX - MIN);
    return Math.round(f * 20) / 20;
  }

  el.scale.addEventListener("pointerdown", e => {
    if (e.button !== 0) return;
    e.preventDefault();
    try { el.scale.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    if (state.power) ensureAudio();
    cancelGlide();
    state.dragging = true;
    el.dial.classList.add("is-dragging");
    el.scale.focus({ preventScroll: true });
    state.freq = freqFromX(e.clientX);
    update();
  });
  el.scale.addEventListener("pointermove", e => {
    if (!state.dragging) return;
    state.freq = freqFromX(e.clientX);
    update();
  });
  const endDrag = () => {
    if (!state.dragging) return;
    state.dragging = false;
    el.dial.classList.remove("is-dragging");
    tuneTo(nearest(state.freq).id, { powerOn: state.power });
  };
  el.scale.addEventListener("pointerup", endDrag);
  el.scale.addEventListener("pointercancel", endDrag);
  el.scale.addEventListener("lostpointercapture", endDrag);

  el.scale.addEventListener("keydown", e => {
    const keys = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -1, PageUp: 1 };
    if (e.key in keys) { e.preventDefault(); stepStation(keys[e.key]); }
    else if (e.key === "Home") { e.preventDefault(); tuneTo(byDial[0].id, { powerOn: state.power }); }
    else if (e.key === "End") { e.preventDefault(); tuneTo(byDial[byDial.length - 1].id, { powerOn: state.power }); }
  });

  /* ───────── controls ───────── */

  el.power.addEventListener("click", () => togglePower());
  el.retry.addEventListener("click", retry);

  function paintVolume() {
    el.volume.value = Math.round(state.volume * 100);
    el.volume.style.setProperty("--fill", `${Math.round(state.volume * 100)}%`);
  }
  el.volume.addEventListener("input", () => {
    state.volume = clamp(el.volume.value / 100, 0, 1);
    paintVolume();
    mix();
    save();
  });

  el.staticBtn.addEventListener("click", () => {
    state.staticOn = !state.staticOn;
    lastStatic = -1;
    mix();
    renderSettings();
    save();
  });

  el.sleep.addEventListener("click", () => {
    state.sleepIndex = (state.sleepIndex + 1) % SLEEP_STEPS.length;
    const mins = SLEEP_STEPS[state.sleepIndex];
    state.sleepAt = mins ? Date.now() + mins * 60000 : 0;
    renderSettings();
  });

  function tickSleep() {
    if (state.sleepAt && Date.now() >= state.sleepAt) {
      state.sleepAt = 0;
      state.sleepIndex = 0;
      togglePower(false);
    }
    renderSettings();
  }

  function renderSettings() {
    if (state.sleepAt) {
      const left = Math.max(1, Math.ceil((state.sleepAt - Date.now()) / 60000));
      setText(el.sleep, `${left} min`);
      el.sleep.setAttribute("aria-label", `Sleep timer, ${left} minutes left. Change`);
    } else {
      setText(el.sleep, "off");
      el.sleep.setAttribute("aria-label", "Sleep timer, off. Change");
    }
    setText(el.staticBtn, state.staticOn ? "on" : "off");
    el.staticBtn.setAttribute("aria-pressed", String(state.staticOn));
    el.staticBtn.setAttribute("aria-label", `Tuning static, ${state.staticOn ? "on" : "off"}`);
  }

  document.addEventListener("keydown", e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    const t = e.target;
    const typing = t && t.closest && t.closest("input, textarea, select, [contenteditable]");
    const onControl = t && t.closest && t.closest("button, a");
    if ((e.key === " " || e.code === "Space") && !typing && !onControl) {
      e.preventDefault();
      togglePower();
    } else if (/^[0-9]$/.test(e.key) && !typing) {
      const i = e.key === "0" ? 9 : Number(e.key) - 1;
      const s = STATIONS[i];
      if (s) { e.preventDefault(); tuneTo(s.id); }
    }
  });

  /* lock screen and headphone controls (for the live streams) */

  // stationOnly: show the station rather than the song. Used when the phone
  // locks, because the page may sleep and the song shown would go stale.
  let mediaStationOnly = true;
  function setMediaSession(s, stationOnly = false, playback = "playing") {
    if (!("mediaSession" in navigator) || !window.MediaMetadata) return;
    try {
      const t = !stationOnly && state.active === s.id && state.track.title ? state.track : null;
      const show = currentShow(s, zoned(s));
      const stationArt = s.artwork ? [{ src: s.artwork, sizes: "512x512", type: "image/png" }] : [];
      navigator.mediaSession.metadata = new MediaMetadata(t ? {
        title: t.title,
        artist: t.artist,
        album: s.name,
        artwork: t.art ? [{ src: t.art, sizes: "500x500" }] : stationArt
      } : {
        title: show ? show.show : s.name,
        artist: show ? s.name : taglineFor(s),
        album: show ? taglineFor(s) : "",
        artwork: stationArt
      });
      mediaStationOnly = !t;
      navigator.mediaSession.playbackState = playback;
    } catch (e) { /* ignore */ }
  }
  if ("mediaSession" in navigator) {
    const h = (action, fn) => { try { navigator.mediaSession.setActionHandler(action, fn); } catch (e) { /* unsupported */ } };
    h("play", () => togglePower(true));
    h("pause", () => togglePower(false));
    h("stop", () => togglePower(false));
    h("nexttrack", () => stepStation(1, { liveOnly: document.hidden }));
    h("previoustrack", () => stepStation(-1, { liveOnly: document.hidden }));
  }

  // leaving the page: the lock screen shows the station; back again: the song
  document.addEventListener("visibilitychange", () => {
    const s = state.active && byId(state.active);
    if (!s || s.kind !== "stream" || state.status[s.id] !== "playing") return;
    if (document.hidden) setMediaSession(s, true);
    else { setMediaSession(s); readNowPlaying(); }
  });

  /* ───────── drawing the state ───────── */

  function setText(node, text) {
    if (node.textContent !== text) node.textContent = text;
  }

  function render() {
    const s = shownStation();
    const here = state.active === s.id;
    const st = here ? state.status[s.id] : "idle";
    const inBand = Math.abs(s.dial - state.freq) < LOCK;

    const deviceStatus = !state.power ? "off" : !state.active ? "searching" : state.status[state.active];
    el.device.dataset.power = state.power ? "on" : "off";
    el.device.dataset.status = deviceStatus;
    el.device.dataset.kind = s.kind;
    el.device.dataset.station = s.id;
    el.device.dataset.tap = state.needsTap && state.power ? "1" : "0";

    // screen: the station's cover, or its own YouTube player once music is playing
    for (const id in covers) covers[id].classList.toggle("is-shown", id === s.id);
    if (yt.layer) yt.layer.classList.toggle("is-shown", s.kind === "youtube");
    const showPlayer = s.kind === "youtube" && here && state.power && !!yt.layer &&
      (st === "playing" || state.needsTap);
    el.screen.classList.toggle("show-player", showPlayer);
    el.hint.hidden = !(state.needsTap && here && state.power);
    const cover = s.kind === "stream" && here && state.power && st === "playing" ? state.track.art : "";
    if (cover && screenArt.dataset.src !== cover) {
      screenArt.dataset.src = cover;
      screenArt.classList.remove("is-loaded");
      $(".screen-art-blur", screenArt).style.backgroundImage = `url("${cover.replace(/["\\]/g, "")}")`;
      screenArtImg.src = cover;
    }
    screenArt.classList.toggle("is-shown", !!cover);

    // headline
    setText(el.numeral, s.numeral || "");
    el.numeral.classList.toggle("is-long", (s.numeral || "").length > 4);
    setText(el.name, s.name);
    setText(el.tagline, taglineFor(s));

    let status = "Off";
    if (state.power) {
      if (!state.active) status = "Tuning";
      else if (state.status[state.active] === "connecting") status = state.needsTap ? "Tap to start" : "Tuning in";
      else if (state.status[state.active] === "playing") status = byId(state.active).kind === "stream" ? "Live" : "Playing";
      else if (state.status[state.active] === "error") status = "Can\u2019t connect";
    }
    setText(el.statusText, status);

    // what's on
    let label = "", title = "", sub = "";
    if (s.kind === "stream" && here && state.power && st === "playing" && state.track.title) {
      label = "Now playing";
      title = state.track.title;
      sub = state.track.artist;
    } else if (s.kind === "stream") {
      const z = zoned(s);
      const show = currentShow(s, z);
      label = "On air";
      title = show ? show.show : `Live from ${s.city || "the station"}`;
      sub = z && s.city ? `It\u2019s ${z.clock} in ${s.city}` : "";
    } else if (here && state.track.title && state.power) {
      label = "Now playing";
      title = state.track.title;
      sub = state.track.artist;
    } else {
      label = "On this station";
      title = s.shuffleLine || `A shuffle of ${s.trackCount || "many"} songs`;
      sub = s.albumLine || "";
    }
    setText(el.nowLabel, label);
    setText(el.nowTitle, title);
    setText(el.nowSub, sub);

    // problems
    const failing = here && st === "error" && state.power;
    el.alert.hidden = !failing;
    if (failing) {
      setText(el.alertText, s.errorText || `${s.name} didn\u2019t load. Check your connection, then try again.`);
      if (s.link) {
        el.alertLink.hidden = false;
        el.alertLink.href = s.link;
        setText(el.alertLink, s.linkLabel || "Open the station");
      } else {
        el.alertLink.hidden = true;
      }
    }

    // power button and hint
    el.power.setAttribute("aria-pressed", String(state.power));
    el.power.setAttribute("aria-label", state.power ? "Turn off" : "Turn on");
    let hint = "Press play, or drag the dial to tune.";
    if (state.power) {
      if (!state.active) hint = "Between stations.";
      else if (st === "connecting") hint = state.needsTap ? "Tap the artwork to start." : `Tuning in to ${s.name}\u2026`;
      else if (st === "playing") {
        if (s.kind === "youtube") hint = TOUCH ? "Shuffle is on. YouTube stops this when your screen locks." : "Shuffle is on. Songs keep coming.";
        else if (HOME_SCREEN_APP) hint = "Live. To keep it playing in your pocket, open Dial in Safari.";
        else hint = TOUCH ? "Live. Keeps playing with the screen off." : `Streaming live from ${s.city || "the station"}.`;
      }
      else if (st === "error") hint = "";
    }
    setText(el.powerHint, hint);
    el.powerHint.hidden = !hint;

    // dial
    placeNeedle();
    const tuned = inBand ? s.id : null;
    layoutMarkers(tuned);
    for (const id in markerEls) {
      markerEls[id].label.classList.toggle("is-tuned", id === tuned && state.power);
      markerEls[id].dot.classList.toggle("is-tuned", id === tuned && state.power);
    }
    for (const id in presetBtns) presetBtns[id].setAttribute("aria-pressed", String(id === tuned && !state.dragging));
    el.lamp.classList.toggle("is-on", state.power && state.active === tuned && state.status[tuned] === "playing" && signalFor(tuned) > 0.85);
    el.scale.setAttribute("aria-valuenow", state.freq.toFixed(1));
    el.scale.setAttribute("aria-valuetext", inBand ? `${s.name}` : `${state.freq.toFixed(1)} MHz, between stations`);

    // station list
    for (const id in cards) {
      const playing = isPlaying(id);
      cards[id].card.classList.toggle("is-playing", playing);
      setText(cards[id].label, playing ? "Turn off" : "Tune in");
      cards[id].btn.setAttribute("aria-label", playing ? `Turn off ${byId(id).name}` : `Tune in to ${byId(id).name}`);
    }

    // page color
    updateBackdrop();

    // tab title
    let docTitle = "Dial";
    if (state.power && state.active && state.status[state.active] === "playing") {
      const a = byId(state.active);
      docTitle = state.track.title
        ? `${state.track.title} \u2013 ${a.name}`
        : `${a.name} \u2013 Dial`;
    }
    if (document.title !== docTitle) document.title = docTitle;
  }

  /* ───────── start ───────── */

  paintVolume();
  renderSettings();
  drawScale();
  render();

  if ("ResizeObserver" in window) new ResizeObserver(drawScale).observe(el.scale);
  else window.addEventListener("resize", drawScale);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { lastLayoutKey = ""; render(); });

  setInterval(() => { tickSleep(); render(); }, 15000);

  // load YouTube's player code, and the last station's song list, in the
  // background so the first tune-in is quick
  loadYouTubeAPI();
  setTimeout(() => warmUp(startStation), 1500);

  // handy for checking things from the browser console
  window.dial = { state, tuneTo, togglePower, stepStation, render, paletteFrom, extractColors, paintBackdrop, stationPalette };
})();
