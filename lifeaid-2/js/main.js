/* LifeAid™ — Concept 2 interactions (vanilla JS) */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

  /* One rAF-throttled scroll loop for everything scroll-driven */
  const scrollFns = [];
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { scrollFns.forEach((fn) => fn()); ticking = false; });
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);

  /* ---------- Split hero title into words ---------- */
  function splitTitle() {
    const el = $('[data-split]');
    if (!el) return;
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map((w, i) =>
      `<span class="word"><span style="transition-delay:${0.15 + i * 0.08}s">${w}</span></span>`
    ).join(' ');
  }

  /* ---------- Words that ink in while scrolling (keeps <mark>) ---------- */
  function wrapWords(root) {
    [...root.childNodes].forEach((node) => {
      if (node.nodeType === 3) {
        const frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          const s = document.createElement('span');
          s.className = 'w';
          s.textContent = part;
          frag.appendChild(s);
        });
        node.replaceWith(frag);
      } else if (node.nodeType === 1) {
        wrapWords(node);
      }
    });
  }
  function initInk(selector, start = 0.85, end = 0.4) {
    $$(selector).forEach((el) => {
      wrapWords(el);
      const words = $$('.w', el);
      const marks = $$('mark', el);
      const update = () => {
        const r = el.getBoundingClientRect();
        const vh = innerHeight;
        const p = reduce ? 1 : clamp((vh * start - r.top) / (vh * (start - end) + r.height * 0.6), 0, 1);
        const lit = Math.round(p * words.length);
        words.forEach((w, i) => w.classList.toggle('on', i < lit));
        marks.forEach((m) => {
          const first = $('.w', m);
          m.classList.toggle('on', !!first && first.classList.contains('on'));
        });
      };
      scrollFns.push(update);
      update();
    });
  }

  /* ---------- Header state + active nav ---------- */
  function initHeader() {
    const header = $('[data-header]');
    const hero = $('[data-hero]');
    const dark = $$('.approach, .ticker');
    const links = $$('[data-nav]');
    const sections = $$('[data-section]');
    scrollFns.push(() => {
      const y = scrollY;
      const heroEnd = hero.offsetHeight - 80;
      const mid = 40;
      const inDark = dark.some((d) => { const r = d.getBoundingClientRect(); return r.top < mid && r.bottom > mid; });
      header.classList.toggle('is-solid', y > heroEnd && !inDark);
      header.classList.toggle('is-dark-zone', y > heroEnd && inDark);
      let current = '';
      sections.forEach((s) => { if (s.getBoundingClientRect().top < innerHeight * 0.4) current = s.id; });
      links.forEach((a) => a.classList.toggle('is-active', a.dataset.nav === current));
    });
  }

  /* ---------- Hero bottles: mouse parallax by depth ---------- */
  function initHeroParallax() {
    const stage = $('[data-stage]');
    const hero = $('[data-hero]');
    if (!stage || reduce || !fine) return;
    const bottles = $$('[data-depth]', stage);
    let tx = 0, ty = 0, cx = 0, cy = 0;
    hero.addEventListener('mousemove', (e) => {
      const r = hero.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width - 0.5;
      ty = (e.clientY - r.top) / r.height - 0.5;
    });
    hero.addEventListener('mouseleave', () => { tx = 0; ty = 0; });
    const loop = () => {
      cx += (tx - cx) * 0.06;
      cy += (ty - cy) * 0.06;
      bottles.forEach((b) => {
        const d = parseFloat(b.dataset.depth);
        b.style.transform = `translate(${(-cx * 40 * d).toFixed(2)}px, ${(-cy * 24 * d).toFixed(2)}px) rotate(${(cx * 2 * d).toFixed(2)}deg)`;
      });
      requestAnimationFrame(loop);
    };
    loop();
  }

  /* ---------- Count-up numbers ---------- */
  function initCounters() {
    const els = $$('[data-count]');
    const run = (el) => {
      const target = parseFloat(el.dataset.count);
      const dec = parseInt(el.dataset.decimals || '0', 10);
      const fmt = (v) => v.toFixed(dec).replace('.', ',');
      if (reduce) { el.textContent = fmt(target); return; }
      const t0 = performance.now(), dur = 1600;
      const step = (now) => {
        const t = clamp((now - t0) / dur, 0, 1);
        el.textContent = fmt(target * (1 - Math.pow(1 - t, 4)));
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { run(en.target); io.unobserve(en.target); } });
    }, { threshold: 0.6 });
    els.forEach((el) => io.observe(el));
  }

  /* ---------- Reveal ---------- */
  function initReveal() {
    const items = $$('.reveal');
    if (reduce) { items.forEach((i) => i.classList.add('is-in')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const sib = [...en.target.parentElement.children].filter((c) => c.classList.contains('reveal'));
        en.target.style.transitionDelay = `${(sib.indexOf(en.target) % 4) * 80}ms`;
        en.target.classList.add('is-in');
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    items.forEach((i) => io.observe(i));
  }

  /* ---------- Sticky product explorer ---------- */
  function initExplorer() {
    const items = $$('.xitem');
    const imgs = $$('[data-x-img]');
    const bars = $$('.xcard__bars i');
    const num = $('[data-x-num]');
    const name = $('[data-x-name]');
    let active = 0;
    const set = (i) => {
      if (i === active) return;
      imgs[active].classList.remove('is-active');
      imgs[active].classList.add('is-leaving');
      const prev = imgs[active];
      setTimeout(() => prev.classList.remove('is-leaving'), 700);
      imgs[i].classList.add('is-active');
      bars.forEach((b, k) => b.classList.toggle('is-on', k === i));
      num.textContent = String(i + 1).padStart(2, '0');
      name.textContent = items[i].dataset.name;
      active = i;
    };
    scrollFns.push(() => {
      let idx = 0;
      items.forEach((it, k) => { if (it.getBoundingClientRect().top < innerHeight * 0.5) idx = k; });
      items.forEach((it, k) => it.classList.toggle('is-active', k === idx));
      set(idx);
    });
  }

  /* ---------- Approach: circle grows with scroll ---------- */
  function initCircle() {
    const el = $('[data-circle]');
    if (!el || reduce) return;
    scrollFns.push(() => {
      const r = el.getBoundingClientRect();
      const p = clamp((innerHeight - r.top) / (innerHeight * 0.9), 0, 1);
      const eased = 1 - Math.pow(1 - p, 2);
      el.style.setProperty('--r', `${(12 + eased * 140).toFixed(2)}%`);
    });
  }

  /* ---------- Parallax image ---------- */
  function initParallax() {
    if (reduce) return;
    $$('[data-parallax]').forEach((img) => {
      scrollFns.push(() => {
        const r = img.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        img.style.translate = `0 ${(p * -8).toFixed(2)}%`;
      });
    });
  }

  /* ---------- Draggable reviews slider ---------- */
  function initSlider() {
    const track = $('[data-track]');
    const bar = $('[data-progress]');
    if (!track) return;
    let down = false, startX = 0, startScroll = 0, moved = false;
    track.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') return;
      down = true; moved = false; startX = e.clientX; startScroll = track.scrollLeft;
      track.setPointerCapture(e.pointerId);
    });
    track.addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 4) { moved = true; track.classList.add('is-dragging'); }
      track.scrollLeft = startScroll - dx;
    });
    const end = () => { down = false; track.classList.remove('is-dragging'); };
    track.addEventListener('pointerup', end);
    track.addEventListener('pointercancel', end);
    track.addEventListener('click', (e) => { if (moved) e.preventDefault(); }, true);
    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      const vis = track.clientWidth / track.scrollWidth;
      bar.style.width = `${(vis * 100).toFixed(1)}%`;
      bar.style.transform = `translateX(${max > 0 ? (track.scrollLeft / max) * ((1 - vis) / vis) * 100 : 0}%)`;
    };
    track.addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    update();
  }

  /* ---------- Magnetic buttons ---------- */
  function initMagnetic() {
    if (!fine || reduce) return;
    $$('.magnetic').forEach((el) => {
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2;
        const y = e.clientY - r.top - r.height / 2;
        el.style.transform = `translate(${x * 0.2}px, ${y * 0.3}px)`;
      });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });
  }

  /* ---------- Cart (demo) ---------- */
  function initCart() {
    const count = $('[data-cart-count]');
    const cart = $('.header__cart');
    let n = 0;
    $$('[data-add]').forEach((btn) => {
      const html = btn.innerHTML;
      btn.addEventListener('click', () => {
        n += 1; count.textContent = n;
        cart.classList.remove('is-bump'); void cart.offsetWidth; cart.classList.add('is-bump');
        btn.classList.add('is-added');
        btn.firstChild.textContent = 'Toegevoegd ';
        setTimeout(() => { btn.classList.remove('is-added'); btn.innerHTML = html; }, 1600);
      });
    });
  }

  /* ---------- Newsletter (front-end only) ---------- */
  function initNews() {
    const f = $('[data-news]'), msg = $('[data-news-msg]');
    if (!f) return;
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      // TODO: koppel hier je nieuwsbriefdienst
      msg.textContent = 'Bedankt! Je 10% kortingscode is onderweg.';
      f.reset();
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    splitTitle();
    initInk('[data-ink]', 0.85, 0.35);
    initInk('[data-ink-light]', 0.9, 0.55);
    initHeader();
    initHeroParallax();
    initCounters();
    initReveal();
    initExplorer();
    initCircle();
    initParallax();
    initSlider();
    initMagnetic();
    initCart();
    initNews();
    onScroll();
    requestAnimationFrame(() => document.body.classList.add('is-ready'));
  });
})();
