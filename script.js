/* ===================================================================
   Momentoon — Interactions
   Modular, pure functions. No globals. Respects prefers-reduced-motion.
   =================================================================== */

(function () {
  'use strict';

  /* --- Helpers ---------------------------------------------------- */
  const prefersReducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

  const onReady = (fn) =>
    document.readyState !== 'loading'
      ? fn()
      : document.addEventListener('DOMContentLoaded', fn);

  /* --- Before/After Slider ---------------------------------------- */
  const initSlider = () => {
    const slider = document.querySelector('[data-slider]');
    if (!slider) return;

    const before = slider.querySelector('[data-slider-before]');
    const handle = slider.querySelector('[data-slider-handle]');
    let isDragging = false;
    let position = 50; // percentage 0–100

    const setPosition = (pct) => {
      position = clamp(pct, 0, 100);
      before.style.clipPath = `inset(0 0 0 ${position}%)`;
      handle.style.left = `${position}%`;
    };

    const updateFromPointer = (clientX) => {
      const rect = slider.getBoundingClientRect();
      const pct = ((clientX - rect.left) / rect.width) * 100;
      setPosition(pct);
    };

    // Pointer events (mouse + touch + pen)
    const onPointerDown = (e) => {
      isDragging = true;
      slider.setPointerCapture(e.pointerId);
      updateFromPointer(e.clientX);
    };

    const onPointerMove = (e) => {
      if (!isDragging) return;
      updateFromPointer(e.clientX);
    };

    const onPointerUp = (e) => {
      isDragging = false;
      try { slider.releasePointerCapture(e.pointerId); } catch (_) {}
    };

    slider.addEventListener('pointerdown', onPointerDown);
    slider.addEventListener('pointermove', onPointerMove);
    slider.addEventListener('pointerup', onPointerUp);
    slider.addEventListener('pointercancel', onPointerUp);
    slider.addEventListener('pointerleave', onPointerMove);

    // Keyboard accessibility
    handle.setAttribute('tabindex', '0');
    handle.setAttribute('role', 'slider');
    handle.setAttribute('aria-label', 'Drag to reveal before and after');
    handle.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 10 : 2;
      if (e.key === 'ArrowLeft')  { setPosition(position - step); e.preventDefault(); }
      if (e.key === 'ArrowRight') { setPosition(position + step); e.preventDefault(); }
    });

    // Gentle intro animation (if motion allowed)
    if (!prefersReducedMotion()) {
      let start = null;
      const introDuration = 1600;
      const animateIntro = (ts) => {
        if (!start) start = ts;
        const progress = clamp((ts - start) / introDuration, 0, 1);
        const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
        setPosition(30 + eased * 40); // 30% → 70%
        if (progress < 1) requestAnimationFrame(animateIntro);
      };
      requestAnimationFrame(animateIntro);
    } else {
      setPosition(50);
    }
  };

  /* --- FAQ Accordion ---------------------------------------------- */
  const initFAQ = () => {
    const items = document.querySelectorAll('[data-faq-item]');
    if (!items.length) return;

    items.forEach((item) => {
      const question = item.querySelector('[data-faq-question]');
      const answer = item.querySelector('[data-faq-answer]');
      if (!question || !answer) return;

      question.setAttribute('aria-expanded', 'false');

      const toggle = () => {
        const isOpen = item.classList.contains('is-open');
        // Close all others (single-open accordion)
        items.forEach((other) => {
          if (other !== item) {
            other.classList.remove('is-open');
            other.querySelector('[data-faq-question]').setAttribute('aria-expanded', 'false');
            other.querySelector('[data-faq-answer]').style.maxHeight = null;
          }
        });

        if (isOpen) {
          item.classList.remove('is-open');
          question.setAttribute('aria-expanded', 'false');
          answer.style.maxHeight = null;
        } else {
          item.classList.add('is-open');
          question.setAttribute('aria-expanded', 'true');
          answer.style.maxHeight = `${answer.scrollHeight}px`;
        }
      };

      question.addEventListener('click', toggle);
    });
  };

  /* --- Scroll Reveal (IntersectionObserver) ----------------------- */
  const initReveal = () => {
    const reveals = document.querySelectorAll('.reveal');
    if (!reveals.length) return;

    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      reveals.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -60px 0px' }
    );

    reveals.forEach((el) => observer.observe(el));
  };

  /* --- Nav scroll state ------------------------------------------- */
  const initNav = () => {
    const nav = document.querySelector('[data-nav]');
    if (!nav) return;

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        nav.classList.toggle('nav--scrolled', window.scrollY > 40);
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  };

  /* --- Parallax blobs (mouse) ------------------------------------- */
  const initParallax = () => {
    if (prefersReducedMotion()) return;
    const blobs = document.querySelectorAll('[data-parallax]');
    if (!blobs.length) return;

    let ticking = false;
    let mouseX = 0, mouseY = 0;

    const onMove = (e) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
      if (!ticking) {
        requestAnimationFrame(() => {
          blobs.forEach((blob, i) => {
            const depth = (i + 1) * 8;
            blob.style.setProperty('--px', `${mouseX * depth}px`);
            blob.style.setProperty('--py', `${mouseY * depth}px`);
            blob.style.transform = `translate(var(--px, 0), var(--py, 0))`;
          });
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('mousemove', onMove, { passive: true });
  };

  /* --- Contact Form ----------------------------------------------- */
  const initForm = () => {
    const form = document.querySelector('[data-form]');
    if (!form) return;

    const success = form.querySelector('[data-form-success]');
    const submitBtn = form.querySelector('[data-form-submit]');

    const handleSubmit = (e) => {
      e.preventDefault();
      // Basic validation
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      // Simulate submission (no backend in static demo)
      const originalText = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending…';

      setTimeout(() => {
        form.reset();
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
        if (success) {
          success.classList.add('is-visible');
          setTimeout(() => success.classList.remove('is-visible'), 5000);
        }
      }, 900);
    };

    form.addEventListener('submit', handleSubmit);
  };

  /* --- Smooth anchor scroll --------------------------------------- */
  const initSmoothScroll = () => {
    const links = document.querySelectorAll('a[href^="#"]');
    links.forEach((link) => {
      link.addEventListener('click', (e) => {
        const href = link.getAttribute('href');
        if (href === '#' || href.length < 2) return;
        const target = document.querySelector(href);
        if (!target) return;
        e.preventDefault();
        target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
      });
    });
  };

  /* --- Init ------------------------------------------------------- */
  onReady(() => {
    initSlider();
    initFAQ();
    initReveal();
    initNav();
    initParallax();
    initForm();
    initSmoothScroll();
  });
})();
