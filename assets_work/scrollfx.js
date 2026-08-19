/* ------------------------------------------------------------------ *
 *  scrollfx — depth on scroll, outside React.
 *
 *  Two effects off one tick:
 *   1. parallax — panel photographs drift against the scroll inside their
 *      frames; a fixed haze behind the issues room drifts the other way
 *      (via the --sy scroll variable on :root).
 *   2. reveal   — panel sections start low and transparent, then settle
 *      as they cross into view.
 *
 *  Reveal is measured from getBoundingClientRect rather than an
 *  IntersectionObserver: one code path for both effects, and content can
 *  never be left stranded at opacity 0 if observer delivery is throttled.
 *  The tick runs on rAF with a timer fallback for the same reason.
 * ------------------------------------------------------------------ */
(function () {
  const reduce = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* direct children of a panel's scroller; the case study reveals per block */
  const REVEAL = ['.wp-scroll > *:not(.cs-body)', '.cs-body > *'];
  const PARALLAX = '.wp-photo-img';

  const root = document.documentElement;
  let rafId = 0;
  let timerId = 0;

  function tag() {
    if (reduce) return;
    REVEAL.forEach((sel) => {
      document.querySelectorAll(sel).forEach((el, i) => {
        if (el.classList.contains('rv')) return;
        el.classList.add('rv');
        el.style.setProperty('--rv-d', Math.min(i, 8) * 55 + 'ms');
      });
    });
  }

  function frame() {
    rafId = 0;
    if (timerId) { clearTimeout(timerId); timerId = 0; }
    if (reduce) return;
    const vh = window.innerHeight || 1;

    document.querySelectorAll('.rv:not(.rv-in)').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.94 && r.bottom > 0) el.classList.add('rv-in');
    });

    document.querySelectorAll(PARALLAX).forEach((el) => {
      const r = el.getBoundingClientRect();
      if (!r.height || r.bottom < -240 || r.top > vh + 240) return;
      const mid = (r.top + r.height / 2) / vh;      // 0 = top of screen, 1 = bottom
      el.style.setProperty('--px', ((mid - 0.5) * -34).toFixed(2) + 'px');
    });
  }

  /* rAF when the page is painting, a timer when it isn't */
  function tick() {
    if (rafId || timerId) return;
    rafId = requestAnimationFrame(frame);
    timerId = setTimeout(() => {
      timerId = 0;
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      frame();
    }, 120);
  }

  /* scroll doesn't bubble — catch it on the way down, from any scroller */
  document.addEventListener('scroll', (e) => {
    const t = e.target === document ? root : e.target;
    if (t && typeof t.scrollTop === 'number') root.style.setProperty('--sy', t.scrollTop);
    tick();
  }, true);
  window.addEventListener('resize', tick);

  function boot() {
    tag();
    tick();
    /* panels mount and unmount as React swaps issues — re-tag as they land */
    new MutationObserver(() => { tag(); tick(); })
      .observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
