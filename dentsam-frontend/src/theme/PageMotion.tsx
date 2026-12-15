import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const CARD_SELECTOR =
  '.project-card, .ed-card, .ws-card, .app-card, .guestbook-note, .skeleton-card, .timeline-card';

/**
 * Full-site Glass Studio motion orchestrator (runs on every route change):
 *  - Subtle luminous optical route sweep + stage reveal
 *  - Dramatic masked serif headline entrances on Hero & all inner Page Intros
 *  - Split-panel entrances for Auth, Onboarding, Studio & Workspace views
 *  - Scroll-triggered section headings + staggered card grid ripples (ScrollTrigger.batch)
 *  - Subtle scroll depth parallax on Hero telemetry cards (desktop)
 *  - Respects prefers-reduced-motion cleanly
 */
export default function PageMotion() {
  const { pathname } = useLocation();
  const sweepRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);

    const animatedNodes = new WeakSet<Element>();
    let ctx: gsap.Context | undefined;
    let observer: MutationObserver | undefined;
    let obsTimer: number | undefined;

    const rafId = requestAnimationFrame(() => {
      ctx = gsap.context(() => {
        // 1. Optical top sweep + soft stage reveal on route entry
        if (sweepRef.current) {
          gsap.fromTo(
            sweepRef.current,
            { scaleX: 0, opacity: 0.95, transformOrigin: '0% 50%' },
            {
              scaleX: 1,
              opacity: 0,
              duration: 0.72,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            }
          );
        }

        const routeStage = document.querySelector<HTMLElement>('#main > div:first-child');
        if (routeStage) {
          gsap.fromTo(
            routeStage,
            { opacity: 0, y: 14 },
            {
              opacity: 1,
              y: 0,
              duration: 0.48,
              ease: 'power2.out',
              clearProps: 'transform,opacity',
            }
          );
        }

        // 2. Home Hero choreography + desktop scroll depth parallax
        const heroTitle = document.querySelector<HTMLElement>('.hero h1');
        if (heroTitle) {
          gsap.fromTo(
            '.hero-index',
            { opacity: 0, y: -12 },
            { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out', delay: 0.04, clearProps: 'transform,opacity' }
          );
          gsap.fromTo(
            heroTitle,
            { clipPath: 'inset(0 0 100% 0)', y: 68, opacity: 0 },
            {
              clipPath: 'inset(0 0 -10% 0)',
              y: 0,
              opacity: 1,
              duration: 1.05,
              ease: 'power4.out',
              delay: 0.06,
              clearProps: 'transform,opacity,clipPath',
            }
          );
          gsap.fromTo(
            '.hero .kicker, .hero-bottom > div > p, .hero-actions > *, .round-link, .hero-signature',
            { opacity: 0, y: 24, scale: 0.97 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.72,
              stagger: 0.08,
              ease: 'power3.out',
              delay: 0.2,
              clearProps: 'transform,opacity',
            }
          );
          gsap.fromTo(
            '.hero-glass',
            { opacity: 0, x: 34, y: 18, scale: 0.95 },
            {
              opacity: 1,
              x: 0,
              y: 0,
              scale: 1,
              duration: 0.8,
              stagger: 0.12,
              ease: 'power3.out',
              delay: 0.28,
              clearProps: 'transform,opacity',
            }
          );

          if (window.matchMedia('(min-width: 1081px)').matches) {
            const heroEl = document.querySelector<HTMLElement>('.hero');
            if (heroEl) {
              gsap.to('.hero-copy', {
                y: -36,
                ease: 'none',
                scrollTrigger: { trigger: heroEl, start: 'top top', end: 'bottom top', scrub: 0.65 },
              });
              gsap.to('.hero-glass--a', {
                y: -70,
                ease: 'none',
                scrollTrigger: { trigger: heroEl, start: 'top top', end: 'bottom top', scrub: 0.7 },
              });
              gsap.to('.hero-glass--b', {
                y: -48,
                ease: 'none',
                scrollTrigger: { trigger: heroEl, start: 'top top', end: 'bottom top', scrub: 0.7 },
              });
              gsap.to('.hero-glass--c', {
                y: -92,
                ease: 'none',
                scrollTrigger: { trigger: heroEl, start: 'top top', end: 'bottom top', scrub: 0.7 },
              });
            }
          }
        }

        // 3. Inner page headings (.page-intro) across About, Patients, Cost, Compare, Upload, Feedback, Profile
        gsap.utils.toArray<HTMLElement>('.page-intro').forEach((intro) => {
          const eyebrow = intro.querySelectorAll('.section-number');
          const h1 = intro.querySelectorAll('h1');
          const rest = intro.querySelectorAll(
            '.page-intro__lead, .history-stats > *, .ed-btn, .ed-card'
          );
          if (eyebrow.length) {
            gsap.fromTo(
              eyebrow,
              { opacity: 0, x: -16 },
              { opacity: 1, x: 0, duration: 0.55, ease: 'power3.out', clearProps: 'transform,opacity' }
            );
          }
          if (h1.length) {
            gsap.fromTo(
              h1,
              { clipPath: 'inset(0 0 100% 0)', y: 44, opacity: 0 },
              {
                clipPath: 'inset(0 0 -14% 0)',
                y: 0,
                opacity: 1,
                duration: 0.92,
                ease: 'power4.out',
                delay: 0.05,
                clearProps: 'transform,opacity,clipPath',
              }
            );
          }
          if (rest.length) {
            rest.forEach((n) => animatedNodes.add(n));
            gsap.fromTo(
              rest,
              { opacity: 0, y: 20 },
              {
                opacity: 1,
                y: 0,
                duration: 0.65,
                stagger: 0.075,
                ease: 'power3.out',
                delay: 0.16,
                clearProps: 'transform,opacity',
              }
            );
          }
        });

        // 4. Auth / Onboarding split layouts (/Login, /Register, /ForgotPassword, /MailVerification, /PatientRegister)
        gsap.utils.toArray<HTMLElement>('.auth-aside').forEach((aside) => {
          animatedNodes.add(aside);
          gsap.fromTo(
            aside,
            { opacity: 0, x: -28, scale: 0.985 },
            {
              opacity: 1,
              x: 0,
              scale: 1,
              duration: 0.78,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            }
          );
        });

        gsap.utils.toArray<HTMLElement>('.auth-form-panel').forEach((panel) => {
          animatedNodes.add(panel);
          gsap.fromTo(
            panel,
            { opacity: 0, x: 24, y: 14 },
            {
              opacity: 1,
              x: 0,
              y: 0,
              duration: 0.75,
              ease: 'power3.out',
              delay: 0.06,
              clearProps: 'transform,opacity',
            }
          );
          const fields = panel.querySelectorAll('.form-group, .ed-btn, .oauth-btn');
          if (fields.length) {
            gsap.fromTo(
              fields,
              { opacity: 0, y: 12 },
              {
                opacity: 1,
                y: 0,
                duration: 0.5,
                stagger: 0.045,
                ease: 'power2.out',
                delay: 0.14,
                clearProps: 'transform,opacity',
              }
            );
          }
        });

        // 5. Workspace & Radiograph Studio sidebars/panels (/MainFunctions, /ImageUpload, /DisplayDetection)
        const wsSidebar = document.querySelectorAll<HTMLElement>('.ws-sidebar, .studio-rail');
        if (wsSidebar.length) {
          gsap.fromTo(
            wsSidebar,
            { opacity: 0, x: -24 },
            {
              opacity: 1,
              x: 0,
              duration: 0.72,
              stagger: 0.08,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            }
          );
        }

        const wsStats = document.querySelectorAll<HTMLElement>('.ws-mini-stat');
        if (wsStats.length) {
          gsap.fromTo(
            wsStats,
            { opacity: 0, y: 18, scale: 0.94 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.55,
              stagger: 0.065,
              ease: 'back.out(1.2)',
              delay: 0.14,
              clearProps: 'transform,opacity',
            }
          );
        }

        const studioSurfaces = document.querySelectorAll<HTMLElement>(
          '.studio-viewport-wrap, .studio-panel, .timeline-filters, .ed-alert'
        );
        if (studioSurfaces.length) {
          gsap.fromTo(
            studioSurfaces,
            { opacity: 0, y: 22, scale: 0.985 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.7,
              stagger: 0.08,
              ease: 'power3.out',
              delay: 0.1,
              clearProps: 'transform,opacity',
            }
          );
        }

        // 6. Scroll-triggered chapter headings (.section-heading outside .hero)
        gsap.utils.toArray<HTMLElement>('.section-heading').forEach((head) => {
          if (head.closest('.hero')) return;
          const eyebrow = head.querySelectorAll('.section-number');
          const h2 = head.querySelectorAll('h2, h3');
          const p = head.querySelectorAll('p:not(.section-number)');
          const tl = gsap.timeline({
            scrollTrigger: { trigger: head, start: 'top 90%', once: true },
          });
          if (eyebrow.length) {
            tl.fromTo(
              eyebrow,
              { opacity: 0, x: -16 },
              { opacity: 1, x: 0, duration: 0.45, ease: 'power3.out', clearProps: 'transform,opacity' },
              0
            );
          }
          if (h2.length) {
            tl.fromTo(
              h2,
              { clipPath: 'inset(0 0 100% 0)', y: 34, opacity: 0 },
              {
                clipPath: 'inset(0 0 -14% 0)',
                y: 0,
                opacity: 1,
                duration: 0.8,
                ease: 'power4.out',
                clearProps: 'transform,opacity,clipPath',
              },
              0.05
            );
          }
          if (p.length) {
            tl.fromTo(
              p,
              { opacity: 0, y: 16 },
              { opacity: 1, y: 0, duration: 0.55, ease: 'power3.out', clearProps: 'transform,opacity' },
              0.16
            );
          }
        });

        // 7. Batch-stagger cards & notes across all grids on scroll
        const registerBatch = (targets: HTMLElement[]) => {
          const fresh = targets.filter((el) => !animatedNodes.has(el) && !el.closest('.hero'));
          if (!fresh.length) return;
          fresh.forEach((el) => animatedNodes.add(el));
          gsap.set(fresh, { opacity: 0, y: 34, scale: 0.965 });
          ScrollTrigger.batch(fresh, {
            start: 'top 93%',
            once: true,
            onEnter: (batch) =>
              gsap.fromTo(
                batch,
                { opacity: 0, y: 34, scale: 0.965 },
                {
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  duration: 0.68,
                  stagger: 0.075,
                  ease: 'power3.out',
                  clearProps: 'transform,opacity',
                }
              ),
          });
        };

        registerBatch(gsap.utils.toArray<HTMLElement>(CARD_SELECTOR));

        // 8. Watch async-loaded cards/panels (patients list, old x-rays, cost estimates, feedback notes)
        const mainEl = document.getElementById('main');
        if (mainEl) {
          observer = new MutationObserver(() => {
            window.clearTimeout(obsTimer);
            obsTimer = window.setTimeout(() => {
              const newlyMounted = gsap.utils.toArray<HTMLElement>(CARD_SELECTOR).filter(
                (el) => !animatedNodes.has(el)
              );
              if (newlyMounted.length) {
                registerBatch(newlyMounted);
                ScrollTrigger.refresh();
              }
            }, 60);
          });
          observer.observe(mainEl, { childList: true, subtree: true });
        }

        // 9. Footer reveal
        const footer = document.querySelector<HTMLElement>('.site-footer');
        if (footer) {
          gsap.fromTo(
            footer,
            { opacity: 0, y: 24 },
            {
              opacity: 1,
              y: 0,
              duration: 0.7,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
              scrollTrigger: { trigger: footer, start: 'top 96%', once: true },
            }
          );
        }

        ScrollTrigger.refresh();
        document.fonts?.ready.then(() => ScrollTrigger.refresh());
      });
    });

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(obsTimer);
      observer?.disconnect();
      ctx?.revert();
    };
  }, [pathname]);

  return <div ref={sweepRef} className="route-sweep" aria-hidden="true" />;
}
