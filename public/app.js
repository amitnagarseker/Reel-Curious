'use strict';
{
const SUBJECTS = {
  science: { name: 'Science', line: 'Space, inventions, the human body and the questions nobody has answered yet.', topics: {
    'Space and stars': /\b(space|stars?|galax|universe|cosm|neptune|pluto|asteroid|dark matter|big bang|telescope)/i, 'Black holes': /black hole/i, 'Moon and Mars': /\b(moon|mars|artemis|lunar)\b/i,
    'Artificial intelligence': /\b(A\.?I\.?|robots?|neural|language models?)\b/, 'Quantum and physics': /\b(quantum|physics|relativity|atoms?|gravity|nuclear)/i, 'The human body': /\b(body|brain|cells?|virus|immune|memor|cancer|skeleton)/i,
    'Engineering': /\b(engineer|built|build|machine|stealth|flight|plane|cable|gyroscope|supersonic|helicopter)/i, 'Ancient life': /\b(fossil|dinosaur|extinction|evolution|before humans|footprints)/i } },
  history: { name: 'History', line: 'Lost cities, great journeys and the people who changed how we live.', topics: {
    'Ancient Rome': /\b(rom(e|an|ans)|pompeii|carthage|cannae|caesar)\b/i, 'Ancient Egypt': /\b(egypt|pharaoh|pyramid|mumm|rosetta)/i, 'The Middle Ages': /\b(medieval|viking|castle|knight|bayeux|monaster|tapestry)/i,
    'World wars': /\b(ww(i|ii|1|2)|world war|bismarck|battleship)/i, 'Prehistoric life': /\b(dinosaur|prehistoric|fossil|extinct|ice age|evolution|ancestor)/i, 'Empires and leaders': /\b(empire|napoleon|alexander|king|queen|emperor|frederick|greene)\b/i,
    'Daily life in the past': /\b(victorian|could you (last|survive)|daily life|jobs|bread|christmas|holiday|santa|winter)/i, 'Museum treasures': /\b(museum|curator|helmet|babylon|sutton hoo|replica)/i } },
  geography: { name: 'Geography', line: 'Wild places, faraway countries and the forces that shape the planet.', topics: {
    'Oceans': /\b(ocean|sea|seas|underwater|whales?|reef|coral|shark|kelp|bay)\b/i, 'Big cats and predators': /\b(lions?|tiger|cheetah|jaguar|predator|cats|killers?|wolves|bears?|hunt)/i, 'Volcanoes and disasters': /\b(volcan|tsunami|earthquake|eruption|disaster|hurricane)/i,
    'Rainforests': /\b(rainforest|amazon|jungle|forests?)\b/i, 'Africa': /\b(africa|sahara|uganda|botswana|maasai|savannah|egypt|zebras?)/i, 'Countries and borders': /\b(countr|border|independ|islands?|governments?|map)/i,
    'Ice and winter': /\b(winter|arctic|antarctic|ice|polar|glacier|sub-zero|aurora)/i, 'Birds': /\b(birds?|parrot|eagle|hummingbird|woodpecker)/i } },
  sports: { name: 'Sports', line: 'The stories, tactics and science behind the games you play and watch.', topics: {
    'Football': /^(?!.*(cricket|kapil|t20)).*\b(football|premier league|liverpool|goals?|ronaldo|messi|haaland|world cup|man(chester)? u|real madrid|klopp|fifa)/i, 'Cricket': /\b(cricket|kapil|test match|t20|tendulkar|dhoni|icc)\b/i, 'Olympics': /\bolympic/i, 'Paralympics': /\bparalympi/i,
    'Track and road running': /\b(running|sprint|marathon|distance|hurdles|relay|bolt|100m)/i, 'Sport and money': /\b(nike|adidas|money|rich|wealth|sold|expensive|millions|buy)/i, 'Extreme sports': /\b(climb|ski|jump|bike|macaskill|drone|alps|everest)/i, 'Tactics': /\b(tactic|press|analys|why .* (defenders|good)|evolving)/i } },
  learning: { name: 'Learning', line: 'Maths, study skills and big ideas that help at school and beyond it.', topics: {
    'Maths puzzles': /\b(riddle|puzzle|problem|solve|hotel|sudoku|paradox|counting)/i, 'Big maths ideas': /\b(calculus|infinity|riemann|hypothesis|fourier|entropy|number|maths?|formula|theorem)/i, 'Biology': /\b(cells?|dna|mitosis|meiosis|biolog|biomolecule|enzyme|ecology|evolution|anatomy)/i,
    'Mind and brain': /\b(brain|psycholog|memory|sleep|wake up|language|habit|phone)/i, 'Physics and space': /\b(quantum|physic|universe|stars|big bang|time|webb|CERN|LHC)\b/i, 'Chemistry': /\b(chemi|mineral|atoms?|experiments)/i,
    'Geology': /\b(geolog|earth|mars|warming)/i, 'Government': /\b(government|president|congress|bureaucracy|gerrymander)/i, 'Study skills': /\b(study|exam|notes|practi[cs]e|learn(ed|ing)? to)/i } }
};
document.getElementById('type').media = 'all';
const main = document.getElementById('main'), $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const DAY = 864e5, short = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
let lib, byId = {}, player = null, ticker = 0;

// Everything personal stays in this browser.
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('bp.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('bp.' + k, JSON.stringify(v)); } catch {} }
};
const real = v => v && /^[\w-]{11}$/.test(v.id) && Object.hasOwn(SUBJECTS, v.s) && !lib.blocked?.includes(v.id);
const kept = k => store.get(k, []).filter(real).map(x => ({ ...x, ...byId[x.id] }));
const brief = v => ({ id: v.id, t: v.t, c: v.c, s: v.s, l: v.l, d: v.d });
let progress = store.get('progress', {});
// Every video watched for more than a few seconds, newest first. Videos that have since left the library stay in it.
const watched = () => Object.entries(progress).map(([id, p]) => ({ p, v: byId[id] || p?.v })).filter(x => x.p?.d && real(x.v)).sort((a, b) => b.p.at - a.p.at);
const find = id => byId[id] || kept('list').find(x => x.id === id) || watched().find(x => x.v.id === id)?.v;
const over = p => p.t / p.d >= .95;

const age = v => Math.max(1, (Date.now() - Date.parse(v.p)) / DAY);
const heat = v => v.v / age(v);
const clean = t => t.replace(/\s*[|\-–—•]\s*(BBC Earth( Science)?|National Geographic|Nat Geo Animals|Numberphile|Khan Academy|NOVA.*|PBS|Free Documentary Nature|History Hit|Smithsonian Channel)\s*(?=\||$)/gi, '').replace(/(\s*\|\s*)+$/, '').trim();
const ago = v => { const d = Math.floor(age(v)); return d < 2 ? 'New today' : d < 14 ? d + ' days ago' : d < 60 ? Math.round(d / 7) + ' weeks ago' : d < 700 ? Math.round(d / 30.4) + ' months ago' : Math.round(d / 365) + ' years ago'; };
const mins = l => { const p = String(l).split(':').map(Number), m = p.length === 3 ? p[0] * 60 + p[1] : p[0]; return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`; };
const thumb = (id, f = 'mqdefault') => `https://i.ytimg.com/vi/${encodeURIComponent(id)}/${f}.jpg`;
const cap = (list, per, n) => { const c = {}; return list.filter(v => (c[v.c] = (c[v.c] || 0) + 1) <= per).slice(0, n); };
const recent = s => { const all = lib.videos.filter(v => (!s || v.s === s) && v.k.includes('new')); const r = all.filter(v => age(v) <= 60); return r.length >= 8 ? r : all; };
const trending = (s, n, per = 2) => cap(recent(s).sort((a, b) => heat(b) - heat(a)), per, n);
const topics = s => Object.entries(SUBJECTS[s].topics).map(([name, re]) => { const l = recent(s).filter(v => re.test(v.t)); return { name, re, n: l.length, h: l.reduce((a, v) => a + heat(v), 0) }; }).filter(x => x.n).sort((a, b) => b.h - a.h).slice(0, 6);

const mark = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-5-6 5z"/></svg>';
const saved = id => store.get('list', []).some(x => x.id === id);
const left = p => over(p) ? 'Finished' : `${Math.max(1, Math.round((p.d - p.t) / 60))} min left`;
const card = (v, info) => {
  const p = progress[v.id];
  return `<article class="card"><div class="pic"><img src="${thumb(v.id)}" alt="" loading="lazy" decoding="async">${v.l ? `<span class="tag">${esc(mins(v.l))}</span>` : ''}${p?.d ? `<span class="done" style="width:${Math.min(100, p.t / p.d * 100)}%"></span>` : ''}</div>
  <h3><a href="#/watch/${esc(v.id)}">${esc(clean(v.t))}</a></h3><p>${esc(v.c)}${info === 'history' ? ' · ' + left(p) : v.p ? ' · ' + (info === 'views' ? short.format(v.v) + ' views' : ago(v)) : ''}</p>${v.l && v.d ? `<p class="d">${esc(v.d)}</p>` : ''}
  <button class="save" data-save="${esc(v.id)}" aria-pressed="${saved(v.id)}" aria-label="Save ${esc(clean(v.t))} to my list">${mark}</button>${info === 'history' ? `<button class="drop" data-drop="${esc(v.id)}" aria-label="Remove ${esc(clean(v.t))} from watched videos">Remove</button>` : ''}</article>`;
};
const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
const row = (l, i) => l.length ? `<div class="rail"><div class="row">${l.map(v => card(v, i)).join('')}</div><button class="go prev" data-by="-1" aria-label="Scroll back">${arrow}</button><button class="go" data-by="1" aria-label="Scroll on">${arrow}</button></div>` : '';
const FIRST = 8, more = new Set();
const grid = (l, i, key) => { const cut = key && l.length > FIRST + 3 && !more.has(key); return l.length ? `<div class="grid">${(cut ? l.slice(0, FIRST) : l).map(v => card(v, i)).join('')}</div>${cut ? `<button class="more" data-more="${key}">Show all ${l.length}</button>` : ''}` : ''; };
const band = (title, body, o = {}) => body && `<section class="band ${o.c ? 'fill' : ''}" ${o.id ? `id="${o.id}" ` : ''}${o.c ? `style="--c:var(--${o.c})"` : ''}><div class="in"><div class="head"><h2>${title}</h2>${o.link || ''}${o.line ? `<p>${o.line}</p>` : ''}</div>${body}</div></section>`;
const slug = s => s.toLowerCase().replace(/ /g, '-');
// Picture tiles, busiest topic first. The picture is a hand-picked documentary if there is one, else the most watched.
const tiles = s => {
  const used = new Set(), all = everything().filter(v => v.s === s);
  return `<div class="tiles">${topics(s).map((x, i) => {
    const l = all.filter(v => x.re.test(v.t)).sort((a, b) => !!b.l - !!a.l || b.v - a.v), v = l.find(v => !used.has(v.id)) || l[0], n = l.length;
    used.add(v.id);
    return `<a href="#/topic/${s}/${slug(x.name)}"><img src="${thumb(v.id)}" alt="">${i ? '' : '<em>Most popular</em>'}<span><b>${x.name}</b>${n} ${n === 1 ? 'video' : 'videos'}</span></a>`;
  }).join('')}</div>`;
};

function home() {
  const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / DAY);
  const long = lib.picks.filter(v => v.l.length > 5 || parseInt(v.l) >= 35), h = long[(day * 7) % long.length];
  const going = watched().filter(x => x.p.t > 20 && !over(x.p)).map(x => x.v).slice(0, 8);
  return `<section class="hero"><img src="https://i.ytimg.com/vi_webp/${h.id}/maxresdefault.webp" data-alt="${thumb(h.id, 'hqdefault')}" alt="" fetchpriority="high"><div class="in"><p>Today's pick in ${SUBJECTS[h.s].name.toLowerCase()} · ${esc(mins(h.l))} · ${esc(h.c)}</p><h1>${esc(h.t)}</h1><p>${esc(h.d)}</p><div class="acts"><a class="btn play" href="#/watch/${h.id}">Watch now</a><button data-save="${h.id}" data-text aria-pressed="${saved(h.id)}">${saved(h.id) ? 'Saved' : 'Save for later'}</button></div></div></section>`
    + (going.length ? band('Keep watching', row(going), { link: '<a href="#/watched">All watched</a>' }) : '')
    + band('Trending across every subject', row(Object.keys(SUBJECTS).flatMap(s => trending(s, 2, 1)).sort((a, b) => heat(b) - heat(a))), { line: 'New uploads picking up the most views per day.' })
    + Object.entries(SUBJECTS).map(([s, x]) => band(x.name, row(mix(s)), { c: s, line: x.line, link: `<a href="#/${s}">All of ${x.name.toLowerCase()}</a>` })).join('');
}
// Alternates full-length picks with what is trending, so each row holds both.
function mix(s) {
  const day = new Date().getDate(), p = lib.picks.filter(v => v.s === s), t = trending(s, 7, 1), out = [];
  for (let i = 0; i < 5; i++) { out.push(p[(day + i) % p.length], t[i + 2]); }
  return [...new Set(out.filter(Boolean))];
}
function subject(s) {
  const x = SUBJECTS[s], t = trending(s, 8), used = new Set(t.map(v => v.id));
  const picks = lib.picks.filter(v => v.s === s);
  const top = cap(lib.videos.filter(v => v.s === s && v.k.includes('top') && !used.has(v.id)).sort((a, b) => b.v - a.v), 2, 12);
  top.forEach(v => used.add(v.id));
  const fresh = cap(lib.videos.filter(v => v.s === s && v.k.includes('new') && !used.has(v.id)).sort((a, b) => b.p.localeCompare(a.p)), 3, 16);
  return `<section class="band fill" style="--c:var(--${s})"><div class="in"><div class="title head"><h1>${x.name}</h1><p>${x.line}</p></div><div class="chips jump">${[['now', 'Trending'], ['picks', 'Hand-picked'], ['top', 'Most watched'], ['latest', 'Latest']].map(([k, n]) => `<button data-jump="${k}">${n}</button>`).join('')}</div></div></section>`
    + (topics(s).length ? band('Trending topics', tiles(s), { line: 'Pick one to see its videos.' }) : '')
    + band('Trending now', row(t), { id: 'now', line: 'New uploads picking up the most views per day.' })
    + band('Hand-picked documentaries', grid(picks, '', s + '-picks'), { id: 'picks' })
    + band('Most watched', grid(top, 'views', s + '-top'), { id: 'top' }) + band('Latest uploads', grid(fresh, '', s + '-latest'), { id: 'latest' });
}
const listing = (title, line, l, chips = '') => `<section class="band"><div class="in"><div class="title head"><h1>${esc(title)}</h1><p>${line}</p></div>${chips}${l.length ? grid(l) : '<div class="none"><p>Nothing here yet. Try a shorter word, or pick a subject above.</p></div>'}</div></section>`;
function topic(s, name) {
  const e = Object.entries(SUBJECTS[s].topics).find(([n]) => slug(n) === name);
  if (!e) return subject(s);
  const l = everything().filter(v => v.s === s && e[1].test(v.t)).sort((a, b) => !!b.l - !!a.l || (b.k?.includes('new') - a.k?.includes('new')) || heat(b) - heat(a));
  return listing(e[0], `${l.length} videos in <a href="#/${s}">${SUBJECTS[s].name.toLowerCase()}</a>, documentaries first.`, l);
}
const explore = () => `<section class="band"><div class="in"><div class="title head"><h1>Find something</h1><p>Search above, or start with a topic people are watching now.</p></div>${Object.entries(SUBJECTS).map(([s, x]) => `<h2 class="sub">${x.name}</h2><div class="chips">${topics(s).map(t => `<a class="btn" href="#/topic/${s}/${slug(t.name)}">${t.name}</a>`).join('')}</div>`).join('')}</div></section>`;
const everything = () => { const ids = new Set(lib.picks.map(v => v.id)); return [...lib.picks, ...lib.videos.filter(v => !ids.has(v.id))]; };
let only = '';
function search(q) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean).map(w => w.length > 4 ? w.replace(/(ies|es|s)$/, '') : w);
  const all = everything().map(v => { const t = v.t.toLowerCase(), rest = `${v.c} ${SUBJECTS[v.s].name} ${v.d || ''}`.toLowerCase(); let n = 0; for (const w of words) { if (t.includes(w)) n += 3; else if (rest.includes(w)) n++; else return null; } return { v, n: n + (v.l ? 1 : 0) }; }).filter(Boolean).sort((a, b) => b.n - a.n || (b.v.v || 0) - (a.v.v || 0)).map(x => x.v);
  const l = only ? all.filter(v => v.s === only) : all;
  const chips = `<div class="chips"><button data-only="" aria-pressed="${!only}">All ${all.length}</button>${Object.entries(SUBJECTS).map(([s, x]) => { const n = all.filter(v => v.s === s).length; return n ? `<button data-only="${s}" aria-pressed="${only === s}">${x.name} ${n}</button>` : ''; }).join('')}</div>`;
  return listing(`Results for ${q}`, l.length === 1 ? '1 video' : l.length + ' videos', l.slice(0, 80), all.length ? chips : '');
}
function mine() {
  const l = kept('list'), notes = store.get('notes', {}), withNotes = Object.keys(notes).filter(id => notes[id].length).map(id => byId[id]).filter(Boolean);
  return (l.length ? listing('My list', 'Saved in this browser only.', l) : `<div class="none"><h1>My list</h1><p style="margin-top:12px">Tap the bookmark on any video to keep it here for later.</p><a class="btn" href="#/">Find something to watch</a></div>`) + (withNotes.length ? band('Videos with your notes', grid(withNotes)) : '');
}

