(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- intro: spam windows pop up, close them or claim the candidate ---------- */
(function spam() {
  const box = $('#spam'); if (!box || location.hash) return;
  const wins = $$('.sp', box);
  box.hidden = false; document.documentElement.classList.add('spam-on');
  wins.forEach(w => { w.style.animationDelay = reduce ? '0s' : (+w.style.getPropertyValue('--d') * 0.22) + 's'; });
  const done = () => { box.classList.add('gone'); document.documentElement.classList.remove('spam-on'); setTimeout(() => { box.hidden = true; }, reduce ? 0 : 420); };
  const closeOne = w => {
    w.classList.add('shut');
    setTimeout(() => { w.remove(); if (!$('.sp', box)) done(); }, reduce ? 0 : 160);
  };
  const closeAll = () => $$('.sp', box).forEach((w, k) => setTimeout(() => closeOne(w), reduce ? 0 : k * 70));
  box.addEventListener('click', e => {
    if (e.target.closest('[data-sp-x]')) closeOne(e.target.closest('.sp'));
    else if (e.target.closest('[data-sp-claim], [data-sp-all]')) closeAll();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) closeAll(); });
  setTimeout(() => { const b = $('.sp-go', box); if (b) b.focus({ preventScroll: true }); }, reduce ? 0 : 1300);
})();

/* ---------- reveal on scroll ---------- */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('in');
  if (e.target.matches('[data-num]')) countUp(e.target);
  if (e.target.matches('[data-net], [data-board]')) drawLines(e.target);
  if (e.target.matches('[data-edge]')) edgeIn();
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
$$('.jack, .net, [data-board], [data-num], [data-type], [data-edge]').forEach(el => io.observe(el));

