/* ═══════════════════════════════════════════════
   YGGR Compute — Interactive Bits
   ═══════════════════════════════════════════════ */

// ── Header scroll effect ─────────────────────
const header = document.querySelector('[data-header]');
const updateHeader = () => {
  header.classList.toggle('is-scrolled', window.scrollY > 24);
};
updateHeader();
window.addEventListener('scroll', updateHeader, { passive: true });

// ── Smooth scroll for anchor links (skip bare "#" placeholders) ──
document.querySelectorAll('a[href^="#"]').forEach(link => {
  const href = link.getAttribute('href');
  if (href.length <= 1) return;
  link.addEventListener('click', (event) => {
    const target = document.querySelector(href);
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});

// ── Theme toggle (dark / light, persisted) ───
const THEME_KEY = 'yggr-theme';
const root = document.documentElement;
const themeToggle = document.querySelector('[data-theme-toggle]');

try {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'light' || saved === 'dark') root.setAttribute('data-theme', saved);
} catch (e) {}

if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
  });
}

// ── Mobile menu toggle ───────────────────────
const navToggle = document.querySelector('[data-nav-toggle]');
const mobileMenu = document.querySelector('[data-mobile-menu]');
if (navToggle && mobileMenu) {
  const setMenu = (open) => {
    navToggle.classList.toggle('is-open', open);
    mobileMenu.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  navToggle.addEventListener('click', () => setMenu(!mobileMenu.classList.contains('is-open')));
  mobileMenu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
}

// ── Pricing plan selection ───────────────────
const plansContainer = document.querySelector('[data-plans]');
if (plansContainer) {
  plansContainer.querySelectorAll('.plan-card[data-plan]').forEach(card => {
    card.addEventListener('click', () => {
      plansContainer.querySelectorAll('.plan-card[data-plan]').forEach(c => c.classList.remove('is-selected'));
      card.classList.add('is-selected');
    });
  });
}
