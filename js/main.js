(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- reveal on scroll ---------- */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('in');
  if (e.target.matches('[data-num]')) countUp(e.target);
  if (e.target.matches('[data-net], [data-board]')) drawLines(e.target);
  io.unobserve(e.target);
}), { threshold: .35 });

/* numbers count up from zero */
const fmt = (n, el) => Math.round(n).toLocaleString('en-US') + (el.dataset.suffix || '');
$$('[data-num]').forEach(el => {
  el.setAttribute('aria-label', fmt(+el.dataset.num, el));
  el.textContent = reduce ? fmt(+el.dataset.num, el) : fmt(0, el);
});
function countUp(el) {
  const to = +el.dataset.num, t0 = performance.now(), dur = 1600;
  if (reduce) { el.textContent = fmt(to, el); return; }
  const step = now => {
    const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    el.textContent = fmt(to * e, el);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* connector lines that stop short of the boxes, like bzik's graph */
function rectIn(el, box) {
  const r = el.getBoundingClientRect();
  return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2, hw: r.width / 2, hh: r.height / 2 };
}
function seg(a, b, gap) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const t = (r) => Math.min((r.hw + gap) / Math.abs(dx || 1e-6), (r.hh + gap) / Math.abs(dy || 1e-6));
  const ta = t(a), tb = t(b);
  return [a.x + dx * ta, a.y + dy * ta, b.x - dx * tb, b.y - dy * tb];
}
function layoutLines(wrap) {
  const svg = $('svg', wrap); if (!svg || getComputedStyle(svg).display === 'none') return;
  const box = wrap.getBoundingClientRect();
  const hub = $(wrap.matches('[data-net]') ? '.node-root' : '.clapper img', wrap);
  const ends = $$(wrap.matches('[data-net]') ? '.node:not(.node-root)' : '.tag', wrap);
  const A = rectIn(hub, box);
  svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
  svg.innerHTML = ends.map(el => {
    const [x1, y1, x2, y2] = seg(A, rectIn(el, box), 14);
    return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}"/>`;
  }).join('');
  $$('path', svg).forEach(p => {
    const L = p.getTotalLength();
    p.style.strokeDasharray = L;
    p.style.strokeDashoffset = wrap.classList.contains('drawn') || reduce ? 0 : L;
  });
}
function drawLines(wrap) {
  wrap.classList.add('drawn');
  requestAnimationFrame(() => $$('svg path', wrap).forEach(p => { p.style.strokeDashoffset = 0; }));
}
const lineWraps = $$('[data-net], [data-board]');
const relayout = () => lineWraps.forEach(layoutLines);
addEventListener('load', relayout);
addEventListener('resize', relayout);
if (document.fonts) document.fonts.ready.then(relayout);
relayout();
$$('.jack, .net, [data-board], [data-num], [data-type]').forEach(el => io.observe(el));

/* "ideas that sell" types itself */
$$('[data-type]').forEach(h => {
  const txt = h.textContent.trim();
  const ch = (c, k) => c === ' ' ? ' ' : `<span class="ch" aria-hidden="true" style="--k:${k}">${esc(c)}</span>`;
  const cut = txt.lastIndexOf(' ') + 1;
  h.innerHTML = [...txt.slice(0, cut)].map((c, k) => ch(c, k)).join('') +
    `<span style="white-space:nowrap">${[...txt.slice(cut)].map((c, k) => ch(c, k + cut)).join('')}<span class="caret" aria-hidden="true"></span></span>`;
});

/* ---------- clapperboard snaps when it scrolls in, and on click ---------- */
const clap = $('.clapper');
if (clap) {
  clap.addEventListener('click', () => { clap.classList.remove('snap'); void clap.offsetWidth; clap.classList.add('snap'); });
}

