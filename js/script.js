// Intentionally minimal: this is a static, fast-loading page.
// Smooth-scroll is handled via CSS (scroll-behavior). No blocking JS on load.

document.addEventListener('DOMContentLoaded', () => {
  const root = document.documentElement;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) {
    document.querySelectorAll('.pulse span').forEach((el) => {
      el.style.animation = 'none';
      el.style.height = '50%';
      el.style.opacity = '0.6';
    });
  }

  // Theme toggle: dark is the default; a light choice is remembered per visitor.
  const toggle = document.querySelector('.theme-toggle');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const apply = (theme) => {
    const light = theme === 'light';
    if (light) root.setAttribute('data-theme', 'light');
    else root.removeAttribute('data-theme');
    if (toggle) {
      toggle.setAttribute('aria-pressed', String(light));
      toggle.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
    }
    if (themeMeta) themeMeta.setAttribute('content', light ? '#EEF2EC' : '#0F1417');
  };
  apply(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
  if (toggle) {
    toggle.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      apply(next);
      try { localStorage.setItem('theme', next); } catch (e) { /* storage unavailable: theme still applies for this visit */ }
    });
  }

  // Analytics (Umami, cookie-free): record which sections a visitor actually scrolls to,
  // once per section per page view. Waits for the Umami script; does nothing if it is blocked.
  // One event name per section ("Viewed Experience"...) so Umami funnels and goals can target each one.
  const SECTION_LABELS = {
    about: 'About', work: 'Experience', projects: 'Projects',
    skills: 'Skills', personality: 'Off-hours', contact: 'Contact',
  };
  const startSectionTracking = () => {
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const label = SECTION_LABELS[entry.target.id] || entry.target.id;
        window.umami.track('Viewed ' + label, { section: entry.target.id });
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.35 });
    document.querySelectorAll('main section[id]').forEach((el) => observer.observe(el));
  };
  let tries = 0;
  const waitForUmami = setInterval(() => {
    tries += 1;
    if (window.umami && typeof window.umami.track === 'function') {
      clearInterval(waitForUmami);
      startSectionTracking();
      // Tagged links (?utm_source=resume, linkedin, ...) also fire an event so Umami goals can count them.
      const source = (new URLSearchParams(location.search).get('utm_source') || '').trim().slice(0, 30);
      if (source) window.umami.track('Arrived from ' + source);
    } else if (tries > 30) {
      clearInterval(waitForUmami);
    }
  }, 300);
});
