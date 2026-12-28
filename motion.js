// Движење за Намести: Lenis (мазно скролање) + GSAP ScrollTrigger.
// Продавницата работи и без оваа датотека. Со неа се поврзува само преку window.namesti.
(async () => {
  const root = document.documentElement, $ = id => document.getElementById(id);
  const ready = () => root.classList.remove('mo');
  // Ако CDN е недостапен, се вчитува истата верзија од vendor/.
  const load = src => new Promise(done => {
    document.head.append(Object.assign(document.createElement('script'), { src, onload: done, onerror: done }));
  });
  if (!window.Lenis) await load('vendor/lenis.min.js');
  if (!window.gsap) await load('vendor/gsap.min.js');
  if (!window.ScrollTrigger) await load('vendor/ScrollTrigger.min.js');
  if (!window.gsap || !window.ScrollTrigger || !window.Lenis || !window.namesti) return ready();

  gsap.registerPlugin(ScrollTrigger);
  const shop = window.namesti, nativeScrollTo = shop.scrollTo;
  const home = $('home'), cart = $('cart'), header = $('hd');

  // Се вклучува и исклучува заедно со системското подесување за анимации.
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    const off = new AbortController(), on = { signal: off.signal };

    /* ---------- Lenis ---------- */
    const lenis = new Lenis({ autoRaf: false, lerp: 0.11 });
    const raf = t => lenis.raf(t * 1000);
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    const under = el => scrollY + el.getBoundingClientRect().top - header.offsetHeight; // веднаш под заглавјето
    shop.scrollTo = el => lenis.scrollTo(under(el), { duration: 1.1 });

    // Висината се менува со филтри, слики и страници, па позициите се пресметуваат одново.
    let timer;
    const resized = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(() => ScrollTrigger.refresh(), 120);
    });
    resized.observe(document.querySelector('main'));

    /* ---------- Постепено појавување ---------- */
    const triggers = new Map(); // група -> нејзините ScrollTrigger-и
    const reveal = (group, items) => {
      triggers.get(group)?.forEach(t => t.kill());
      if (!items.length) return triggers.delete(group);
      items.forEach(el => el.classList.add('rv'));
      gsap.set(items, { opacity: 0, y: 30 });
      triggers.set(group, ScrollTrigger.batch(items, {
        start: 'top 94%', once: true, interval: 0.06,
        onEnter: batch => gsap.to(batch, {
          opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.08, overwrite: true,
          clearProps: 'opacity,transform',
          onComplete: () => batch.forEach(el => el.classList.remove('rv')),
        }),
      }));
    };
    const cards = el => [...el.querySelectorAll('.card')];
    const names = el => cards(el).map(c => c.querySelector('.im').hash).join();

    reveal('rooms', [...$('rooms').children]);

    // Продавницата ги црта картичките одново при филтер, пребарување или таб.
    const watched = ['grid', 'best'].map(id => {
      const el = $(id);
      let last = names(el);
      reveal(id, cards(el));
      const seen = new MutationObserver(() => {
        const now = names(el), typing = ['q', 'fw'].includes(document.activeElement?.id);
        if (now !== last || !typing) reveal(id, cards(el)); // при пишување не трепка ист резултат
        last = now;
      });
      seen.observe(el, { childList: true });
      return seen;
    });
    const related = () => $('rel') && reveal('rel', cards($('rel')));
    related();

    /* ---------- Насловна ---------- */
    const hero = home.querySelector('.hero');
    gsap.fromTo(hero.querySelectorAll('div > *'), { opacity: 0, y: 28 },
      { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.12, delay: 0.1, clearProps: 'opacity,transform' });
    ready();
    gsap.fromTo(hero.querySelector('.fr img'), { scale: 1.08, yPercent: 0 },
      { scale: 1, yPercent: 10, ease: 'none', scrollTrigger: { trigger: hero.querySelector('.fr'), start: 0, end: 'bottom top', scrub: true } });

    /* ---------- По мерка ---------- */
    const custom = $('pomerka');
    gsap.fromTo(custom.querySelector('.fr img'), { yPercent: -6 },
      { yPercent: 6, ease: 'none', scrollTrigger: { trigger: custom.querySelector('.fr'), start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from('#quote > *', { opacity: 0, y: 30, duration: 0.7, ease: 'power3.out', stagger: 0.05, clearProps: 'opacity,transform',
      scrollTrigger: { trigger: '#quote', start: 'top 82%', once: true } });

    /* ---------- Кошничка ---------- */
    const badge = $('open').querySelector('b'), count = () => +$('cnt').textContent;
    let items = count(), pending = false;
    const bounce = () => {
      pending = false;
      gsap.fromTo(badge, { scale: 1 }, { keyframes: [{ scale: 1.4, duration: 0.14, ease: 'power2.out' }, { scale: 1, duration: 0.6, ease: 'elastic.out(1.1,.45)' }], overwrite: true, clearProps: 'transform' });
    };
    const counted = new MutationObserver(() => {
      const now = count();
      if (now > items) cart.open ? pending = true : bounce();
      if (!now) pending = false;
      items = now;
    });
    counted.observe($('cnt'), { childList: true, characterData: true, subtree: true });
    const opened = new MutationObserver(() => {
      if (cart.open) return lenis.stop();
      lenis.start();
      if (pending) bounce(); // отворената кошничка го покрива бројачот, па се чека да се затвори
    });
    opened.observe(cart, { attributes: true, attributeFilter: ['open'] });

    /* ---------- Премини меѓу страници ---------- */
    let leaving = 0;
    const jump = y => { lenis.resize(); lenis.scrollTo(y, { immediate: true, force: true }); };
    addEventListener('hashchange', () => {
      leaving++;
      home.classList.remove('leaving');
      jump(0);
      related();
    }, on);

    // „Види ги сите производи“: каталогот се отвора под насловната слика и се скрола до него.
    hero.querySelector('.go').addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
      e.preventDefault();
      const id = ++leaving;
      history.pushState(null, '', '#site');
      shop.draw();
      home.hidden = false;
      home.classList.add('leaving');
      lenis.resize();
      lenis.scrollTo(under($('list')), {
        duration: 1.1, lock: true, force: true,
        easing: t => 1 - Math.pow(1 - t, 4),
        onComplete: () => {
          if (id !== leaving) return;
          home.hidden = true;
          home.classList.remove('leaving');
          jump(document.querySelector('.strip').offsetHeight); // истата положба, без насловната над неа
          ScrollTrigger.refresh();
        },
      });
    }, on);

    return () => {
      off.abort();
      [resized, counted, opened, ...watched].forEach(o => o.disconnect());
      clearTimeout(timer);
      triggers.forEach(list => list.forEach(t => t.kill()));
      gsap.ticker.remove(raf);
      lenis.destroy();
      if (home.classList.contains('leaving')) { home.classList.remove('leaving'); shop.draw(); }
      shop.scrollTo = nativeScrollTo;
      const moved = document.querySelectorAll('.card, #rooms > *, #quote > *, .hero div > *, .fr img, #open b');
      gsap.killTweensOf(moved);
      gsap.set(moved, { clearProps: 'opacity,transform' });
    };
  });
  ready();
})();