/* ---------- skill tags open a window ---------- */
const sw = $('#skill-win');
let openTag = null;
function closeSkill() {
  if (!openTag) return;
  openTag.setAttribute('aria-expanded', 'false');
  sw.hidden = true; openTag.focus({ preventScroll: true }); openTag = null;
  if (cc) { cc.classList.add('on'); placeHand(ccTarget); }
}
$$('.tag').forEach(t => t.addEventListener('click', e => {
  e.stopPropagation();
  if (openTag === t) { closeSkill(); return; }
  if (openTag) openTag.setAttribute('aria-expanded', 'false');
  const s = SKILLS[t.dataset.skill];
  $('#skill-win-title').textContent = s.title.replace(/ & /g, '_').replace(/ /g, '_') + '.exe';
  $('.skill-short', sw).textContent = s.short;
  $('.skill-where', sw).innerHTML = s.where.map(w => `<li>${esc(w)}</li>`).join('');
  nbspify(sw);
  $('.skill-more', sw).href = 'skill.html?s=' + t.dataset.skill;
  const board = $('[data-board]');
  board.appendChild(sw);
  sw.hidden = false;
  if (innerWidth > 820) {
    const bw = board.clientWidth, wrap = t.parentElement;
    let x = wrap.offsetLeft, y = wrap.offsetTop + wrap.offsetHeight + 12;
    x = Math.max(0, Math.min(x, bw - sw.offsetWidth));
    if (y + sw.offsetHeight > board.clientHeight + 160) y = wrap.offsetTop - sw.offsetHeight - 12;
    sw.style.left = x + 'px'; sw.style.top = y + 'px';
  }
  t.setAttribute('aria-expanded', 'true'); openTag = t;
  sw.style.animation = 'none'; void sw.offsetWidth; sw.style.animation = '';
  $('.skill-more', sw).focus({ preventScroll: true });
}));
$$('[data-close-skill]').forEach(b => b.addEventListener('click', closeSkill));

