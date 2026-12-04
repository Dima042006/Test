/* LifeAid™ — Home interactions (vanilla JS, no dependencies) */
(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));

  /* ---------- Preloader: 0 → 100% ---------- */
  function runLoader() {
    const countEl = $('[data-count]');
    const finish = () => {
      document.body.classList.remove('is-loading');
      document.body.classList.add('is-loaded');
    };
    if (reduceMotion || !countEl) { finish(); return; }

    const duration = 1300;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      countEl.textContent = Math.round(eased * 100);
      if (t < 1) requestAnimationFrame(tick);
      else setTimeout(finish, 150);
    };
    requestAnimationFrame(tick);
  }

  /* ---------- Header: hide on scroll down, show on scroll up ---------- */
  function initHeader() {
    const header = $('[data-header]');
    if (!header) return;
    let lastY = window.scrollY;
    window.addEventListener('scroll', () => {
      const y = window.scrollY;
      header.classList.toggle('is-hidden', y > lastY && y > 200);
      lastY = y;
    }, { passive: true });
  }

  /* ---------- Reveal on scroll ---------- */
  function initReveal() {
    const items = $$('.reveal');
    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        // stagger siblings in the same grid row
        const siblings = Array.from(el.parentElement.children).filter((c) => c.classList.contains('reveal'));
        const delay = Math.min(siblings.indexOf(el) % 3, 3) * 90;
        el.style.transitionDelay = `${delay}ms`;
        el.classList.add('is-in');
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });
    items.forEach((el) => io.observe(el));
  }

  /* ---------- Parallax images ---------- */
  function initParallax() {
    const items = $$('[data-parallax]');
    if (reduceMotion || !items.length) return;
    let ticking = false;
    const update = () => {
      const vh = window.innerHeight;
      items.forEach((img) => {
        const rect = img.parentElement.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > vh) return;
        const speed = parseFloat(img.dataset.parallax) || 0.08;
        const progress = (rect.top + rect.height / 2 - vh / 2) / vh; // -1 … 1
        img.style.translate = `0 ${(-progress * speed * 100).toFixed(2)}%`;
      });
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) { requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
    update();
  }

  /* ---------- Quote: words ink in while scrolling ---------- */
  function initInk() {
    const el = $('[data-ink]');
    if (!el) return;
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = '';
    words.forEach((w, i) => {
      const span = document.createElement('span');
      span.className = 'w';
      span.textContent = w;
      el.appendChild(span);
      if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
    });
    const spans = $$('.w', el);
    if (reduceMotion) { spans.forEach((s) => s.classList.add('on')); return; }

    const update = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 when the quote enters at 85% of the viewport, 1 when it reaches 35%
      const p = Math.min(Math.max((vh * 0.85 - rect.top) / (vh * 0.5 + rect.height * 0.5), 0), 1);
      const lit = Math.round(p * spans.length);
      spans.forEach((s, i) => s.classList.toggle('on', i < lit));
    };
    window.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
    update();
  }

  /* ---------- Molecule follows the mouse slightly + slow spin ---------- */
  function initMolecule() {
    const mol = $('[data-mol]');
    if (!mol || reduceMotion) return;
    const section = mol.closest('.science');
    let angle = 0, tx = 0, ty = 0, cx = 0, cy = 0;
    section.addEventListener('mousemove', (e) => {
      const r = section.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 40;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 40;
    });
    section.addEventListener('mouseleave', () => { tx = 0; ty = 0; });
    const loop = () => {
      angle += 0.06;
      cx += (tx - cx) * 0.06;
      cy += (ty - cy) * 0.06;
      mol.style.transform = `translate(${cx.toFixed(2)}px, ${cy.toFixed(2)}px) rotate(${angle.toFixed(2)}deg)`;
      requestAnimationFrame(loop);
    };
    loop();
  }

  /* ---------- Footer wordmark: letters lift on hover ---------- */
  function initWordmark() {
    const el = $('[data-wordmark]');
    if (!el) return;
    const text = el.textContent;
    el.textContent = '';
    [...text].forEach((ch) => {
      const s = document.createElement('span');
      s.textContent = ch;
      s.setAttribute('aria-hidden', 'true');
      el.appendChild(s);
    });
  }

  /* ---------- Custom cursor ---------- */
  function initCursor() {
    const cursor = $('.cursor');
    if (!cursor || !finePointer || reduceMotion) return;
    const label = $('.cursor__label', cursor);
    let x = -100, y = -100, cx = x, cy = y;

    window.addEventListener('mousemove', (e) => {
      x = e.clientX; y = e.clientY;
      cursor.classList.add('is-visible');
    });
    document.addEventListener('mouseleave', () => cursor.classList.remove('is-visible'));

    document.addEventListener('mouseover', (e) => {
      const withLabel = e.target.closest('[data-cursor]');
      const link = e.target.closest('a, button, input, label');
      if (withLabel && !e.target.closest('.card__cta')) {
        label.textContent = withLabel.dataset.cursor;
        cursor.classList.add('is-label');
        cursor.classList.remove('is-link');
      } else if (link) {
        cursor.classList.add('is-link');
        cursor.classList.remove('is-label');
      } else {
        cursor.classList.remove('is-link', 'is-label');
      }
    });

    const loop = () => {
      cx += (x - cx) * 0.2;
      cy += (y - cy) * 0.2;
      cursor.style.transform = `translate(${cx}px, ${cy}px)`;
      requestAnimationFrame(loop);
    };
    loop();
  }

  /* ---------- Add to cart (demo: counter only) ---------- */
  function initCart() {
    const countEl = $('[data-cart-count]');
    const cartLink = $('.cart-link');
    let count = 0;
    $$('[data-add]').forEach((btn) => {
      const original = btn.innerHTML;
      btn.addEventListener('click', () => {
        count += 1;
        countEl.textContent = count;
        cartLink.classList.remove('is-bump');
        void cartLink.offsetWidth; // restart animation
        cartLink.classList.add('is-bump');
        btn.classList.add('is-added');
        btn.innerHTML = 'Toegevoegd <span class="arrow">✓</span>';
        setTimeout(() => { btn.classList.remove('is-added'); btn.innerHTML = original; }, 1800);
      });
    });
  }

  /* ---------- Newsletter (front-end only) ---------- */
  function initNewsletter() {
    const form = $('[data-newsletter]');
    const msg = $('[data-newsletter-msg]');
    if (!form) return;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      // TODO: koppel hier je nieuwsbriefdienst (Mailchimp, Klaviyo, WooCommerce…)
      msg.textContent = 'Bedankt! Check je inbox voor je 10% korting.';
      form.reset();
    });
  }

  /* ---------- Init ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    initWordmark();
    initInk();
    initHeader();
    initReveal();
    initParallax();
    initMolecule();
    initCursor();
    initCart();
    initNewsletter();
  });
  window.addEventListener('load', runLoader);
})();