// Watched videos grouped by day, like the history on YouTube.
function past() {
  const l = watched(), days = new Map(), midnight = new Date().setHours(0, 0, 0, 0);
  if (!l.length) return `<div class="none"><h1>Watched videos</h1><p style="margin-top:12px">Videos you watch will show up here, so you can find them again.</p><a class="btn" href="#/">Find something to watch</a></div>`;
  for (const { v, p } of l) {
    const n = Math.round((midnight - new Date(p.at).setHours(0, 0, 0, 0)) / DAY), at = new Date(p.at);
    const name = n < 1 ? 'Today' : n < 2 ? 'Yesterday' : at.toLocaleDateString('en-GB', n < 7 ? { weekday: 'long' } : { day: 'numeric', month: 'long', ...(at.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) });
    days.set(name, [...(days.get(name) || []), v]);
  }
  return `<section class="band"><div class="in"><div class="title head"><h1>Watched videos</h1><button data-clear>Clear all</button><p>${l.length === 1 ? '1 video' : l.length + ' videos'}, kept in this browser only.</p></div>${[...days].map(([name, vs]) => `<h2 class="sub">${name}</h2>${grid(vs, 'history')}`).join('')}</div></section>`;
}

const clock = s => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
function related(v) {
  const res = Object.values(SUBJECTS[v.s]?.topics || {}).filter(r => r.test(v.t));
  return cap(everything().filter(x => x.id !== v.id && x.s === v.s).map(x => ({ x, n: res.filter(r => r.test(x.t)).length * 3 + (x.l ? 1.5 : 0) + (progress[x.id] ? -2 : 0) + Math.min(1, Math.log10((x.v || 1)) / 8) })).sort((a, b) => b.n - a.n).map(o => o.x), 2, 8);
}
const about = v => v.d ? esc(v.d) + (v.l ? '' : '…') : '';
function watch(id) {
  const v = find(id);
  if (!v) return '<div class="none"><h1>That video has left the library</h1><a class="btn" href="#/">Back to the start</a></div>';
  return `<div class="in watch"><div><div class="stage" id="stage"><div id="yt"></div></div><h1>${esc(clean(v.t))}</h1>
  <p class="meta"><a href="#/${v.s}">${SUBJECTS[v.s].name}</a> · ${esc(v.c)}${v.p ? ` · ${short.format(v.v)} views · ${ago(v)}` : v.l ? ' · ' + esc(mins(v.l)) : ''}</p>
  <div class="acts"><button data-back>Back</button><button data-save="${v.id}" data-text aria-pressed="${saved(v.id)}">${saved(v.id) ? 'Saved' : 'Save for later'}</button><button data-share>Share</button></div>
  <p class="about">${about(v)}</p>
  <section class="notes"><h2>My notes</h2><p class="meta">Each note remembers its moment in the video. Tap the time to jump back.</p><form id="note"><label class="hide" for="nt">New note</label><input id="nt" maxlength="300" placeholder="Something worth remembering" autocomplete="off"><button>Add note</button></form><ul id="notes"></ul></section></div>
  <aside class="side"><h2>Up next</h2>${related(v).map(x => card(x)).join('')}</aside></div>`;
}
function drawNotes(id) {
  const l = store.get('notes', {})[id] || [];
  $('#notes').innerHTML = l.map((n, i) => `<li><button class="at" data-at="${+n.t}" aria-label="Jump to ${clock(n.t)}">${clock(n.t)}</button><span>${esc(n.x)}</span><button data-del="${i}" aria-label="Delete note at ${clock(n.t)}">Delete</button></li>`).join('');
}
let api;
const loadApi = () => api ||= new Promise((ok, no) => {
  const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api';
  s.onerror = () => { api = null; s.remove(); no(); }; window.onYouTubeIframeAPIReady = ok; document.head.append(s);
});
const now = () => { try { return player?.getCurrentTime?.() || 0; } catch { return 0; } };
function keep(v) {
  try { const t = now(), d = player.getDuration(); if (d && t > 5) { progress = store.get('progress', progress); progress[v.id] = { t, d, at: Date.now(), v: brief(v) }; const e = Object.entries(progress).sort((a, b) => b[1].at - a[1].at).slice(0, 300); progress = Object.fromEntries(e); store.set('progress', progress); } } catch {}
}
function stop() { clearInterval(ticker); try { player?.destroy(); } catch {} player = null; }
function panel(title, v, extra = '') {
  stop();
  const n = related(v)[0], st = $('#stage'); if (!st) return;
  st.innerHTML = `<div class="msg"><h2>${title}</h2><div class="acts" style="margin:0;justify-content:center">${n ? `<a class="btn play" href="#/watch/${n.id}">Watch next: ${esc(clean(n.t).slice(0, 48))}</a>` : ''}${extra}</div></div>`;
}
async function start(id) {
  const v = find(id); if (!v) return;
  drawNotes(id);
  const mineNow = location.hash;
  const again = '<button data-again>Try again</button>';
  try { await loadApi(); } catch { if (location.hash === mineNow) panel('YouTube did not load. Check your connection.', v, again); return; }
  if (location.hash !== mineNow || !$('#yt')) return;
  const p = progress[id], from = p && !over(p) ? Math.floor(p.t) : 0;
  player = new YT.Player('yt', { host: 'https://www.youtube-nocookie.com', videoId: id, playerVars: { autoplay: 1, rel: 0, playsinline: 1, iv_load_policy: 3, start: from, origin: location.origin },
    events: {
      onReady: () => { const f = $('#stage iframe'); if (f) f.title = v.t; ticker = setInterval(() => keep(v), 5000); },
      onStateChange: e => { if (e.data === 2) keep(v); if (e.data === 0) { keep(v); panel('Finished. Ready for another?', v, '<button data-again>Watch again</button>'); } },
      onError: e => panel(e.data === 101 || e.data === 150 ? 'The publisher only allows this one on YouTube.' : 'This video is not available right now.', v, `<a class="btn" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">Open on YouTube</a>`)
    } });
}