/* bzik-style click-click: the hand sits on a tag and presses it; it follows your hover */
const cc = $('.cc'), board = $('[data-board]');
let ccTarget = $('.tag[data-skill="casting"]');
function placeHand(t) {
  if (!cc || !t) return;
  const b = board.getBoundingClientRect(), r = t.getBoundingClientRect();
  cc.style.left = (r.right - b.left - 22) + 'px';
  cc.style.top = (r.bottom - b.top - 14) + 'px';
}
if (cc) {
  const idle = () => { $$('.tag').forEach(x => x.classList.remove('pulse')); if (!reduce && !openTag) ccTarget.classList.add('pulse'); placeHand(ccTarget); };
  $$('.tag').forEach(t => {
    t.addEventListener('mouseenter', () => { $$('.tag').forEach(x => x.classList.remove('pulse')); placeHand(t); });
    t.addEventListener('click', () => { ccTarget = t; cc.classList.remove('on'); $$('.tag').forEach(x => x.classList.remove('pulse')); });
  });
  board.addEventListener('mouseleave', () => { if (!openTag) { cc.classList.add('on'); idle(); } });
  addEventListener('resize', () => placeHand(ccTarget));
  addEventListener('load', idle);
  idle(); cc.classList.add('on');
}
document.addEventListener('click', e => { if (openTag && !sw.contains(e.target)) closeSkill(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSkill(); });

/* ---------- page transition: colour wave, then go ---------- */
const wave = $('.wave-tr');
document.addEventListener('click', e => {
  const a = e.target.closest('a.skill-more');
  if (!a || reduce || e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  wave.classList.add('go');
  setTimeout(() => { location.href = a.href; }, 560);
});
addEventListener('pageshow', () => wave.classList.remove('go'));

/* ---------- youtube ---------- */
const SHOWS = [
  { id: 'IfekmgcSF0w', t: 'Liar’s Bar in Real Life', ch: 'Oleg Koffi', v: '970K',
    my: 'scouted the location, found every prop for the set and coordinated the shoot from start to wrap' },
  { id: 'FMY9kaE3d9s', t: 'Guess the Couple', ch: 'dilblin', v: '1.5M',
    my: 'wrote the character profiles, prepared the release forms for the participants and coordinated the set' },
  { id: 'XRpfHQ6bwJw', t: 'I Locked 17 People in a Supermarket', ch: 'Andrey Kokoshka', v: '2.24M',
    my: 'character profiles, release forms and the set, plus the brand part: the integration idea and the blogger' },
  { id: '42JQUmfSBBw', t: 'Find the Father and His Son', ch: 'dilblin', v: '1.97M',
    my: 'wrote the character profiles, prepared the release forms for the participants and coordinated the set' },
  { id: 'ddCRVk3Pg_s', t: 'I Don’t Believe It', ch: 'Lyosha Koresh', v: '2.8M',
    my: 'came up with the creative ideas for the episode and wrote several versions of every challenge' },
  { id: 'Ts750c0EmDs', t: '100 Very Weird Products', ch: 'Oleg Koffi', v: '215K',
    my: 'found the location and the products themselves, all the strange things we tested on camera' }
];
$('#yt-row').innerHTML = SHOWS.map(s => `
  <article class="card">
    <a class="thumb" href="https://www.youtube.com/watch?v=${s.id}" target="_blank" rel="noopener" aria-label="watch ${esc(s.t)} on youtube">
      <img src="img2/yt_${s.id}.webp" width="960" height="540" alt="" draggable="false">
      <img class="play pixel" src="img2/play.png" alt="" draggable="false">
      <span class="role"><b>my part</b>${esc(s.my)}</span>
    </a>
    <h3>${esc(s.t)}</h3>
    <p>${esc(s.ch)} | ${s.v} views</p>
    <p class="role-m">${esc(s.my)}</p>
  </article>`).join('');

function hSlider(scroller, slider) {
  const knob = $('.slider-knob', slider);
  const max = () => Math.max(1, scroller.scrollWidth - scroller.clientWidth);
  const span = () => slider.clientWidth - knob.offsetWidth;
  const sync = () => {
    const f = scroller.scrollLeft / max();
    knob.style.transform = `translateX(${f * span()}px)`;
    knob.setAttribute('aria-valuenow', Math.round(f * 100));
  };
  scroller.addEventListener('scroll', sync, { passive: true });
  addEventListener('resize', sync);
  let d = null;
  knob.addEventListener('pointerdown', e => { d = { x: e.clientX, s: scroller.scrollLeft }; knob.setPointerCapture(e.pointerId); scroller.classList.add('drag'); });
  knob.addEventListener('pointermove', e => { if (d) scroller.scrollLeft = d.s + (e.clientX - d.x) * max() / span(); });
  const up = () => { d = null; scroller.classList.remove('drag'); };
  knob.addEventListener('pointerup', up); knob.addEventListener('pointercancel', up);
  knob.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') scroller.scrollBy({ left: 352, behavior: 'smooth' });
    if (e.key === 'ArrowLeft') scroller.scrollBy({ left: -352, behavior: 'smooth' });
  });
  $('.slider-track', slider).addEventListener('click', e => {
    const r = slider.getBoundingClientRect();
    scroller.scrollTo({ left: ((e.clientX - r.left - knob.offsetWidth / 2) / span()) * max(), behavior: 'smooth' });
  });
  // drag the row itself with a mouse
  let g = null, moved = 0;
  scroller.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; g = { x: e.clientX, s: scroller.scrollLeft }; moved = 0; });
  addEventListener('pointermove', e => { if (!g) return; const dx = e.clientX - g.x; moved = Math.max(moved, Math.abs(dx)); if (moved > 4) scroller.classList.add('drag'); scroller.scrollLeft = g.s - dx; });
  addEventListener('pointerup', () => { if (g) { g = null; scroller.classList.remove('drag'); } });
  scroller.addEventListener('click', e => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } moved = 0; }, true);
  sync();
}
hSlider($('[data-yt]'), $('[data-slider-for="yt"]'));

