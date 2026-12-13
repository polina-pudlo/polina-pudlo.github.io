(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- pixel art from rows ---------- */
function pixelSVG(rows, pal) {
  const h = rows.length, w = rows[0].length;
  let r = '';
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (pal[ch]) r += `<rect x="${x}" y="${y}" width="1" height="1" fill="${pal[ch]}"/>`; }));
  return `<svg viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" width="100%" height="100%" aria-hidden="true">${r}</svg>`;
}
const BOLT = [
  '.....kkkkkk',
  '....kyyyyyk',
  '....kyyyyk.',
  '...kyyyyk..',
  '...kyyyk...',
  '..kyyyyk...',
  '..kyyyykkkk',
  '.kyyyyyyyyk',
  '.kkkkkyyyk.',
  '.....kyyk..',
  '....kyyk...',
  '....kyk....',
  '...kyk.....',
  '...kk......'
];
$$('.bolt').forEach(b => { b.style.background = 'none'; b.innerHTML = pixelSVG(BOLT, { k: '#000', y: '#FFE81A' }); });

/* ---------- reveal on scroll ---------- */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('in');
  if (e.target.matches('[data-num]')) rollNumber(e.target);
  io.unobserve(e.target);
}), { threshold: .35 });
$$('.jack, .net, [data-num]').forEach(el => io.observe(el));

