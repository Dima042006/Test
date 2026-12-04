/* LIFEAID™ — Concept 3 page interactions (no dependencies). 3D lives in jars.min.js */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp01 = (v) => Math.min(Math.max(v, 0), 1);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const euro = (n) => '€' + n.toFixed(2).replace('.', ',');

  const PRODUCTS = [
    { id: 'tmq-caps', name: 'TMQ caps', sub: 'Met Triphala en Thymoquinone', foot: 'Inhoud: 90 capsules', price: 65.00, ih: '80%' },
    { id: 'tmq-serum', name: 'TMQ serum', sub: 'Ultrasound sonificatie serum bij puistjes en onzuiverheden', foot: 'Serum in druppelflesje', price: 49.95, ih: '58%' },
    { id: 'triphala', name: 'Triphala', sub: 'Verrijkt met Amla, Beheda en Harada', foot: 'Inhoud: 90 capsules · Aanbieding', price: 33.50, ih: '80%' },
    { id: 'immutines', name: 'Immutines', sub: 'Zeewaterconcentraat uit Beringzee bij Alaska', foot: 'Meerdere varianten, vanaf', price: 19.95, ih: '84%' },
    { id: 'silicium', name: 'Silicium', sub: 'Goed voor bindweefsel in de huid en de aanmaak van kraakbeen', foot: 'Inhoud: 250 ml · 83 dagen', price: 52.50, ih: '78%' },
    { id: 'ecs-balance', name: 'ECS balance', sub: 'Op basis van kruidnagel met onder andere caryofylleen en hennepzaadolie', foot: 'Inhoud: 90 capsules', price: 54.50, ih: '80%' },
  ];
  const byId = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));

  /* Cart counter (demo) */
  let cart = 0;
  const addToCart = (k = 1) => { cart += k; swapText(document.querySelector('[data-cart]'), String(cart)); };

  /* Scroll loop */
  const fns = [];
  let ticking = false;
  const tick = () => { if (ticking) return; ticking = true; requestAnimationFrame(() => { fns.forEach((f) => f()); ticking = false; }); };
  addEventListener('scroll', tick, { passive: true });
  addEventListener('resize', tick);

  /* ---------- Roll-swap text (OTTO style) ---------- */
  function swapText(el, text) {
    if (!el || el.textContent === text) return;
    if (reduce) { el.textContent = text; return; }
    el.style.transition = 'transform .35s cubic-bezier(.7,0,.2,1)';
    el.style.transform = 'translateY(-110%)';
    setTimeout(() => {
      el.style.transition = 'none';
      el.textContent = text;
      el.style.transform = 'translateY(110%)';
      void el.offsetWidth;
      el.style.transition = 'transform .6s cubic-bezier(.2,.8,.2,1)';
      el.style.transform = '';
    }, 340);
  }

  /* ---------- Preloader ---------- */
  function preloader() {
    document.body.classList.add('is-loading');
    const n = $('[data-count]');
    const done = () => { document.body.classList.remove('is-loading'); document.body.classList.add('is-loaded'); };
    if (reduce) { done(); return; }
    const t0 = performance.now(); const dur = 1500;
    const step = (now) => {
      const t = clamp01((now - t0) / dur);
      n.textContent = Math.round((1 - Math.pow(1 - t, 3)) * 100);
      if (t < 1) requestAnimationFrame(step); else setTimeout(done, 200);
    };
    requestAnimationFrame(step);
  }

  /* ---------- Reveal ---------- */
  function reveal() {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }), { threshold: 0.2 });
    $$('[data-reveal]').forEach((el) => io.observe(el));
  }

  /* ---------- Header title follows the section ---------- */
  function headerTitle() {
    const el = $('[data-title]');
    const sections = $$('[data-title-name]');
    fns.push(() => {
      let name = 'LifeAid™';
      sections.forEach((s) => { if (s.getBoundingClientRect().top < innerHeight * 0.45) name = s.dataset.titleName; });
      swapText(el, name);
    });
  }


  /* ---------- Hero product switcher (3D jar swaps in jars.min.js) ---------- */
  let heroId = 'tmq-caps';
  function hero() {
    const list = $('.hero__list'); if (!list) return;
    list.innerHTML = PRODUCTS.map((p, i) => `<li><button class="hero__opt" type="button" role="radio" aria-checked="${i === 0}" data-id="${p.id}">0${i + 1} ${p.name}</button></li>`).join('');
    const set = (id) => {
      if (id === heroId) return;
      heroId = id; const p = byId[id]; const i = PRODUCTS.indexOf(p);
      $$('.hero__opt', list).forEach((b) => b.setAttribute('aria-checked', String(b.dataset.id === id)));
      swapText($('[data-hero-n]'), `(0${i + 1} / 06)`);
      swapText($('[data-hero-name]'), p.name);
      swapText($('[data-hero-sub]'), p.sub);
      swapText($('[data-hero-price]'), (id === 'immutines' ? 'vanaf ' : '') + euro(p.price));
      const img = $('[data-mini-img]');
      if (img) { img.style.opacity = '0'; setTimeout(() => { img.src = `assets/img/${id}.png`; img.style.opacity = '1'; }, 300); }
      if (scrollY < innerHeight * 0.45) swapText($('[data-title]'), p.name);
      window.LifeAidHero && window.LifeAidHero.show(id);
      restart();
    };
    list.addEventListener('click', (e) => { const b = e.target.closest('.hero__opt'); if (b) set(b.dataset.id); });
    // auto-advance every 7 s until the visitor picks one
    let timer, touched = false;
    const restart = () => { clearInterval(timer); if (reduce || touched) return; timer = setInterval(() => {
      if (scrollY > innerHeight) return;
      const i = PRODUCTS.findIndex((p) => p.id === heroId); set(PRODUCTS[(i + 1) % PRODUCTS.length].id);
    }, 7000); };
    list.addEventListener('click', () => { touched = true; clearInterval(timer); });
    $('.hero__gl').addEventListener('pointerdown', () => { touched = true; clearInterval(timer); });
    $('[data-hero-buy]').addEventListener('click', () => window.__pickCard && window.__pickCard(heroId));
    const step = (d) => { touched = true; clearInterval(timer); const i = PRODUCTS.findIndex((p) => p.id === heroId); set(PRODUCTS[(i + d + PRODUCTS.length) % PRODUCTS.length].id); };
    $('[data-mini-prev]').addEventListener('click', () => step(-1));
    $('[data-mini-next]').addEventListener('click', () => step(1));
    $('[data-mini-add]').addEventListener('click', () => {
      addToCart(); const lab = $('[data-mini-add-label]');
      swapText(lab, 'Toegevoegd ✓'); setTimeout(() => swapText(lab, 'In winkelmand +'), 1500);
    });
    setTimeout(restart, 2500);
  }


  /* ---------- Hero: big H1 shrinks into the header, stage parallax ---------- */
  function heroScroll() {
    const h1 = $('[data-hero-h1]'), hero = $('.hero'), stage = $('.hero__stage'), shade = $('.hero__shade');
    if (!h1) return;
    const s = innerWidth / 1440;
    fns.push(() => {
      const vh = hero.offsetHeight;
      const p = clamp01(scrollY / (vh * 0.85));
      const e = p * p * (3 - 2 * p);
      // scale from full size to header size (~0.24) and slide up to the header row
      const sc = 1 - e * 0.53;
      h1.style.transform = `scale(${sc.toFixed(4)}) translateY(${(-e * 66 * (innerWidth / 1440) / sc).toFixed(2)}px)`;
      h1.style.opacity = String(1 - clamp01((p - 0.82) / 0.18));
      h1.classList.toggle('is-gone', p >= 1);
      document.body.classList.toggle('h1-on', p < 1);
      if (!reduce) stage.style.translate = `0 ${(clamp01(scrollY / vh) * 32).toFixed(2)}%`;
      shade.style.opacity = String(clamp01(scrollY / vh) * 0.55);
    });
  }

  /* ---------- Story: picture column drifts ---------- */
  function storyParallax() {
    if (reduce) return;
    const pics = $$('.story__picture');
    fns.push(() => {
      pics.forEach((p) => {
        const r = p.getBoundingClientRect();
        if (r.bottom < -200 || r.top > innerHeight + 200) return;
        const sp = parseFloat(p.dataset.speed);
        p.style.transform = `translateY(${((r.top - innerHeight / 2) * sp).toFixed(1)}px)`;
      });
    });
  }

  /* ---------- Steps (text + nav; 3D reads the same scroll) ---------- */
  function steps() {
    const sec = $('[data-steps]'); if (!sec) return;
    const items = $$('.steps__item', sec), titles = $$('.steps__title .line', sec), caps = $$('.steps__caption span', sec);
    const n = $('[data-step-n]', sec), bar = $('[data-steps-bar]', sec);
    let cur = -1;
    fns.push(() => {
      const r = sec.getBoundingClientRect();
      const p = clamp01(-r.top / (sec.offsetHeight - innerHeight));
      bar.style.transform = `scaleX(${p})`;
      const idx = p < 0.3 ? 0 : p < 0.7 ? 1 : 2;
      if (idx === cur) return;
      cur = idx;
      items.forEach((it, i) => it.classList.toggle('is-active', i === idx));
      titles.forEach((t, i) => { t.classList.toggle('is-active', i === idx); t.classList.toggle('is-past', i < idx); });
      caps.forEach((c, i) => c.classList.toggle('is-active', i === idx));
      swapText(n, '0' + (idx + 1));
    });
  }

  /* ---------- Gallery: horizontal while scrolling ---------- */
  function gallery() {
    const sec = $('[data-gallery]'); if (!sec) return;
    const track = $('[data-gallery-track]', sec);
    const items = $$('.gallery__item', track);
    const num = $('[data-gallery-n]', sec), cap = $('[data-gallery-cap]', sec), thumb = $('[data-gallery-thumb]', sec);
    let cur = -1;
    fns.push(() => {
      const r = sec.getBoundingClientRect();
      const p = clamp01(-r.top / (sec.offsetHeight - innerHeight));
      const last = items[items.length - 1];
      // end with the card centred in the viewport
      const max = last.offsetLeft + last.offsetWidth / 2 - innerWidth / 2;
      track.style.transform = `translate3d(${(-p * max).toFixed(1)}px, -50%, 0)`;
      thumb.style.transform = `translateX(${p * 300}%)`;
      items.forEach((it) => {
        const img = it.querySelector('img'); if (!img || it.classList.contains('gallery__item--card')) return;
        const ir = it.getBoundingClientRect();
        const k = clamp01(1 - Math.abs(ir.left + ir.width / 2 - innerWidth / 2) / innerWidth);
        if (!it.matches(':hover')) img.style.transform = `scale(${(1.14 - k * 0.12).toFixed(3)})`;
      });
      let idx = 0;
      items.forEach((it, i) => { const ir = it.getBoundingClientRect(); if (ir.left < innerWidth * 0.55) idx = i; });
      if (idx !== cur) { cur = idx; swapText(num, '0' + (idx + 1)); swapText(cap, items[idx].dataset.caption); }
    });
  }

  /* ---------- Product picker card ---------- */

  function card() {
    const wrap = $('.card__sizes'); if (!wrap) return;
    let selected = 'tmq-caps';
    wrap.innerHTML = PRODUCTS.map((p, i) => `
      <button class="card__size" type="button" role="radio" aria-checked="${i === 0}" aria-label="${p.name}" data-id="${p.id}">
        <small>(0${i + 1})</small><span><img src="assets/img/${p.id}.png" alt="" style="--ih:${p.ih}"></span>
      </button>`).join('');
    const set = (id) => {
      selected = id; const p = byId[id];
      $$('.card__size', wrap).forEach((b) => b.setAttribute('aria-checked', String(b.dataset.id === id)));
      swapText($('[data-card-name]'), p.name);
      swapText($('[data-card-sub]'), p.sub);
      swapText($('[data-card-foot]'), p.foot);
      swapText($('[data-card-price]'), (id === 'immutines' ? 'Koop vanaf ' : 'Koop voor ') + euro(p.price));
    };
    wrap.addEventListener('click', (e) => { const b = e.target.closest('.card__size'); if (b) set(b.dataset.id); });
    wrap.addEventListener('keydown', (e) => {
      if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
      const ids = PRODUCTS.map((p) => p.id); let i = ids.indexOf(selected);
      i = (i + (e.key === 'ArrowRight' ? 1 : -1) + ids.length) % ids.length; set(ids[i]); $$('.card__size', wrap)[i].focus();
    });
    const buy = $('[data-card-buy]');
    buy.addEventListener('click', () => { addToCart(); swapText($('[data-card-price]'), 'Toegevoegd'); setTimeout(() => set(selected), 1400); });
    window.__pickCard = set;
    // collection cards pick a product in the card
    $$('[data-pick]').forEach((a) => a.addEventListener('click', () => set(a.dataset.pick)));
  }

  /* ---------- Cursor label (collection) ---------- */
  function cursorLabel() {
    if (!matchMedia('(hover: hover)').matches) return;
    const lab = document.createElement('span'); lab.className = 'cursor-label t12'; document.body.appendChild(lab);
    let x = 0, y = 0, cx = 0, cy = 0;
    addEventListener('mousemove', (e) => { x = e.clientX; y = e.clientY; });
    $$('[data-label]').forEach((el) => {
      el.addEventListener('mouseenter', () => { lab.textContent = el.dataset.label; lab.classList.add('is-on'); });
      el.addEventListener('mouseleave', () => lab.classList.remove('is-on'));
    });
    const loop = () => { cx += (x - cx) * 0.22; cy += (y - cy) * 0.22; lab.style.left = cx + 'px'; lab.style.top = cy + 'px'; requestAnimationFrame(loop); };
    loop();
  }

  /* ---------- Reviews ---------- */
  function reviews() {
    const data = [
      ['Na half jaar gebruik merk je duidelijk aan mijn huid en haar. Ik kan niet meer zonder.', 'Xiaodan, Coevorden'],
      ['Ik gebruik nu 7 maanden verschillende supplementen van Life aid waaronder silicium, Fulvinezuur en B1. Mijn overall well-being is enorm vooruitgegaan.', 'Jasmijn, Amsterdam'],
      ['Ik heb net mijn 3de bestelling achter de rug en heb heel veel kleine nieuwe babyhaartjes.', 'Hilde, Heist'],
      ['Na jaren brokkelende nagels bij alles wat ik deed, heb ik sterke, gezonde, sneller groeiende nagels. Wat een opluchting.', 'Cecilia, Arnhem'],
      ['Ik ben de silicium gaan proberen, en na een aantal maanden werd mijn haar voller. De kapper gaf het ook aan.', 'C, Groningen'],
      ['Als ex kapster weet je dat je haar gevoed wordt van binnenuit. Ik ben 61, maar daar wil ik me nog niet bij neerleggen.', 'Jolanda, Capelle ad IJssel'],
    ];
    const q = $('[data-rev-quote]'), nm = $('[data-rev-name]'), n = $('[data-rev-n]');
    let i = 0, timer;
    const show = (k) => {
      i = (k + data.length) % data.length;
      q.classList.add('is-out');
      setTimeout(() => { q.textContent = data[i][0]; nm.textContent = data[i][1]; q.classList.remove('is-out'); }, 380);
      swapText(n, '0' + (i + 1));
    };
    const auto = () => { clearInterval(timer); if (!reduce) timer = setInterval(() => show(i + 1), 6500); };
    $('[data-rev-next]').addEventListener('click', () => { show(i + 1); auto(); });
    $('[data-rev-prev]').addEventListener('click', () => { show(i - 1); auto(); });
    auto();
  }

  /* ---------- Composer UI (3D in jars.min.js) ---------- */
  function composer() {
    const picks = $('.composer__picks'); if (!picks) return;
    picks.innerHTML = PRODUCTS.map((p) => `<button class="pick" type="button" data-id="${p.id}" data-name="${p.name}" aria-label="Voeg ${p.name} toe"><img src="assets/img/${p.id}.png" alt="" style="--ih:${p.ih}"></button>`).join('');
    const total = $('[data-comp-total]');
    let list = [];
    picks.addEventListener('click', (e) => {
      const b = e.target.closest('.pick'); if (!b || !window.LifeAidComposer) return;
      window.LifeAidComposer.add(b.dataset.id);
    });
    $('[data-comp-clear]').addEventListener('click', () => window.LifeAidComposer && window.LifeAidComposer.clear());
    $('[data-comp-buy]').addEventListener('click', () => {
      if (!list.length) return;
      addToCart(list.length); swapText(total, 'Toegevoegd');
      setTimeout(() => swapText(total, 'Bestel voor ' + euro(list.reduce((a, p) => a + p.price, 0))), 1400);
    });
    addEventListener('composer:change', (e) => {
      list = e.detail;
      swapText(total, 'Bestel voor ' + euro(list.reduce((a, p) => a + p.price, 0)));
      $('.composer').classList.remove('is-full');
    });
    addEventListener('composer:full', () => { $('.composer').classList.add('is-full'); swapText($('.composer__hint'), 'Je set is vol, klik op een fles om te verwijderen'); });
  }

  /* ---------- Newsletter ---------- */
  function news() {
    const f = $('[data-news]'); if (!f) return;
    f.addEventListener('submit', (e) => { e.preventDefault(); $('[data-news-msg]').textContent = 'Bedankt! Je kortingscode is onderweg.'; f.reset(); });
  }

  document.addEventListener('DOMContentLoaded', () => {
    preloader(); reveal(); hero(); heroScroll(); headerTitle(); storyParallax(); steps(); gallery(); card(); cursorLabel(); reviews(); composer(); news();
    tick();
  });
})();