/* ---------- creative cases ---------- */
const CASES = [
  { f: 'special project', b: 'citydrive', i: 'kids’ carsharing: a special city activation where we gave kids rides in vorontsovsky park', r: 'vorontsovsky park',
    img: 'img2/case_citydrive.png', px: true, title: 'citydrive: kids’ carsharing',
    text: 'a special city activation for citydrive, made in the rassvet.digital creative department: a kids’ carsharing in vorontsovsky park, where we gave children rides.',
    stats: [] },
  { f: 'quiz video', b: 't-bank', i: 'what kind of shopper are you? an interactive story where the viewer picks what the hero buys', r: '12.1M views',
    img: 'img2/case_quiz.webp', title: 't-bank: what kind of shopper are you?',
    text: 'an interactive quiz story for t-bank. i came up with the idea, wrote the quiz script and the characters, the olv script and the production brief, then supervised the shoot and analysed the results.',
    stats: ['12.1M views'], link: 'https://vk.com/video-20225241_456248506', linkText: 'watch the video' },
  { f: 'city quest', b: 't-bank', i: 'pushkin 225: merch, card designs and a quest through the city for the poet’s birthday', r: '300K+ players',
    img: 'img2/yt_5cT6B9nGjTA.webp', title: 't-bank: pushkin 225',
    text: 'for pushkin’s 225th birthday i pitched ideas for merch, mechanics and card designs, wrote the video script and the production brief, supervised the shoot and wrote the report.',
    stats: ['300K+ players'], link: 'https://pushkin.tbank.ru', linkText: 'open the project' },
  { f: 'award & festival', b: 'rassvet.award', i: 'a pr award where people win, not companies, plus spektrum, a one-day festival of talks', r: '500+ guests',
    img: 'img2/case_award.webp', title: 'rassvet.award & spektrum',
    text: 'rassvet.award is a pr award for the digital and it market that honours the people behind campaigns, not the companies. in 2026 it ran together with spektrum, a one-day festival in moscow: talks in the day, the ceremony in the evening. i helped organise it.',
    stats: ['500+ guests', '13 projects awarded', 'a 300,000 rub grand prix'], link: 'https://award.rassvet.digital/', linkText: 'open the award' },
  { f: 'city activation', b: 'tochka bank', i: 'a branded water truck “took all the water out” of a conference, and a 3-metre wet-floor sign stood in the city', r: '1.2M+ offline reach',
    img: 'img2/case_tochka.webp', title: 'tochka bank × tok conference',
    text: 'a city activation by the rassvet.digital creative department: a branded water truck drove around moscow, and 3-metre “caution: wet floor” signs stood in the city.',
    stats: ['~800K offline reach for the truck', '410K for the signs', '450K+ reach in seeding'], link: 'https://rassvet.digital/projects/tochkabank', linkText: 'read the case' }
];
$('#cases').innerHTML = CASES.map((c, k) => `
  <button class="case-row" type="button" data-case="${k}">
    <span class="c-f">${esc(c.f)}</span><span class="c-brand">${esc(c.b)}</span><span class="c-idea">${esc(c.i)}</span><span class="c-res">${esc(c.r)}</span>
  </button>`).join('');
/* win98 scrollbar for the cases window */
(function vbar() {
  const sc = $('#cases'), bar = $('.vbar'); if (!bar) return;
  const track = $('.vb-track', bar), thumb = $('.vb-thumb', bar);
  const sync = () => {
    const vis = sc.clientHeight / sc.scrollHeight;
    bar.style.visibility = vis >= 1 ? 'hidden' : '';
    const th = Math.max(32, track.clientHeight * vis);
    thumb.style.height = th + 'px';
    const f = sc.scrollTop / Math.max(1, sc.scrollHeight - sc.clientHeight);
    thumb.style.transform = `translateY(${f * (track.clientHeight - th)}px)`;
  };
  sc.addEventListener('scroll', sync, { passive: true }); addEventListener('resize', sync); addEventListener('load', sync);
  $('.vb-up', bar).addEventListener('click', () => sc.scrollBy({ top: -80, behavior: 'smooth' }));
  $('.vb-down', bar).addEventListener('click', () => sc.scrollBy({ top: 80, behavior: 'smooth' }));
  track.addEventListener('pointerdown', e => {
    if (e.target === thumb) return;
    const r = thumb.getBoundingClientRect();
    sc.scrollBy({ top: (e.clientY < r.top ? -1 : 1) * sc.clientHeight * .8, behavior: 'smooth' });
  });
  let d = null;
  thumb.addEventListener('pointerdown', e => { d = { y: e.clientY, s: sc.scrollTop }; thumb.setPointerCapture(e.pointerId); });
  thumb.addEventListener('pointermove', e => {
    if (!d) return;
    const k = (sc.scrollHeight - sc.clientHeight) / Math.max(1, track.clientHeight - thumb.offsetHeight);
    sc.scrollTop = d.s + (e.clientY - d.y) * k;
  });
  const up = () => { d = null; };
  thumb.addEventListener('pointerup', up); thumb.addEventListener('pointercancel', up);
  sync();
})();
const caseDlg = $('#case-dlg');
$('#cases').addEventListener('click', e => {
  const row = e.target.closest('[data-case]'); if (!row) return;
  const c = CASES[row.dataset.case];
  $('#case-title').textContent = c.title;
  const body = $('.case-body', caseDlg);
  body.classList.toggle('no-img', !c.img);
  body.innerHTML = `${c.img ? `<img${c.px ? ' class="px"' : ''} src="${c.img}" alt="">` : ''}
    <div><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p>${c.stats.map(s => `<p class="c-stat">${esc(s)}</p>`).join('')}</div>
    <div class="win-actions">${c.link ? `<a class="w-btn" href="${c.link}" target="_blank" rel="noopener">${c.linkText}</a>` : ''}<button class="w-btn" type="button" data-close>close</button></div>`;
  nbspify(body);
  caseDlg.showModal();
});