/* rolling counter: every digit is a little wheel */
$$('[data-num]').forEach(el => {
  const txt = Number(el.dataset.num).toLocaleString('en-US') + (el.dataset.suffix || '');
  el.setAttribute('aria-label', txt);
  el.innerHTML = [...txt].map(ch => /\d/.test(ch)
    ? `<span class="wheel" aria-hidden="true"><i data-d="${ch}">${'0123456789'.split('').map(d => `<b>${d}</b>`).join('')}</i></span>`
    : `<span aria-hidden="true">${ch}</span>`).join('');
  if (reduce) rollNumber(el);
});
function rollNumber(el) {
  $$('.wheel > i', el).forEach((w, k) => {
    w.style.transitionDelay = (k * 90) + 'ms';
    w.style.transform = `translateY(-${w.dataset.d}em)`;
  });
}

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
}
$$('.tag').forEach(t => t.addEventListener('click', e => {
  e.stopPropagation();
  if (openTag === t) { closeSkill(); return; }
  if (openTag) openTag.setAttribute('aria-expanded', 'false');
  const s = SKILLS[t.dataset.skill];
  $('#skill-win-title').textContent = s.title.replace(/ & /g, '_').replace(/ /g, '_') + '.exe';
  $('.skill-short', sw).textContent = s.short;
  $('.skill-where', sw).innerHTML = s.where.map(w => `<li>${esc(w)}</li>`).join('');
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
  { id: 'IfekmgcSF0w', t: 'Liar’s Bar in Real Life', ch: 'Oleg Koffi', v: '970K', what: 'we turned a bluffing video game into a live show: players bluff their way through a card game.' },
  { id: 'FMY9kaE3d9s', t: 'Guess the Couple', ch: 'dilblin', v: '1.5M', what: 'players try to work out which strangers are actually dating.' },
  { id: '42JQUmfSBBw', t: 'Find the Father and His Son', ch: 'dilblin', v: '1.97M', what: 'a guessing game: who is the boy’s real dad?' },
  { id: 'XRpfHQ6bwJw', t: 'I Locked 17 People in a Supermarket', ch: 'Andrey Kokoshka', v: '2.24M', what: '17 people locked inside a supermarket. episode one of a series.' },
  { id: 'ddCRVk3Pg_s', t: 'I Don’t Believe It', ch: 'Lyosha Koresh', v: '2.8M', what: '' },
  { id: 'Ts750c0EmDs', t: '100 Very Weird Products', ch: 'Oleg Koffi', v: '215K', what: 'a hundred of the strangest products, tested on camera.' }
];
const MY_PART = 'cast the people, ran the extras on set (up to 50 a day) and found the locations.';
$('#yt-row').innerHTML = SHOWS.map(s => `
  <article class="card">
    <a class="thumb" href="https://www.youtube.com/watch?v=${s.id}" target="_blank" rel="noopener" aria-label="watch ${esc(s.t)} on youtube">
      <img src="img2/yt_${s.id}.webp" width="960" height="540" alt="" draggable="false">
      <img class="play pixel" src="img2/play.png" alt="" draggable="false">
      <span class="role">${s.what ? `<b>the show</b>${esc(s.what)}<br><br>` : ''}<b>what i did</b>${MY_PART}</span>
    </a>
    <h3>${esc(s.t)}</h3>
    <p>${esc(s.ch)} | ${s.v} views</p>
    <p class="role-m">${MY_PART}</p>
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
  { f: 'special project', b: 'citydrive', i: '«horse-sharing»: a real troika wrapped like a carsharing car, free rides at a maslenitsa fair for anyone who showed the app', r: '2.7M reach',
    img: 'img2/cd_photo.webp', title: 'citydrive: «horse-sharing»',
    text: 'citydrive wanted to be part of maslenitsa. we put a brand zone into vorontsovsky park, where the fair already drew a crowd: a real troika in horse blankets designed like the stickers on citydrive cars, free rides for anyone who showed the app, and a samovar while people waited in line.',
    stats: ['2.7M reach in media and social', '500+ guests in three hours', '170+ app downloads by qr', '27 publications, 21 of them free'], link: 'https://rassvet.digital/projects/citydrive', linkText: 'read the case' },
  { f: 'quiz video', b: 't-bank', i: 'what kind of shopper are you? an interactive story where the viewer picks what the hero buys', r: '12.1M views',
    title: 't-bank: what kind of shopper are you?',
    text: 'an interactive quiz story for t-bank. i came up with the idea, wrote the quiz script and the characters, the olv script and the production brief, then supervised the shoot and analysed the results.',
    stats: ['12,159,418 views'], link: 'https://vk.com/video-20225241_456248506', linkText: 'watch the video' },
  { f: 'city quest', b: 't-bank', i: 'pushkin 225: merch, card designs and a quest through the city for the poet’s birthday', r: '300K+ players',
    img: 'img2/yt_5cT6B9nGjTA.webp', title: 't-bank: pushkin 225',
    text: 'for pushkin’s 225th birthday i pitched ideas for merch, mechanics and card designs, wrote the video script and the production brief, supervised the shoot and wrote the report.',
    stats: ['300K+ players'], link: 'https://pushkin.tbank.ru', linkText: 'open the project' },
  { f: 'city activation', b: 'tochka bank', i: 'a branded water truck “took all the water out” of a conference, and a 3-metre wet-floor sign stood in gorky park', r: '1.2M+ offline reach',
    title: 'tochka bank × tok conference',
    text: 'a city activation by the rassvet.digital creative department: a branded water truck drove around moscow, and a 3-metre “caution: wet floor” sign stood in gorky park.',
    stats: ['~800K offline reach for the truck', '410K for the signs', '450K+ reach in seeding'] },
  { f: 'campaign concept', b: 'krosha kartoshka', i: 'an asmr series, a «kartofan» pomodoro timer and scratch-and-sniff cards that smell of baked potato', r: 'concept',
    title: 'krosha kartoshka: concepts',
    text: 'campaign ideas for a fast-food brand, each built as insight → idea → mechanic: an asmr short-form series, a «kartofan» pomodoro timer (25/5), scratch-and-sniff cards with the smell of baked potato, collectible keychains and hot-potato hand warmers. ai visuals for every idea.',
    stats: ['5 ideas, from insight to mechanic'] },
  { f: 'activation concept', b: 'alfa-bank × avito', i: 'a gamified brand activation for two brands at once', r: 'concept',
    title: 'alfa-bank × avito', text: 'a concept for a gamified activation, made in the rassvet.digital creative department.', stats: ['pitch'] },
  { f: 'brand activation', b: 'yandex 360', i: 'a brand activation for the spektrum conference', r: 'concept',
    title: 'yandex 360 × spektrum', text: 'a concept for a brand activation at the spektrum conference, made in the rassvet.digital creative department.', stats: ['pitch'] },
  { f: 'ai content', b: 'choux, sour patch', i: 'ai visuals for an instagram post and an ai video', r: 'content',
    title: 'ai content', text: 'ai visuals for choux’s instagram and an ai video for sour patch with art&fact.', stats: ['ai visuals and video'] }
];
$('#cases').innerHTML = CASES.map((c, k) => `
  <button class="case-row" type="button" data-case="${k}">
    <span class="c-f">${esc(c.f)}</span><span class="c-brand">${esc(c.b)}</span><span class="c-idea">${esc(c.i)}</span><span class="c-res">${esc(c.r)}</span>
  </button>`).join('');
const caseDlg = $('#case-dlg');
$('#cases').addEventListener('click', e => {
  const row = e.target.closest('[data-case]'); if (!row) return;
  const c = CASES[row.dataset.case];
  $('#case-title').textContent = c.title;
  const body = $('.case-body', caseDlg);
  body.classList.toggle('no-img', !c.img);
  body.innerHTML = `${c.img ? `<img src="${c.img}" alt="">` : ''}
    <div><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p>${c.stats.map(s => `<p class="c-stat">${esc(s)}</p>`).join('')}</div>
    <div class="win-actions">${c.link ? `<a class="w-btn" href="${c.link}" target="_blank" rel="noopener">${c.linkText}</a>` : ''}<button class="w-btn" type="button" data-close>close</button></div>`;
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
})();
