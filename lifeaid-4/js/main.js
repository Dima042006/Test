/* LifeAid™ — Concept 4 interactions (vanilla JS) */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const euro = (n) => '€' + n.toFixed(2).replace('.', ',');

  const PRODUCTS = {
    'tmq-caps': { name: 'TMQ caps', price: 65.00, size: '90 capsules' },
    'triphala': { name: 'Triphala', price: 33.50, size: '90 capsules' },
    'ecs-balance': { name: 'ECS balance', price: 54.50, size: '90 capsules' },
    'tmq-serum': { name: 'TMQ serum', price: 49.95, size: 'Druppelflesje' },
    'silicium': { name: 'Silicium', price: 52.50, size: '250 ml' },
  };

  /* ---------- Header: hide on scroll down; sub-nav follows ---------- */
  function header() {
    const h = $('[data-header]');
    const setH = () => document.documentElement.style.setProperty('--header-h', h.offsetHeight + 'px');
    setH(); addEventListener('resize', setH);
    let last = scrollY;
    addEventListener('scroll', () => {
      const y = scrollY; const hide = y > last && y > 400;
      h.classList.toggle('is-hidden', hide);
      document.documentElement.style.setProperty('--header-h', hide ? '0px' : h.offsetHeight + 'px');
      last = y;
    }, { passive: true });
  }

  /* ---------- Reveal ---------- */
  function reveal() {
    const items = $$('.reveal');
    if (reduce) { items.forEach((i) => i.classList.add('is-in')); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      const sib = [...e.target.parentElement.children].filter((c) => c.classList.contains('reveal'));
      e.target.style.transitionDelay = `${(sib.indexOf(e.target) % 4) * 70}ms`;
      e.target.classList.add('is-in'); io.unobserve(e.target);
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
    items.forEach((i) => io.observe(i));
  }

  /* ---------- Parallax ---------- */
  function parallax() {
    if (reduce) return;
    const imgs = $$('[data-parallax]');
    let tick = false;
    const run = () => {
      imgs.forEach((img) => {
        const r = img.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        img.style.translate = `0 ${(-p * 8 - 6).toFixed(2)}%`;
      });
      tick = false;
    };
    addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(run); } }, { passive: true });
    run();
  }

  /* ---------- Category filter (header pills) ---------- */
  function filter() {
    const links = $$('[data-filter]');
    const groups = $$('[data-group]');
    const total = $('[data-total]');
    links.forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault();
      const f = a.dataset.filter;
      links.forEach((l) => l.classList.toggle('is-active', l === a));
      let n = 0;
      groups.forEach((g) => {
        const show = f === 'alles' || g.dataset.group === f;
        g.classList.toggle('is-hidden', !show);
        if (show) n += $$('.card', g).length;
      });
      total.textContent = `(${n})`;
      $$('.subnav__links a[data-jump]').forEach((j) => {
        const grp = $(`[data-group="${j.dataset.jump}"]`);
        j.hidden = grp ? grp.classList.contains('is-hidden') : false;
      });
      const target = f === 'alles' ? $('#alles') : $(`#${f}`);
      target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    }));
  }

  /* ---------- Sub-nav: active section ---------- */
  function subnav() {
    const links = $$('[data-jump]');
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((l) => l.classList.toggle('is-active', l.dataset.jump === e.target.id));
    }), { rootMargin: '-45% 0px -50% 0px' });
    links.forEach((l) => { const t = document.getElementById(l.dataset.jump); if (t) io.observe(t); });
  }

  /* ---------- Sort ---------- */
  function sort() {
    const sel = $('[data-sort]');
    $$('[data-grid]').forEach((g) => [...g.children].forEach((c, i) => { c.dataset.i = i; }));
    sel.addEventListener('change', () => {
      $$('[data-grid]').forEach((g) => {
        const cards = $$('.card', g); const tiles = [...g.children].filter((c) => !c.classList.contains('card'));
        const v = sel.value;
        cards.sort((a, b) => v === 'asc' ? a.dataset.price - b.dataset.price
          : v === 'desc' ? b.dataset.price - a.dataset.price
          : v === 'az' ? a.dataset.name.localeCompare(b.dataset.name)
          : a.dataset.i - b.dataset.i);
        [...cards, ...tiles].forEach((c) => g.appendChild(c));
        if (!reduce) cards.forEach((c, i) => c.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: i * 60, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
      });
    });
  }

  /* ---------- Cart (front-end demo with drawer) ---------- */
  function cart() {
    const drawer = $('[data-drawer]'); const list = $('[data-cart-list]');
    const empty = $('[data-cart-empty]'); const totalEl = $('[data-cart-total]');
    const counts = $$('[data-cart-count]'); const btn = $('[data-cart-open]');
    const items = {};
    let lastFocus = null;
    const open = () => { lastFocus = document.activeElement; drawer.classList.add('is-open'); drawer.setAttribute('aria-hidden', 'false'); setTimeout(() => $('.drawer__x').focus(), 50); };
    const close = () => { drawer.classList.remove('is-open'); drawer.setAttribute('aria-hidden', 'true'); lastFocus && lastFocus.focus(); };
    const render = () => {
      const ids = Object.keys(items).filter((k) => items[k] > 0);
      const n = ids.reduce((a, k) => a + items[k], 0);
      const sum = ids.reduce((a, k) => a + items[k] * PRODUCTS[k].price, 0);
      counts.forEach((c) => { c.textContent = `(${n})`; });
      totalEl.textContent = euro(sum);
      empty.hidden = n > 0;
      list.innerHTML = ids.map((k) => `
        <li class="drawer__item" data-id="${k}">
          <div class="drawer__thumb"><img src="assets/img/${k}.png" alt=""></div>
          <div><p class="drawer__name">${PRODUCTS[k].name}</p><p class="mono muted">${PRODUCTS[k].size}</p>
            <div class="qty"><button type="button" data-q="-1" aria-label="Minder">−</button><span>${items[k]}</span><button type="button" data-q="1" aria-label="Meer">+</button></div></div>
          <span class="drawer__price">${euro(items[k] * PRODUCTS[k].price)}</span>
        </li>`).join('');
    };
    $$('[data-add]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.id; items[id] = (items[id] || 0) + 1; render();
      b.classList.add('is-added'); const html = b.innerHTML; b.innerHTML = 'Toegevoegd <span>✓</span>';
      setTimeout(() => { b.classList.remove('is-added'); b.innerHTML = html; }, 1400);
      btn.classList.remove('is-bump'); void btn.offsetWidth; btn.classList.add('is-bump');
      setTimeout(open, 350);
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

  /* ---------- Newsletter ---------- */
  function news() {
    const f = $('[data-news]'); if (!f) return;
    f.addEventListener('submit', (e) => { e.preventDefault(); $('[data-news-msg]').textContent = 'Bedankt! Je 10% kortingscode is onderweg.'; f.reset(); });
  }

  document.addEventListener('DOMContentLoaded', () => { header(); reveal(); parallax(); filter(); subnav(); sort(); cart(); news(); });
})();