/* ---------- dialogs ---------- */
$$('dialog').forEach(d => {
  d.addEventListener('click', e => { if (e.target.closest('[data-close]') || e.target === d) d.close(); });
});
$$('[data-open-cv]').forEach(b => b.addEventListener('click', () => $('#cv-dlg').showModal()));
if (location.hash === '#cv') $('#cv-dlg').showModal();

/* ---------- brand production deck ---------- */
const DECK = [
  { file: 'freelance_start.exe', t: 'freelance start', label: 'skillbox × avito services, 2025', img: 'img2/bp_skillbox.webp', res: '8 webinars, 3,000+ sign-ups', link: 'https://events.skillbox.ru/freelance_start',
    part: 'project manager. i proofread the scripts, looked after the shoot on set, then coordinated the edit and the release.' },
  { file: 'beauty_course.exe', t: 'course for beauty pros', label: 'avito services, 2025', img: 'img2/bp_avito.webp', res: '4 live sessions, 700+ applications', link: 'https://www.avito.ru/services/beauty-help/',
    part: 'i built the concept with the team, made the decks and guides, briefed the designers and filled the programme. in 2026 avito turned it into an online intensive.' },
  { file: 'pushkin_for_everyone.exe', t: 'pushkin for everyone', label: 't-bank ad, 2024', img: 'img2/yt_5cT6B9nGjTA.webp', res: 'a brand ad for pushkin’s 225th', link: 'https://www.youtube.com/watch?v=5cT6B9nGjTA',
    part: 'i wrote the video script and the production brief, then supervised the shoot.' }
];
const deck = $('#deck');
deck.innerHTML = DECK.map((d, k) => `
  <div class="win dcard" data-k="${k}">
    <div class="win-bar"><span>${d.file}</span><button class="win-x" type="button" aria-label="send to back" data-deck-next>×</button></div>
    <div class="win-body">
      <a class="shot" href="${d.link}" target="_blank" rel="noopener" aria-label="watch ${esc(d.t)}"><img src="${d.img}" alt=""><img class="play pixel" src="img2/play.png" alt=""></a>
      <div><h3>${esc(d.t)}</h3><span class="label">${esc(d.label)}</span><p class="res">${esc(d.res)}</p><p class="part"><b>what i did</b>${esc(d.part)}</p></div>
    </div>
  </div>`).join('');
let order = DECK.map((_, k) => k);
function layDeck() {
  order.forEach((k, i) => {
    const c = $(`.dcard[data-k="${k}"]`, deck);
    c.style.setProperty('--i', i);
    c.classList.toggle('front', i === 0);
    c.setAttribute('aria-hidden', i === 0 ? 'false' : 'true');
    $$('a,button', c).forEach(el => el.tabIndex = i === 0 ? 0 : -1);
  });
  $('.deck-count').textContent = `${order[0] + 1} / ${order.length}`;
}
function deckNext() {
  const front = $(`.dcard[data-k="${order[0]}"]`, deck);
  if (reduce) { order.push(order.shift()); layDeck(); return; }
  front.classList.add('fly');
  setTimeout(() => { order.push(order.shift()); layDeck(); front.classList.remove('fly'); }, 280);
}
function deckPrev() { order.unshift(order.pop()); layDeck(); }
$('[data-deck]').addEventListener('click', e => {
  if (e.target.closest('[data-deck-next]')) return deckNext();
  if (e.target.closest('[data-deck-prev]')) return deckPrev();
  const c = e.target.closest('.dcard:not(.front)');
  if (c) { const k = +c.dataset.k; while (order[0] !== k) order.push(order.shift()); layDeck(); }
});
layDeck();

