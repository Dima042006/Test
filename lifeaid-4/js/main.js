/* LifeAid™ — Concept 4 interactions (vanilla JS) */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const euro = (n) => '€' + (Number.isInteger(n) ? n : n.toFixed(2).replace('.', ','));

  const PRODUCTS = {
    'tmq-caps': { name: 'TMQ caps', price: 65, size: '90 capsules' },
    'triphala': { name: 'Triphala', price: 33.5, size: '90 capsules' },
    'ecs-balance': { name: 'ECS balance', price: 54.5, size: '90 capsules' },
    'tmq-serum': { name: 'TMQ serum', price: 49.95, size: 'druppelflesje' },
    'silicium': { name: 'Silicium', price: 52.5, size: '250 ml' },
  };

  /* ---------- Announcement rotator ---------- */
  function announce() {
    const msgs = ['Vrijblijvend advies op maat', 'Alleen verkrijgbaar via ons en therapeuten', 'Kiyoh 9,6 — meer dan 95% beveelt ons aan', 'Schrijf je in voor de nieuwsbrief & ontvang 10% korting'];
    const el = $('[data-ann-msg]'); let i = 0, timer;
    const show = (k) => {
      i = (k + msgs.length) % msgs.length; el.classList.add('is-out');
      setTimeout(() => { el.textContent = msgs[i]; el.classList.remove('is-out'); }, 280);
    };
    const auto = () => { clearInterval(timer); if (!reduce) timer = setInterval(() => show(i + 1), 5000); };
    $$('[data-ann]').forEach((b) => b.addEventListener('click', () => { show(i + Number(b.dataset.ann)); auto(); }));
    auto();
  }

  /* ---------- Header: transparent over hero, white after ---------- */
  function header() {
    const h = $('[data-header]'); const hero = $('.hero'); const wrap = $('[data-tabs-wrap]');
    const run = () => {
      h.classList.toggle('is-solid', hero.getBoundingClientRect().bottom < 70);
      wrap.classList.toggle('is-stuck', wrap.getBoundingClientRect().top <= 69 && scrollY > hero.offsetHeight);
    };
    addEventListener('scroll', run, { passive: true }); run();
  }

  /* ---------- Hero parallax ---------- */
  function parallax() {
    const img = $('[data-parallax]'); if (!img || reduce) return;
    addEventListener('scroll', () => {
      if (scrollY > innerHeight) return;
      img.style.translate = `0 ${(scrollY * 0.25).toFixed(1)}px`;
    }, { passive: true });
  }

  /* ---------- Segmented tabs: sliding pill + scroll spy ---------- */
  function tabs() {
    const tabsEl = $$('[data-tab]'); const pill = $('[data-pill]'); const cats = $$('[data-cat]');
    const move = (t) => {
      pill.style.width = t.offsetWidth + 'px';
      pill.style.transform = `translateX(${t.offsetLeft}px)`;
    };
    const setActive = (id) => {
      tabsEl.forEach((t) => { const on = t.dataset.tab === id; t.classList.toggle('is-active', on); if (on) move(t); });
      cats.forEach((c) => c.classList.toggle('is-active', c.dataset.cat === id));
    };
    setActive('caps');
    addEventListener('resize', () => { const a = $('.tabs__tab.is-active'); a && move(a); });
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setActive(e.target.id); }), { rootMargin: '-40% 0px -55% 0px' });
    $$('[data-sec]').forEach((s) => io.observe(s));
    document.fonts && document.fonts.ready.then(() => { const a = $('.tabs__tab.is-active'); a && move(a); });
  }

  /* ---------- Search (filters cards live) ---------- */
  function search() {
    const form = $('[data-search]'); const input = $('[data-search-input]'); const toggle = $('[data-search-toggle]');
    const empty = $('[data-empty]');
    toggle.addEventListener('click', () => {
      const open = !form.classList.contains('is-open'); form.classList.toggle('is-open', open);
      if (open) setTimeout(() => input.focus(), 200); else { input.value = ''; filter(''); }
    });
    form.addEventListener('submit', (e) => e.preventDefault());
    const filter = (q) => {
      q = q.trim().toLowerCase(); let any = 0;
      $$('[data-sec]').forEach((s) => {
        let n = 0;
        $$('.card', s).forEach((c) => { const hit = !q || c.dataset.name.includes(q); c.classList.toggle('is-filtered', !hit); if (hit) n++; });
        s.classList.toggle('is-hidden', n === 0); any += n;
      });
      empty.hidden = any > 0;
    };
    input.addEventListener('input', () => filter(input.value));
  }

  /* ---------- Reveal ---------- */
  function reveal() {
    const items = $$('.card, .sec__title'); items.forEach((i) => i.classList.add('reveal'));
    if (reduce) { items.forEach((i) => i.classList.add('is-in')); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      const sib = [...e.target.parentElement.children];
      e.target.style.transitionDelay = `${(sib.indexOf(e.target) % 4) * 80}ms`;
      e.target.classList.add('is-in'); io.unobserve(e.target);
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
    items.forEach((i) => io.observe(i));
  }

  /* ---------- Cart drawer (front-end demo) ---------- */
  function cart() {
    const drawer = $('[data-drawer]'); const list = $('[data-cart-list]'); const empty = $('[data-cart-empty]');
    const totalEl = $('[data-cart-total]'); const counts = $$('[data-cart-count]'); const btn = $('[data-cart-open]');
    const items = {}; let lastFocus = null;
    const open = () => { lastFocus = document.activeElement; drawer.classList.add('is-open'); drawer.setAttribute('aria-hidden', 'false'); setTimeout(() => $('.drawer__x').focus(), 60); };
    const close = () => { drawer.classList.remove('is-open'); drawer.setAttribute('aria-hidden', 'true'); lastFocus && lastFocus.focus(); };
    const render = () => {
      const ids = Object.keys(items).filter((k) => items[k] > 0);
      const n = ids.reduce((a, k) => a + items[k], 0);
      const sum = Math.round(ids.reduce((a, k) => a + items[k] * PRODUCTS[k].price, 0) * 100) / 100;
      counts.forEach((c) => { c.textContent = `(${n})`; });
      totalEl.textContent = euro(sum); empty.hidden = n > 0;
      list.innerHTML = ids.map((k) => `
        <li class="drawer__item" data-id="${k}">
          <div class="drawer__thumb"><img src="assets/img/${k}.png" alt=""></div>
          <div><p class="drawer__name">${PRODUCTS[k].name}</p><p class="drawer__size">${PRODUCTS[k].size}</p>
            <div class="qty"><button type="button" data-q="-1" aria-label="Minder">−</button><span>${items[k]}</span><button type="button" data-q="1" aria-label="Meer">+</button></div></div>
          <span>${euro(Math.round(items[k] * PRODUCTS[k].price * 100) / 100)}</span>
        </li>`).join('');
    };
    $$('[data-add]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.add; items[id] = (items[id] || 0) + 1; render();
      b.classList.add('is-added'); setTimeout(() => b.classList.remove('is-added'), 1200);
      btn.classList.remove('is-bump'); void btn.offsetWidth; btn.classList.add('is-bump');
      setTimeout(open, 300);
    }));
    list.addEventListener('click', (e) => {
      const q = e.target.closest('[data-q]'); if (!q) return;
      const id = q.closest('[data-id]').dataset.id; items[id] = Math.max(0, items[id] + Number(q.dataset.q)); render();
    });
    btn.addEventListener('click', open);
    $$('[data-cart-close]').forEach((c) => c.addEventListener('click', close));
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && drawer.classList.contains('is-open')) close(); });
    render();
  }

  document.addEventListener('DOMContentLoaded', () => {
    announce(); header(); parallax(); tabs(); search(); reveal(); cart();
    requestAnimationFrame(() => document.body.classList.add('is-ready'));
  });
})();
