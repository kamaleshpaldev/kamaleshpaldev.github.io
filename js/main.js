/**
 * Minimal progressive-enhancement script for Kamalesh Pal's portfolio.
 * - Mobile navigation toggle (with Escape & link-click close)
 * - Subtle section scroll reveals (respecting prefers-reduced-motion)
 * - Active section indicator in desktop nav
 * - Accessible one-click email copy with reliable fallback
 * - Auto-updated copyright year
 */

(() => {
  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  // 1. Auto-update copyright year
  const yearEl = document.getElementById('copyright-year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // 2. Mobile menu drawer
  const menuToggle = document.querySelector('.menu-toggle');
  const mobileNav = document.getElementById('mobile-nav');

  if (menuToggle && mobileNav) {
    const closeMenu = () => {
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.setAttribute('aria-label', 'Open navigation menu');
      mobileNav.hidden = true;
    };

    const openMenu = () => {
      menuToggle.setAttribute('aria-expanded', 'true');
      menuToggle.setAttribute('aria-label', 'Close navigation menu');
      mobileNav.hidden = false;
    };

    menuToggle.addEventListener('click', () => {
      const expanded = menuToggle.getAttribute('aria-expanded') === 'true';
      if (expanded) closeMenu();
      else openMenu();
    });

    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !mobileNav.hidden) {
        closeMenu();
        menuToggle.focus();
      }
    });
  }

  // 3. Subtle section reveals (progressive enhancement; never strands content hidden)
  const revealEls = Array.from(document.querySelectorAll('.reveal'));
  if (!prefersReducedMotion && 'IntersectionObserver' in window && revealEls.length) {
    document.documentElement.classList.add('js-reveal');

    const revealIfInView = () => {
      const vh = window.innerHeight || document.documentElement.clientHeight;
      revealEls.forEach((el) => {
        if (el.classList.contains('is-visible')) return;
        const rect = el.getBoundingClientRect();
        if (rect.top <= vh + 60) {
          el.classList.add('is-visible');
        }
      });
    };

    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px 60px 0px', threshold: 0 }
    );

    revealEls.forEach((el) => revealObserver.observe(el));
    revealIfInView();
    window.addEventListener('scroll', revealIfInView, { passive: true });
    window.addEventListener('hashchange', revealIfInView);
  }

  // 4. Active navigation link tracking
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const sections = navLinks
    .map((link) => link.getAttribute('href'))
    .filter((href) => href && href.startsWith('#'))
    .map((href) => document.getElementById(href.slice(1)))
    .filter(Boolean);

  if (sections.length) {
    const updateActiveNav = () => {
      if (window.scrollY < 140) {
        navLinks.forEach((link) => {
          link.classList.remove('is-active');
          link.removeAttribute('aria-current');
        });
        return;
      }

      const marker = window.scrollY + 140;
      let activeId = '';
      for (const section of sections) {
        if (section.offsetTop <= marker) {
          activeId = section.id;
        }
      }

      navLinks.forEach((link) => {
        const isMatch = activeId && link.getAttribute('href') === `#${activeId}`;
        link.classList.toggle('is-active', Boolean(isMatch));
        if (isMatch) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    };

    window.addEventListener('scroll', updateActiveNav, { passive: true });
    updateActiveNav();
  }

  // 5. Accessible copy-email button with reliable fallback
  const copyBtn = document.querySelector('[data-copy-email]');
  const copyStatus = document.getElementById('copy-status');

  if (copyBtn) {
    const labelEl = copyBtn.querySelector('.copy-btn-text');
    let resetTimer;

    const copyText = async (text) => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        try {
          await navigator.clipboard.writeText(text);
          return true;
        } catch {
          // Fall through to execCommand fallback
        }
      }

      const temp = document.createElement('textarea');
      temp.value = text;
      temp.setAttribute('readonly', '');
      temp.style.position = 'fixed';
      temp.style.opacity = '0';
      document.body.appendChild(temp);
      temp.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(temp);
      return copied;
    };

    copyBtn.addEventListener('click', async () => {
      const email = copyBtn.getAttribute('data-copy-email') || '';
      if (!email) return;

      const ok = await copyText(email);
      if (ok) {
        if (labelEl) labelEl.textContent = 'Copied';
        if (copyStatus) copyStatus.textContent = `Copied ${email} to clipboard.`;

        clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          if (labelEl) labelEl.textContent = 'Copy';
          if (copyStatus) copyStatus.textContent = '';
        }, 2200);
      } else if (copyStatus) {
        copyStatus.textContent = `Could not copy automatically. Email is ${email}.`;
      }
    });
  }
})();