let said; const say = t => { $('#say').textContent = t; clearTimeout(said); said = setTimeout(() => $('#say').textContent = '', 2200); };
function count() { const n = store.get('list', []).length; document.querySelectorAll('.count').forEach(e => { e.textContent = n; e.hidden = !n; }); }
// Remembers where you were on each page, so Back returns to the same spot.
const spots = {}; let here = null, fresh = false, moves = 0;
history.scrollRestoration = 'manual';
const ends = r => { const w = r.firstElementChild, [p, n] = r.querySelectorAll('.go'); p.hidden = w.scrollLeft < 8; n.hidden = w.scrollLeft + w.clientWidth > w.scrollWidth - 8; };
const rails = () => document.querySelectorAll('.rail').forEach(ends);
function route(first) {
  stop();
  if (first !== true && here !== null) { spots[here] = { y: scrollY, x: [...document.querySelectorAll('.row')].map(r => r.scrollLeft) }; moves++; }
  const [a = '', b = '', c = ''] = location.hash.replace(/^#\/?/, '').split('/').map(x => { try { return decodeURIComponent(x); } catch { return x; } });
  const isS = Object.hasOwn(SUBJECTS, a), v = a === 'watch' && find(b);
  $('#nav').innerHTML = `<a class="home" href="#/" ${a ? '' : 'aria-current="page"'}>Home</a>` + Object.entries(SUBJECTS).map(([s, x]) => `<a href="#/${s}" style="--c:var(--${s})" ${s === a || (a === 'topic' && s === b) || v?.s === s ? 'aria-current="page"' : ''}>${x.name}</a>`).join('');
  $('#q').value = a === 'search' ? b : '';
  main.innerHTML = isS ? subject(a) : a === 'topic' && Object.hasOwn(SUBJECTS, b) ? topic(b, c) : a === 'watch' ? watch(b) : a === 'search' ? (b ? search(b) : explore()) : a === 'mine' ? mine() : a === 'watched' ? past() : home();
  document.title = (v ? clean(v.t) + ' – ' : isS ? SUBJECTS[a].name + ' – ' : a === 'watched' ? 'Watched videos – ' : '') + 'Reel Curious';
  // YouTube answers with a tiny grey image when a large thumbnail does not exist.
  const h = $('.hero img'); if (h) { const swap = () => { if (h.src !== h.dataset.alt) h.src = h.dataset.alt; }; h.onerror = swap; h.onload = () => { if (h.naturalWidth < 200) swap(); }; }
  document.body.dataset.page = a || 'home';
  document.querySelectorAll('#tabs a').forEach(x => { if (x.dataset.tab === (a || 'home')) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
  if (a === 'watch') start(b);
  if (a === 'watch' || a === 'search') describe().then(added => {
    if (location.hash !== here) return;
    if (a === 'watch' && byId[b] && $('.about')) $('.about').innerHTML = about(byId[b]);
    if (a === 'search' && b && added) { const y = scrollY; route(true); scrollTo(0, y); }
  });
  if (first !== true) {
    const s = !fresh && spots[location.hash];
    if (s) document.querySelectorAll('.row').forEach((r, i) => { r.scrollLeft = s.x[i] || 0; });
    scrollTo(0, s ? s.y : 0); main.focus({ preventScroll: true });
  }
  here = location.hash; fresh = false; rails();
}

document.addEventListener('click', e => {
  const l = e.target.closest('a[href^="#"]');
  if (l) { if (l.hash === location.hash) scrollTo(0, 0); else fresh = true; }
  const t = e.target.closest('button'); if (!t) return;
  const d = t.dataset;
  if (d.save) {
    let l = store.get('list', []); const on = !l.some(x => x.id === d.save), v = find(d.save);
    l = on && v ? [brief(v), ...l] : l.filter(x => x.id !== d.save); store.set('list', l);
    document.querySelectorAll('[data-save]').forEach(b => { if (b.dataset.save !== d.save) return; b.setAttribute('aria-pressed', on); if ('text' in b.dataset) b.textContent = on ? 'Saved' : 'Save for later'; });
    count(); say(on ? 'Saved to your list' : 'Removed from your list');
  } else if (d.by) { const r = t.parentElement.firstElementChild; r.scrollBy({ left: d.by * r.clientWidth * .8, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
  else if (d.more) { const box = t.previousElementSibling, id = t.closest('section').id; more.add(d.more); route(true); document.querySelectorAll('#' + id + ' .card h3 a')[box.children.length]?.focus({ preventScroll: true }); }
  else if (d.jump) document.getElementById(d.jump)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  else if (d.drop) { progress = store.get('progress', progress); delete progress[d.drop]; store.set('progress', progress); route(true); main.focus({ preventScroll: true }); say('Removed from watched videos'); }
  else if ('clear' in d) {
    if (!('sure' in d)) { d.sure = ''; t.textContent = 'Tap again to clear'; setTimeout(() => { delete d.sure; t.textContent = 'Clear all'; }, 4000); return; }
    progress = {}; store.set('progress', progress); route(true); main.focus({ preventScroll: true }); say('Watched videos cleared');
  }
  else if ('back' in d) { if (moves) history.back(); else location.hash = '#/' + (byId[location.hash.split('/')[2]]?.s || ''); }
  else if ('share' in d) { if (navigator.share) navigator.share({ title: document.title, url: location.href }).catch(() => {}); else navigator.clipboard?.writeText(location.href).then(() => say('Link copied'), () => say('Copy the link from the address bar')); }
  else if ('only' in d) { only = d.only; route(true); }
  else if ('again' in d) { const id = location.hash.split('/')[2]; if (progress[id] && over(progress[id])) progress[id].t = 0; $('#stage').innerHTML = '<div id="yt"></div>'; start(id); }
  else if ('at' in d) { try { player.seekTo(+d.at, true); player.playVideo(); $('#stage').scrollIntoView({ block: 'nearest' }); } catch {} }
  else if ('del' in d) { const id = location.hash.split('/')[2], n = store.get('notes', {}); n[id].splice(+d.del, 1); if (!n[id].length) delete n[id]; store.set('notes', n); drawNotes(id); }
});
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'find') { const q = $('#q').value.trim(); only = ''; if (q) { fresh = true; $('#q').blur(); } if (q) location.hash = '#/search/' + encodeURIComponent(q); }
  if (e.target.id === 'note') { const x = $('#nt').value.trim(), id = location.hash.split('/')[2]; if (!x) return; const n = store.get('notes', {}); n[id] = [...(n[id] || []), { t: Math.floor(now()), x }].sort((a, b) => a.t - b.t); store.set('notes', n); $('#nt').value = ''; drawNotes(id); }
});
document.addEventListener('scroll', e => { const r = e.target.closest?.('.rail'); if (r) ends(r); }, true);
addEventListener('resize', rails);
$('.skip').addEventListener('click', e => { e.preventDefault(); main.focus(); });

// The library comes in two parts: a small file that draws every page, and the longer descriptions,
// fetched only when a video or a search needs them. If the small file is missing, the full one does both jobs.
const FULL = 'data/videos.json', box = () => caches.open('library');
let described = '';
function use(d) {
  if (lib && d.updated === lib.updated) return false;
  lib = d; for (const v of [...d.videos, ...d.picks]) byId[v.id] = { ...byId[v.id], ...v };
  $('#fresh').textContent = `Library updated ${new Date(d.updated).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}, from ${d.channels.length} channels.`;
  return true;
}
async function load(cache = 'default') {
  let r = await fetch('data/lite.json', { cache }); if (!r.ok) r = await fetch(FULL, { cache }); if (!r.ok) throw 0;
  const copy = r.clone(), isNew = use(await r.json());
  if (isNew) box().then(c => c.put('library', copy)).catch(() => {});
  return isNew;
}
// Resolves to true when it added descriptions that were not there before.
async function describe() {
  if (described === lib.updated) return false;
  const now = lib.updated;
  try {
    const r = await fetch(FULL); if (!r.ok) return false;
    const d = Object.fromEntries((await r.json()).videos.map(v => [v.id, v.d]));
    for (const v of lib.videos) { v.d ||= d[v.id]; byId[v.id].d ||= v.d; }
    described = now; return true;
  } catch { return false; }
}
(async () => {
  // On a return visit, draw at once from the saved copy and fetch the newest library behind it.
  try { const r = await (await box()).match('library'), d = r && await r.json(); if (d && Date.now() - Date.parse(d.updated) < 2 * DAY) use(d); } catch {}
  if (lib) load().catch(() => {});
  else for (;;) { try { await load(); break; } catch { main.innerHTML = '<p class="wait">Collecting documentaries from YouTube. The first time takes about a minute.</p>'; await new Promise(r => setTimeout(r, 4000)); } }
  count(); route(true); addEventListener('hashchange', route);
  // Pick up a background refresh without disturbing someone who is watching or reading.
  setInterval(async () => { try { if (await load('no-cache') && !location.hash.includes('/') && scrollY < 200) route(true); } catch {} }, 6e4);
})();
}