/* ---------- press desk: scattered windows you can drag ---------- */
const PRESS = [
  { s: 'sostav.ru', img: 'press_sostav', u: 'https://www.sostav.ru/publication/kejs-blink-i-aviasejls-kak-prevratit-reklamu-na-3d-karte-v-virusnyj-trend-86553.html', x: '0%', y: '0px', r: -3 },
  { s: 'spark.ru', img: 'press_spark', u: 'https://spark.ru/user/179532/blog/351233/1-5-mlrd-prosmotrov-kak-poyuschij-samolyotik-aviasejls-na-karte-v-prilozhenii-blink-zavirusilsya-v-sotssetyah', x: '35%', y: '24px', r: 2 },
  { s: 'snob.ru', img: 'press_snob', u: 'https://snob.ru/news/issledovanie-59-zumerov-polzuiutsia-primetami-pered-ekzamenami/', x: '68%', y: '0px', r: 4 },
  { s: 'skillbox media', img: 'press_skillbox', u: 'https://skillbox.ru/media/education/pyatak-pod-pyatkoy-memy-i-ii-kak-zumery-nastraivayutsya-na-udachu-pered-ekzamenami/', x: '3%', y: '290px', r: 3 },
  { s: 'peterburg2.ru', img: 'press_p2', u: 'https://peterburg2.ru/news/bolshinstvo-molodyh-rossiyan-polagayutsya-na-ritualy-pered-ekzamenami-243447.html', x: '68%', y: '284px', r: -4 },
  { s: 'sostav.ru', img: 'press_sostav_cd', u: 'https://www.sostav.ru/publication/tarif-trojka-na-maslenitsu-ot-sitidrajva-i-rassvet-digital-82825.html', x: '36%', y: '310px', r: -1.5 },
  { s: 'rambler', img: 'press_rambler', u: 'https://weekend.rambler.ru/read/56714128-molodye-rossiyane-prodolzhayut-verit-v-ekzamenatsionnye-primety/', x: '16%', y: '540px', r: 2.5 }
];
const desk = $('#desk');
desk.innerHTML = PRESS.map((p, k) => `
  <div class="win pwin" style="--x:${p.x};--y:${p.y};--r:${p.r}deg;z-index:${k + 1}">
    <div class="win-bar"><span>${esc(p.s)}</span><span aria-hidden="true">▢</span></div>
    <a href="${p.u}" target="_blank" rel="noopener" draggable="false"><img src="img2/${p.img}.webp" width="960" height="570" alt="article on ${esc(p.s)}" draggable="false"></a>
  </div>`).join('') + `
  <div class="win pwin pwin-txt" style="--x:56%;--y:580px;--r:-2deg;z-index:20">
    <div class="win-bar"><span>numbers.txt</span><span aria-hidden="true">▢</span></div>
    <dl><dt>reach</dt><dd>1.5B views for the singing plane, 3.26M for scarlet sails on the blink map</dd>
    <dt>media list</dt><dd>200+ journalists</dd><dt>forbes</dt><dd>3 exclusives</dd></dl>
  </div>`;
let zTop = 30;
$$('.pwin', desk).forEach(w => {
  let d = null, moved = 0;
  w.addEventListener('pointerdown', e => {
    if (innerWidth <= 820) return;
    d = { x: e.clientX, y: e.clientY, l: w.offsetLeft, t: w.offsetTop }; moved = 0;
    w.style.zIndex = ++zTop; w.setPointerCapture(e.pointerId);
  });
  w.addEventListener('pointermove', e => {
    if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    moved = Math.max(moved, Math.abs(dx) + Math.abs(dy));
    if (moved < 5) return;
    w.classList.add('drag');
    w.style.left = (d.l + dx) + 'px'; w.style.top = (d.t + dy) + 'px';
  });
  const up = () => { d = null; w.classList.remove('drag'); };
  w.addEventListener('pointerup', up); w.addEventListener('pointercancel', up);
  w.addEventListener('click', e => { if (moved > 5) { e.preventDefault(); moved = 0; } }, true);
});

/* ---------- footer confetti ---------- */
const conf = $('.confetti');
if (conf) {
  const cols = ['#FFE81A', '#FF3EC8', '#00E5FF', '#2433FF', '#fff', '#3BE33B'];
  let h = '';
  for (let k = 0; k < 46; k++) {
    const s = [16, 16, 24, 32][k % 4];
    h += `<i style="left:${(k * 37 % 97)}%;top:${(k * 53 % 80)}%;width:${s}px;height:${s}px;background:${cols[k % cols.length]};animation-delay:${(k % 7) * .35}s"></i>`;
  }
  conf.innerHTML = h;
}
/* ---------- typography: no hanging short words ---------- */
nbspify(document.body);
relayout();
})();