/* "creative" types itself, gets selected letter by letter like a mouse drag, then "ideas that sell" types below */
$$('[data-type]').forEach(h => {
  const final = h.textContent.trim(), first = h.dataset.first || '';
  h.innerHTML = `<span class="tw" aria-hidden="true"></span><span class="caret" aria-hidden="true"></span>`;
  const tw = $('.tw', h);
  // n = how many letters from the end of `a` are selected (true = the whole word, settled and blinking)
  const set = (a, b, n) => {
    const k = n === true ? a.length : (n || 0), cut = a.length - k;
    tw.innerHTML = esc(a.slice(0, cut)) + (k ? `<span class="sel${n === true ? ' sel-on' : ''}">${esc(a.slice(cut))}</span>` : '') + (b === undefined ? '' : '<br>' + esc(b));
  };
  if (reduce || !first) { set(first, final, true); return; }
  set('');
  h.typeIt = () => {
    if (h.started) return; h.started = true;
    const steps = [];
    [...first].forEach((c, k) => steps.push([90, () => set(first.slice(0, k + 1))]));
    [...first].forEach((c, k) => steps.push([k ? 45 : 600, () => set(first, undefined, k + 1)]));
    steps.push([250, () => set(first, undefined, true)], [900, () => set(first, '', true)]);
    [...final].forEach((c, k) => steps.push([k ? 75 : 200, () => set(first, final.slice(0, k + 1), true)]));
    let t = 0; steps.forEach(([d, f]) => { t += d; setTimeout(f, t); });
  };
  new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { h.typeIt(); o.disconnect(); } }), { rootMargin: '0px 0px -45% 0px', threshold: 1 }).observe(h);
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
const cc = $('.board .cc'), board = $('[data-board]');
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
    my: 'found the location and every prop for the set, then coordinated the shoot' },
  { id: 'FMY9kaE3d9s', t: 'Guess the Couple', ch: 'dilblin', v: '1.5M',
    my: 'found the players, prepared their release forms and coordinated the participants on set' },
  { id: 'XRpfHQ6bwJw', t: 'I Locked 17 People in a Supermarket', ch: 'Andrey Kokoshka', v: '2.24M',
    my: 'ran the set and the brand part: came up with the integration idea and found the blogger' },
  { id: '42JQUmfSBBw', t: 'Find the Father and His Son', ch: 'dilblin', v: '1.97M',
    my: 'worked with the people: picked the players and the jokes, then looked after everyone on set' },
  { id: 'ddCRVk3Pg_s', t: 'I Don’t Believe It', ch: 'Lyosha Koresh', v: '2.8M',
    my: 'came up with the creative ideas and several versions of every challenge' },
  { id: 'Ts750c0EmDs', t: '100 Very Weird Products', ch: 'Oleg Koffi', v: '215K',
    my: 'found the location and the products: every strange thing we tested' }
];
/* a pure pixel triangle, no square */
const PLAY = (() => {
  const tri = (n, ox, oy) => {
    const top = [], bot = [];
    for (let c = 0; c < n; c++) { top.push(`${c + ox},${c + oy}`, `${c + 1 + ox},${c + oy}`); bot.unshift(`${c + 1 + ox},${2 * n - 1 - c + oy}`, `${c + ox},${2 * n - 1 - c + oy}`); }
    return top.concat(bot).join(' ');
  };
  return `<svg class="play" viewBox="0 0 10 19" shape-rendering="crispEdges" aria-hidden="true"><polygon fill="#000" points="${tri(10, 0, 0)}"/><polygon fill="#fff" points="${tri(8, 1, 2)}"/></svg>`;
})();
$('#yt-row').innerHTML = SHOWS.map(s => `
  <article class="card">
    <a class="thumb" href="https://www.youtube.com/watch?v=${s.id}" target="_blank" rel="noopener" aria-label="watch ${esc(s.t)} on youtube">
      <img src="img2/yt_${s.id}.webp" width="960" height="540" alt="" draggable="false">
      ${PLAY}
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

/* the same click-click hand on youtube covers and brand cards */
function hoverHand(scope, hand, items, anchor, idleK) {
  if (!scope || !hand) return;
  const host = hand.parentElement;
  const place = el => {
    const a = (anchor ? anchor(el) : el).getBoundingClientRect(), b = host.getBoundingClientRect();
    hand.style.left = (a.right - b.left - 30 + host.scrollLeft) + 'px';
    hand.style.top = (a.bottom - b.top - 30) + 'px';
  };
  let cur = null;
  const idle = () => { const list = items(); cur = list[Math.min(idleK, list.length - 1)]; if (cur) { place(cur); hand.classList.add('on'); } };
  scope.addEventListener('mouseover', e => { const el = items().find(x => x.contains(e.target)); if (el && el !== cur) { cur = el; place(el); } });
  scope.addEventListener('mouseleave', idle);
  addEventListener('resize', () => cur && place(cur));
  addEventListener('load', idle); idle();
  hand.relayout = () => { cur = null; idle(); };
}
hoverHand($('[data-yt]'), $('.cc-yt'), () => $$('.card', $('#yt-row')), el => $('.thumb', el), 1);

/* ---------- creative cases ---------- */
const CASES = [
  { f: 'city activation', b: 'citydrive', i: 'mini-carsharing for children’s day: kids rode toy electric cars for free in vorontsovsky park', r: '39.6K views',
    img: 'img2/case_minisharing.webp', title: 'citydrive: mini-carsharing',
    text: 'for children’s day citydrive opened a mini-carsharing in vorontsovsky park. on may 31 kids aged 1 to 6 rode toy electric cars for free: a parent only had to show their citydrive account to the promoter.',
    stats: ['39.6K views on citydrive’s telegram post'], link: 'https://t.me/citydriveru/1370', linkText: 'open the post' },
  { f: 'online video ad', b: 't-bank', i: 'what kind of shopper are you? an online video ad where the viewer picks what the hero buys', r: '12.1M views',
    img: 'img2/case_quiz.webp', title: 't-bank: what kind of shopper are you?',
    text: 'an online video ad for t-bank where the viewer picks what the hero buys. i came up with the idea, wrote the script and the characters and the production brief, then supervised the shoot and analysed the results.',
    stats: ['12.1M views'], link: 'https://vk.com/video-20225241_456248506', linkText: 'watch the video' },
  { f: 'special project', b: 't-bank', i: 'pushkin 225: merch, card designs and a city quest for the poet’s birthday', r: '300K+ players',
    img: 'img2/yt_5cT6B9nGjTA.webp', title: 't-bank: pushkin 225',
    text: ['for pushkin’s 225th birthday i pitched ideas for merch, mechanics and card designs, wrote the video script and the production brief and supervised the shoot.', 'after the launch i wrote the report.'],
    stats: ['300K+ players in the city quest'], link: 'https://pushkin.tbank.ru', linkText: 'open the project' },
  { f: 'rebrand', b: 't-bank', i: 'special projects for the day tinkoff became t-bank', r: '45M+ clients',
    img: 'img2/case_tbank.webp', title: 'tinkoff becomes t-bank',
    text: 'as a creative copywriter at t-bank i came up with ideas and wrote copy for the special projects around the rebrand, when tinkoff became t-bank.',
    stats: [], link: 'https://www.tbank.ru/finance/blog/goes-tbank/', linkText: 'read about the rebrand' },
  { f: 'brand on a map', b: 'aviasales × blink', i: 'a singing aviasales plane hidden on blink’s 3d map: tap it and it plays a catchy jingle', r: '1.5B views',
    img: 'img2/pr_plane.webp', title: 'blink × aviasales: the singing plane',
    text: 'an aviasales plane on bird legs, hidden over antarctica on blink’s 3d map. tap it and it sings a jingle. the video of it went viral on its own.',
    stats: ['1.5B organic views', '6M+ taps on the plane'], link: 'https://www.sostav.ru/publication/kejs-blink-i-aviasejls-kak-prevratit-reklamu-na-3d-karte-v-virusnyj-trend-86553.html', linkText: 'read the case' },
  { f: 'award & festival', b: 'rassvet.award', i: 'a pr award where people win, not companies, plus spektrum, a one-day festival of talks', r: '300+ guests',
    img: 'img2/case_award.webp', title: 'rassvet.award & spektrum',
    text: 'rassvet.award is a pr award that honours the people behind campaigns, not the companies. in september 2026 it ran together with spektrum, a one-day festival in moscow: talks in the day, the ceremony in the evening. i managed the production.',
    stats: ['34 speakers', '33 judges', '300+ guests'], link: 'https://award.rassvet.digital/', linkText: 'open the award' },
  { f: 'city activation', b: 'tochka bank', i: 'a branded water truck “took all the water out” of a conference, and wet-floor signs stood in the city', r: '1.2M+ offline reach',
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
  body.innerHTML = `${c.img ? `<img src="${c.img}" alt="">` : ''}
    <div><h3>${esc(c.title)}</h3>${[].concat(c.text).map(t => `<p>${esc(t)}</p>`).join('')}${c.stats.map(s => `<p class="c-stat">${esc(s)}</p>`).join('')}</div>
    <div class="win-actions">${c.link ? `<a class="w-btn" href="${c.link}" target="_blank" rel="noopener">${c.linkText}</a>` : ''}<button class="w-btn" type="button" data-close>close</button></div>`;
  nbspify(body);
  caseDlg.showModal();
});

/* ---------- dialogs ---------- */
$$('dialog').forEach(d => {
  d.addEventListener('click', e => { if (e.target.closest('[data-close]') || e.target === d) d.close(); });
});
$$('[data-open-cv]').forEach(b => b.addEventListener('click', () => $('#cv-dlg').showModal()));
const mailDlg = $('#mail-dlg');
$$('[data-open-mail]').forEach(a => a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); mailDlg.showModal(); }));
$('[data-copy-mail]').addEventListener('click', async e => {
  const b = e.currentTarget, addr = $('#mail-addr').textContent;
  try { await navigator.clipboard.writeText(addr); }
  catch (_) { const r = document.createRange(); r.selectNodeContents($('#mail-addr')); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); document.execCommand('copy'); }
  b.textContent = 'copied!'; setTimeout(() => { b.textContent = 'copy the address'; }, 1600);
});
if (location.hash === '#cv') $('#cv-dlg').showModal();

/* ---------- brand production deck ---------- */
const DECK = [
  { file: 'freelance_start.exe', t: 'freelance start', meta: 'skillbox × avito services, 2025', img: 'img2/bp_skillbox.webp', res: '8 webinars, 3,000+ sign-ups', link: 'https://events.skillbox.ru/freelance_start',
    part: 'proofread the scripts, looked after the shoot, then managed post-production and the release' },
  { file: 'beauty_course.exe', t: 'a course for beauty pros', meta: 'avito beauty × authentica × dikidi, 2025', img: 'img2/bp_beauty.webp', res: '700+ applications, relaunched in 2026', link: 'https://snob.ru/news/avito-zapustit-kurs-po-upravleniiu-biznesom-v-sfere-krasoty/',
    part: 'built the concept, made the decks and guides, briefed the designers' },
  { file: 'webinars.exe', t: 'webinars & streams', meta: 'avito services, 2025', img: 'img2/bp_webinars.webp', res: '30+ videos, streams and podcasts', link: 'https://rutube.ru/plst/624876/',
    part: 'edited the scripts, briefed the creative teams, ran the shoots, managed post-production and the motion graphics' },
  { file: 'pushkin_225.exe', t: 'pushkin 225', meta: 't-bank, 2024', img: 'img2/yt_5cT6B9nGjTA.webp', res: '300K+ players in the city quest', link: 'https://pushkin.tbank.ru',
    part: 'pitched merch, mechanics and card designs for the poet’s birthday, wrote the video script and the brief, supervised the shoot' }
];
const deck = $('#deck');
deck.innerHTML = DECK.map((d, k) => `
  <div class="win dcard" data-k="${k}">
    <div class="win-bar"><span>${d.file}</span><button class="win-x" type="button" aria-label="send to back" data-deck-next>×</button></div>
    <div class="win-body">
      <a class="shot" href="${d.link}" target="_blank" rel="noopener" aria-label="watch ${esc(d.t)}"><img src="${d.img}" alt="">${PLAY}</a>
      <div class="dc-txt"><h3>${esc(d.t)}</h3><p class="meta">${esc(d.meta)}</p><p class="part"><b>what i did</b>${esc(d.part)}</p><p class="res">${esc(d.res)}</p><a class="w-btn" href="${d.link}" target="_blank" rel="noopener">open the project</a></div>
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
  const h = $('.cc-deck'); if (h && h.relayout) setTimeout(h.relayout, 520);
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
hoverHand($('[data-deck]'), $('.cc-deck'), () => [$('.dcard.front .shot', deck)], null, 0);

/* ---------- press clippings: straight, dashed, forbes first ---------- */
const CLIPS = [
  { s: 'forbes young', img: 'pr_forbes', h: 'Gen Z blame social media, chronic fatigue and lack of sleep for their focus problems', u: 'https://www.forbes.ru/young/563945-v-problemah-s-koncentraciej-zumery-vinat-socseti-hroniceskuu-ustalost-i-nedosyp', big: true },
  { s: 'sostav', img: 'pr_plane', h: 'Blink × Aviasales: how an ad on a 3D map became a viral trend', u: 'https://www.sostav.ru/publication/kejs-blink-i-aviasejls-kak-prevratit-reklamu-na-3d-karte-v-virusnyj-trend-86553.html' },
  { s: 'adindex', img: 'pr_adindex', h: 'Brands battle for a free spot on Blink’s interactive map', u: 'https://adindex.ru/news/digital/2026/08/3/347703.phtml' },
  { s: 'snob', img: 'pr_rituals', h: 'A coin under the heel and a word from AI: the most popular exam superstitions', u: 'https://snob.ru/news/issledovanie-59-zumerov-polzuiutsia-primetami-pered-ekzamenami/' }
];
$('#clips').innerHTML = CLIPS.map(c => `
  <a class="clip${c.big ? ' clip-big' : ''}" href="${c.u}" target="_blank" rel="noopener">
    <img src="img2/${c.img}.webp" width="960" height="540" alt="" loading="lazy">
    ${c.big ? '<span class="clip-stamp" aria-hidden="true">featured in <b>Forbes</b></span>' : ''}
    <span class="clip-src">${esc(c.s)}</span>
    <span class="clip-h">${esc(c.h)}</span>
  </a>`).join('');

/* ---------- footer edge: the black appears one pixel at a time ---------- */
const edge = $('.edge-wk'), ecv = $('.edge-cv'), esq = $('.edge-sq');
let edgeDone = false, edgeRun = false, ecell = 24, ecols = 60, erows = 10;
const SQ = [[4,-1,'#3BE33B'],[11,-2,'#FFE81A'],[17,-1,'#FF3EC8'],[23,-3,'#00E5FF'],[29,-1,'#2433FF'],[34,-2,'#FFE81A'],[41,-1,'#FF3EC8'],[47,-3,'#3BE33B'],[52,-2,'#00E5FF'],[57,-1,'#FFE81A']];
esq.innerHTML = SQ.map(([c, r, col]) => `<i style="left:calc(${c} * var(--cell));top:calc(${r} * var(--cell));background:${col}"></i>`).join('');
function edgeSetup() {
  const w = edge.clientWidth, h = edge.clientHeight;
  ecell = w / ecols; erows = Math.ceil(h / ecell);
  edge.style.setProperty('--cell', ecell + 'px');
  if (edgeDone || edgeRun) return;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  ecv.width = Math.round(w * dpr); ecv.height = Math.round(h * dpr);
  const x = ecv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
  x.fillStyle = getComputedStyle(document.body).backgroundColor || '#fff';
  x.fillRect(0, 0, w, h);
}
function edgeIn() {
  if (edgeDone || edgeRun) return;
  const sq = $$('i', esq);
  if (reduce) { ecv.style.display = 'none'; sq.forEach(i => i.classList.add('on')); edgeDone = true; return; }
  edgeRun = true;
  const x = ecv.getContext('2d'), cells = [];
  for (let r = 0; r < erows; r++) for (let c = 0; c < ecols; c++) cells.push([c, r, Math.random() + (1 - r / erows) * .7]);
  cells.sort((a, b) => a[2] - b[2]);
  const per = Math.ceil(cells.length / 70); let k = 0, f = 0;
  (function step() {
    for (let n = 0; n < per && k < cells.length; n++, k++) {
      const [c, r] = cells[k]; x.clearRect(c * ecell - .5, r * ecell - .5, ecell + 1, ecell + 1);
    }
    if (++f % 7 === 0) { const off = sq.filter(i => !i.classList.contains('on')); if (off.length) off[Math.floor(Math.random() * off.length)].classList.add('on'); }
    if (k < cells.length) requestAnimationFrame(step);
    else { ecv.style.display = 'none'; sq.forEach(i => i.classList.add('on')); edgeRun = false; edgeDone = true; }
  })();
}
if (edge) { edgeSetup(); addEventListener('resize', edgeSetup); $('img', edge).addEventListener('load', edgeSetup); }

/* ---------- footer confetti: every square on its own, never in pairs ---------- */
const conf = $('.confetti');
if (conf) {
  const cols = ['#FFE81A', '#FF3EC8', '#00E5FF', '#2433FF', '#fff', '#3BE33B'];
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const C = 14, Rw = 4; let h = '';
  for (let r = 0; r < Rw; r++) for (let c = 0; c < C; c++) {
    if ((r + c) % 2) continue;
    const sz = [16, 16, 24, 32][Math.floor(rnd() * 4)];
    const x = (c + .2 + rnd() * .5) / C * 100, y = (r + .15 + rnd() * .5) / Rw * 100;
    h += `<i style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;width:${sz}px;height:${sz}px;background:${cols[Math.floor(rnd() * cols.length)]};animation-duration:${(1.8 + rnd() * 2.2).toFixed(2)}s;animation-delay:${(rnd() * 3).toFixed(2)}s"></i>`;
  }
  conf.innerHTML = h;
}
/* ---------- pixel edges never stop moving ---------- */
const ACC = ['#FF3EC8', '#00E5FF', '#2433FF', '#FFE81A', '#3BE33B'];
function shimmer(host, img, cell) {
  if (reduce) return;
  const cv = document.createElement('canvas'); cv.className = 'shim-cv'; cv.setAttribute('aria-hidden', 'true'); host.appendChild(cv);
  let grid = null, cols = 0, rows = 0, edges = [], live = new Map(), on = false, last = 0;
  const bg = getComputedStyle(document.body).backgroundColor || '#fff';
  function read() {
    const W = img.naturalWidth, H = img.naturalHeight; if (!W) return;
    const o = document.createElement('canvas'); o.width = W; o.height = H;
    const ox = o.getContext('2d'); ox.drawImage(img, 0, 0);
    let d; try { d = ox.getImageData(0, 0, W, H).data; } catch (e) { return; }
    cols = Math.round(W / cell); rows = Math.ceil(H / cell); grid = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const votes = {};
      for (const fx of [.25, .75]) for (const fy of [.25, .75]) {
        const x = Math.min(W - 1, Math.floor((c + fx) * cell)), y = Math.min(H - 1, Math.floor((r + fy) * cell)), i = (y * W + x) * 4;
        const k = d[i + 3] < 128 ? '' : `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`; votes[k] = (votes[k] || 0) + 1;
      }
      const best = Object.entries(votes).sort((a, b) => b[1] - a[1])[0][0];
      grid.push(best || null);
    }
    edges = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const me = grid[r * cols + c], nb = [];
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dc, dr]) => { const cc = c + dc, rr = r + dr; if (cc < 0 || rr < 0 || cc >= cols || rr >= rows) return; const v = grid[rr * cols + cc]; if (v !== me) nb.push(v); });
      if (nb.length) edges.push([c, r, nb]);
    }
    size();
  }
  function size() {
    const w = host.clientWidth, h = img.clientHeight || host.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.height = h + 'px';
    const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); live.clear();
  }
  function tick(t) {
    if (!on) return; requestAnimationFrame(tick);
    if (!grid || t - last < 90) return; last = t;
    const x = cv.getContext('2d'), cw = host.clientWidth / cols;
    for (const [k, v] of live) if (t > v) { const c = k % cols, r = (k / cols) | 0; x.clearRect(c * cw - .5, r * cw - .5, cw + 1, cw + 1); live.delete(k); }
    const n = Math.max(2, Math.round(edges.length * .06));
    for (let i = 0; i < n; i++) {
      const [c, r, nb] = edges[(Math.random() * edges.length) | 0], k = r * cols + c; if (live.has(k)) continue;
      const col = Math.random() < .07 ? ACC[(Math.random() * ACC.length) | 0] : (nb[(Math.random() * nb.length) | 0] || bg);
      x.clearRect(c * cw - .5, r * cw - .5, cw + 1, cw + 1); x.fillStyle = col; x.fillRect(Math.floor(c * cw), Math.floor(r * cw), Math.ceil(cw), Math.ceil(cw));
      live.set(k, t + 200 + Math.random() * 700);
    }
  }
  new IntersectionObserver(es => es.forEach(e => { const was = on; on = e.isIntersecting; if (on && !was) requestAnimationFrame(tick); }), { rootMargin: '100px' }).observe(host);
  if (img.complete && img.naturalWidth) read(); else img.addEventListener('load', read);
  addEventListener('resize', size);
}
$$('img.band-edge, img.px-corner').forEach(img => {
  const w = document.createElement('span'); w.className = img.className + ' shim'; w.setAttribute('aria-hidden', 'true');
  img.parentNode.insertBefore(w, img); w.appendChild(img); img.className = 'pixel';
  shimmer(w, img, img.classList.contains('px-corner') ? 64 : 48);
});
if (edge) { const wi = $('img', edge); const go = () => edgeDone ? shimmer(edge, wi, 48) : setTimeout(go, 300); go(); }

/* ---------- typography: no hanging short words ---------- */
/* youtube: cards stretch to fill the window exactly, so the gaps to both braces match */
(() => {
  const yt = $('.yt'), row = $('.yt-row'); if (!yt || !row) return;
  const fit = () => {
    row.style.removeProperty('--cw');
    if (innerWidth <= 820) return;
    const gap = parseFloat(getComputedStyle(row).columnGap) || 48;
    const braces = $$('.brace', yt).reduce((a, b) => a + b.offsetWidth, 0) + 2 * (parseFloat(getComputedStyle(yt).columnGap) || 16);
    const avail = yt.clientWidth - braces;
    const n = Math.max(1, Math.round((avail + gap) / (304 + gap)));
    row.style.setProperty('--cw', Math.floor((avail - (n - 1) * gap) / n) + 'px');
  };
  addEventListener('resize', fit); addEventListener('load', fit); fit();
})();

nbspify(document.body);
relayout();
})();
