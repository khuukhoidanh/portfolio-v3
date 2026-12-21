/* =========================================================
   Danh — Portfolio · motion
   Lenis (smooth scroll) + GSAP ScrollTrigger
   ========================================================= */
(() => {
  const root = document.documentElement;
  const body = document.body;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  let lenis = null;

  /* ---------- Small things that work without GSAP ---------- */
  $('#year').textContent = new Date().getFullYear();

  const clock = $('#clock');
  const tick = () => {
    clock.textContent = new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Taipei'
    }).format(new Date()) + ' GMT+8';
  };
  tick(); setInterval(tick, 15000);

  // Copy e-mail
  const hint = $('#copyHint');
  $('#copyMail').addEventListener('click', async () => {
    const mail = 'khuukhoidanh@gmail.com';
    try {
      await navigator.clipboard.writeText(mail);
      hint.textContent = 'Copied ✓';
    } catch {
      window.location.href = 'mailto:' + mail;
    }
    setTimeout(() => (hint.textContent = 'Click to copy'), 2000);
  });

  // Text scramble (hover on links / labels)
  const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=/<>';
  function scramble(el) {
    const orig = el.dataset.text || el.textContent;
    el.dataset.text = orig;
    if (el._scrambling) return;
    el._scrambling = true;
    let frame = 0;
    const run = () => {
      let out = '';
      for (let i = 0; i < orig.length; i++) {
        const ch = orig[i];
        if (ch === ' ' || frame >= i * 1.6 + 6) { out += ch; continue; }
        const g = GLYPHS[(Math.random() * GLYPHS.length) | 0];
        out += ch === ch.toLowerCase() ? g.toLowerCase() : g;
      }
      el.textContent = out;
      frame++;
      if (frame < orig.length * 1.6 + 7) requestAnimationFrame(run);
      else { el.textContent = orig; el._scrambling = false; }
    };
    run();
  }
  if (!reduceMotion) {
    $$('[data-scramble]').forEach(el => el.addEventListener('pointerenter', () => scramble(el)));
  }

  // Colour circle on photos: real colour only inside a circle around the pointer
  $$('[data-color-reveal]').forEach(frame => {
    const color = $('.color', frame);
    const move = e => {
      const r = color.getBoundingClientRect();
      color.style.setProperty('--x', (e.clientX - r.left) + 'px');
      color.style.setProperty('--y', (e.clientY - r.top) + 'px');
    };
    frame.addEventListener('pointerenter', e => { move(e); frame.classList.add('is-revealing'); });
    frame.addEventListener('pointermove', move);
    frame.addEventListener('pointerleave', () => frame.classList.remove('is-revealing'));
  });

  // Back to the top on load and when the page comes back from the browser's back/forward cache
  window.scrollTo(0, 0);
  window.addEventListener('pageshow', e => {
    if (!e.persisted) return;
    if (lenis) lenis.scrollTo(0, { immediate: true }); else window.scrollTo(0, 0);
  });

  // Nav: a pill slides behind the hovered link, then back to the current section
  const navLinks = $('.nav__links');
  const pill = $('.nav__pill');
  const linkEls = $$('.nav__links a');
  let currentLink = linkEls[0];
  function movePill(a) {
    linkEls.forEach(l => l.classList.toggle('is-on', l === a));
    if (!a) { pill.style.opacity = 0; return; }
    pill.style.opacity = 1;
    pill.style.width = a.offsetWidth + 'px';
    pill.style.transform = 'translateX(' + a.offsetLeft + 'px)';
  }
  linkEls.forEach(a => a.addEventListener('pointerenter', () => movePill(a)));
  navLinks.addEventListener('pointerleave', () => movePill(currentLink));
  const setCurrent = a => { currentLink = a; if (!navLinks.matches(':hover')) movePill(a); };
  requestAnimationFrame(() => movePill(currentLink));
  window.addEventListener('resize', () => movePill(currentLink));

  const loader = $('.loader');
  const hideLoader = () => { loader.classList.add('is-done'); loader.style.display = 'none'; };

  if (!hasGsap || reduceMotion) {
    if (!hasGsap) root.classList.add('no-gsap');
    $$('.outline').forEach(el => el.style.setProperty('--fill', 1));
    hideLoader();
    setupMenu();
    return;
  }

  /* ---------- Setup ---------- */
  gsap.registerPlugin(ScrollTrigger);

  if (typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }

  // Anchor links -> smooth scroll
  $$('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const id = a.getAttribute('href');
      const target = id === '#top' ? 0 : $(id);
      if (target === null) return;
      e.preventDefault();
      closeMenu();
      if (lenis) lenis.scrollTo(target, { offset: id === '#top' ? 0 : -40, duration: 1.6 });
      else window.scrollTo({ top: target === 0 ? 0 : target.offsetTop - 40, behavior: 'smooth' });
    });
  });

  /* ---------- Text splitting ---------- */
  function splitChars(el) {
    if (el.classList.contains('outline')) return [el]; // keep outlined/fill text in one piece
    const text = el.textContent;
    el.setAttribute('aria-label', text);
    el.textContent = '';
    const chars = [];
    text.split(/(\s+)/).forEach(part => {
      if (!part) return;
      if (/^\s+$/.test(part)) { el.appendChild(document.createTextNode(' ')); return; }
      const w = document.createElement('span');
      w.className = 'word'; w.setAttribute('aria-hidden', 'true');
      [...part].forEach(ch => {
        const c = document.createElement('span');
        c.className = 'char'; c.textContent = ch;
        w.appendChild(c); chars.push(c);
      });
      el.appendChild(w);
    });
    return chars;
  }
  function splitWords(el) {
    const words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    return words.map((w, i) => {
      const s = document.createElement('span');
      s.className = 'word'; s.textContent = w;
      el.appendChild(s);
      if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
      return s;
    });
  }
  const charsOf = scope => $$('[data-split]', scope).flatMap(splitChars);

  const heroChars = charsOf($('.hero__title'));
  const workChars = charsOf($('.work__title'));
  const contactChars = charsOf($('.contact__title'));

  /* ---------- Loader -> Hero intro ---------- */
  const counter = { v: 0 };
  const countEl = $('#loaderCount');
  gsap.set(heroChars, { yPercent: 115, rotate: 6 });
  gsap.set('[data-hero]', { y: 30, autoAlpha: 0 });
  gsap.set('.portrait', { clipPath: 'inset(100% 0% 0% 0%)' });
  gsap.set('.portrait .photo__img', { scale: 1.3 });
  gsap.set('.float', { autoAlpha: 0, scale: .8 });

  const intro = gsap.timeline({ paused: true });
  intro
    .to(loader, { yPercent: -100, duration: 1.1, ease: 'expo.inOut', onComplete: hideLoader })
    .to(heroChars, { yPercent: 0, rotate: 0, duration: 1.2, ease: 'expo.out', stagger: .035 }, '-=.45')
    .to('.hero__title .outline', { '--fill': 1, duration: 1.4, ease: 'expo.inOut' }, '-=.6')
    .to('.portrait', { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut' }, '<-.4')
    .to('.portrait .photo__img', { scale: 1, duration: 1.8, ease: 'expo.out' }, '<')
    .to('[data-hero]', { y: 0, autoAlpha: 1, duration: 1, ease: 'expo.out', stagger: .08 }, '<.3')
    .to('.float', { autoAlpha: 1, scale: 1, duration: .8, ease: 'back.out(2)', stagger: .15 }, '<.4')
    .add(() => lenis && lenis.start(), '<');

  const pageLoaded = new Promise(r => (document.readyState === 'complete' ? r() : window.addEventListener('load', r, { once: true })));
  const minTime = new Promise(r => setTimeout(r, 1300));
  const maxTime = new Promise(r => setTimeout(r, 3200));

  gsap.to('.loader__bar span', { scaleX: .85, duration: 1.3, ease: 'power2.out' });
  gsap.to(counter, { v: 85, duration: 1.3, ease: 'power2.out', onUpdate: () => (countEl.textContent = Math.round(counter.v)) });
  Promise.race([Promise.all([pageLoaded, minTime]), maxTime]).then(() => {
    gsap.to('.loader__bar span', { scaleX: 1, duration: .35, ease: 'power2.inOut' });
    gsap.to(counter, {
      v: 100, duration: .35, ease: 'power2.inOut',
      onUpdate: () => (countEl.textContent = Math.round(counter.v)),
      onComplete: () => { intro.play(); ScrollTrigger.refresh(); }
    });
  });

  /* ---------- Page progress + light/dark sections ---------- */
  gsap.to('.progress', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: .3 } });


  /* ---------- Nav: hide on scroll down, active link ---------- */
  const nav = $('#nav');
  // Hide only after a clear scroll down, show again after a clear scroll up,
  // so small wheel/trackpad wobbles don't make it flicker.
  let lastY = 0, travel = 0, hidden = false;
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: self => {
      if (body.classList.contains('menu-open')) return;
      const y = self.scroll();
      const dy = y - lastY; lastY = y;
      travel = (Math.sign(dy) === Math.sign(travel)) ? travel + dy : dy;
      let next = hidden;
      if (y < 200) next = false;
      else if (travel > 120) next = true;
      else if (travel < -60) next = false;
      if (next !== hidden) { hidden = next; nav.classList.toggle('is-hidden', hidden); }
    }
  });

  /* ---------- Hero parallax on scroll ---------- */
  const heroOut = [
    gsap.to('.hero__media', {
      y: 80, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    }),
    gsap.to('.hero__text', {
      y: -100, scale: .94, autoAlpha: .15, transformOrigin: 'left top', ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    })
  ];
  // Safety net: back at the very top, the hero is always fully visible and in place
  const resetHeroAtTop = () => { if (window.scrollY < 4) heroOut.forEach(t => t.progress(0)); };
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: resetHeroAtTop, onRefresh: resetHeroAtTop });
  window.addEventListener('scroll', () => requestAnimationFrame(resetHeroAtTop), { passive: true });

  /* ---------- Marquees + skew driven by scroll velocity ---------- */
  const loops = $$('.marquee__track').map((t, i) => {
    const rev = i % 2 === 1;
    if (rev) gsap.set(t, { xPercent: -50 });
    return { tl: gsap.to(t, { xPercent: rev ? 0 : -50, duration: 32, ease: 'none', repeat: -1 }) };
  });
  const skewSet = gsap.quickSetter('[data-skew]', 'skewX', 'deg');
  const skewProxy = { s: 0 };
  let dir = 1;
  ScrollTrigger.create({
    onUpdate: self => {
      const v = self.getVelocity();
      if (Math.abs(v) > 50) dir = v > 0 ? 1 : -1;
      const boost = gsap.utils.clamp(1, 6, 1 + Math.abs(v) / 600);
      loops.forEach(({ tl }) => {
        gsap.to(tl, { timeScale: dir * boost, duration: .2, overwrite: true });
        gsap.to(tl, { timeScale: dir, duration: 1.2, delay: .2, ease: 'power2.out' });
      });
      const s = gsap.utils.clamp(-10, 10, v / -350);
      if (Math.abs(s) > Math.abs(skewProxy.s)) {
        skewProxy.s = s;
        gsap.to(skewProxy, { s: 0, duration: .8, ease: 'power3', overwrite: true, onUpdate: () => skewSet(skewProxy.s) });
      }
    }
  });

  /* ---------- Generic reveals ---------- */
  $$('[data-reveal]').forEach(el => {
    gsap.from(el, {
      y: 40, autoAlpha: 0, duration: 1.1, ease: 'expo.out',
      scrollTrigger: { trigger: el, start: 'top 88%' }
    });
  });
  // Section labels scramble in when they appear
  $$('.kicker[data-scramble]').forEach(el => {
    ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => scramble(el) });
  });

  /* ---------- About: words light up while scrolling ---------- */
  const words = splitWords($('[data-words]'));
  gsap.fromTo(words, { opacity: .12 }, {
    opacity: 1, ease: 'none', stagger: .1,
    scrollTrigger: { trigger: '.about__statement', start: 'top 85%', end: 'bottom 55%', scrub: true }
  });
  gsap.fromTo('.about__photo', { clipPath: 'inset(15% 15% 15% 15% round 28px)' }, {
    clipPath: 'inset(0% 0% 0% 0% round 28px)', ease: 'none',
    scrollTrigger: { trigger: '.about__photo', start: 'top 95%', end: 'top 40%', scrub: true }
  });

  /* ---------- Work ---------- */
  gsap.from('.work__card', {
    scale: .9, borderRadius: 90, ease: 'none',
    scrollTrigger: { trigger: '.work__card', start: 'top bottom', end: 'top 30%', scrub: true }
  });
  gsap.from(workChars, {
    yPercent: 100, rotate: 8, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: .03,
    scrollTrigger: { trigger: '.work__title', start: 'top 85%' }
  });
  gsap.from('.work__list li', {
    y: 30, autoAlpha: 0, duration: .9, ease: 'expo.out', stagger: .08,
    scrollTrigger: { trigger: '.work__list', start: 'top 85%' }
  });

  /* ---------- Skills: rows slide in, icons draw themselves ---------- */
  root.classList.add('draw-ready');
  $$('.skill-row').forEach(row => {
    gsap.from(row, {
      y: 50, autoAlpha: 0, duration: 1.1, ease: 'expo.out',
      scrollTrigger: { trigger: row, start: 'top 90%', onEnter: () => row.classList.add('is-in') }
    });
  });

  /* ---------- Contact ---------- */
  gsap.set(contactChars, { yPercent: 115 });
  ScrollTrigger.create({
    trigger: '.contact__title', start: 'top 85%', once: true,
    onEnter: () => gsap.to(contactChars, { yPercent: 0, duration: 1.2, ease: 'expo.out', stagger: .03 })
  });
  gsap.to('.contact__title .outline', {
    '--fill': 1, ease: 'none',
    scrollTrigger: { trigger: '.contact__title', start: 'top 70%', end: 'bottom 35%', scrub: true }
  });
  gsap.from('.contact__mail', {
    autoAlpha: 0, y: 30, duration: 1, ease: 'expo.out',
    scrollTrigger: { trigger: '.contact__mail', start: 'top 90%' }
  });

  /* ---------- Pointer effects (desktop only) ---------- */
  if (finePointer) {
    const cursor = $('.cursor');
    const label = $('.cursor__label');
    root.classList.add('has-cursor');
    const cx = gsap.quickTo(cursor, 'x', { duration: .35, ease: 'power3' });
    const cy = gsap.quickTo(cursor, 'y', { duration: .35, ease: 'power3' });
    window.addEventListener('pointermove', e => {
      cx(e.clientX); cy(e.clientY);
      cursor.classList.add('is-visible');
    });
    document.addEventListener('pointerleave', () => cursor.classList.remove('is-visible'));

    $$('a, button').forEach(el => {
      el.addEventListener('pointerenter', () => cursor.classList.add('is-hover'));
      el.addEventListener('pointerleave', () => cursor.classList.remove('is-hover'));
    });
    $$('[data-color-reveal]').forEach(el => {
      el.addEventListener('pointerenter', () => cursor.classList.add('is-ring'));
      el.addEventListener('pointerleave', () => cursor.classList.remove('is-ring'));
    });
    $$('[data-cursor]').forEach(el => {
      el.addEventListener('pointerenter', () => { label.textContent = el.dataset.cursor; cursor.classList.add('is-label'); });
      el.addEventListener('pointerleave', () => cursor.classList.remove('is-label'));
    });

    // Magnetic buttons
    $$('[data-magnetic]').forEach(el => {
      const mx = gsap.quickTo(el, 'x', { duration: .6, ease: 'elastic.out(1, .4)' });
      const my = gsap.quickTo(el, 'y', { duration: .6, ease: 'elastic.out(1, .4)' });
      const strength = el.classList.contains('contact__mail') ? .08 : .3;
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        mx((e.clientX - (r.left + r.width / 2)) * strength);
        my((e.clientY - (r.top + r.height / 2)) * strength);
      });
      el.addEventListener('pointerleave', () => { mx(0); my(0); });
    });

    // Spotlight that follows the pointer on the work card
    const card = $('.work__card');
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  }

  setupMenu();

  /* ---------- Mobile menu ---------- */
  function setupMenu() {
    const burger = $('#burger');
    burger.addEventListener('click', () => {
      const open = !body.classList.contains('menu-open');
      body.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', open);
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      $('#menu').setAttribute('aria-hidden', !open);
      if (lenis) open ? lenis.stop() : lenis.start();
      else body.style.overflow = open ? 'hidden' : '';
    });
    $$('#menu a').forEach(a => a.addEventListener('click', closeMenu));
    window.addEventListener('keydown', e => e.key === 'Escape' && closeMenu());
  }
  function closeMenu() {
    if (!body.classList.contains('menu-open')) return;
    body.classList.remove('menu-open');
    $('#burger').setAttribute('aria-expanded', 'false');
    $('#burger').setAttribute('aria-label', 'Open menu');
    $('#menu').setAttribute('aria-hidden', 'true');
    body.style.overflow = '';
    if (lenis) lenis.start();
  }
})();
