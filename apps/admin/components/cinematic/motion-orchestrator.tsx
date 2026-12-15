'use client';

import { useEffect, useRef } from 'react';

export default function MotionOrchestrator() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return;

    let ctx: { revert: () => void } | undefined;
    let cancelled = false;

    (async () => {
      const gsapMod = await import('gsap');
      const stMod = await import('gsap/ScrollTrigger');
      if (cancelled) return;
      const gsap = gsapMod.gsap || gsapMod.default;
      const ScrollTrigger = stMod.ScrollTrigger || stMod.default;
      gsap.registerPlugin(ScrollTrigger);

      ctx = gsap.context(() => {
        gsap.from('.hero-copy .eyebrow', { y: 20, opacity: 0, duration: 0.9, ease: 'power3.out', delay: 0.1 });
        gsap.from('.hero-copy h1', { y: 40, opacity: 0, duration: 1.1, ease: 'power3.out', delay: 0.2 });
        gsap.from('.hero-copy .hero-intro, .hero-copy .hero-description', {
          y: 24, opacity: 0, duration: 0.9, stagger: 0.12, ease: 'power3.out', delay: 0.45,
        });
        gsap.from('.hero-copy .hero-actions', { y: 20, opacity: 0, duration: 0.9, ease: 'power3.out', delay: 0.7 });
        gsap.from('.hero-copy .hero-footnote span, .hero-copy .hero-footnote strong', {
          y: 14, opacity: 0, duration: 0.7, stagger: 0.05, ease: 'power2.out', delay: 0.9,
        });

        gsap.from('.flow-plate', { y: 30, opacity: 0, duration: 1.2, ease: 'power3.out', delay: 0.35 });
        gsap.to('.slip-input', { y: -10, rotation: -9.5, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
        gsap.to('.slip-output', { y: 8, rotation: 6.5, duration: 3.8, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 0.3 });
        gsap.to('.flow-seal', { y: -6, duration: 2.8, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 0.2 });

        gsap.utils.toArray<HTMLElement>('.section-heading, .story-copy, .onboarding > div, .closing-inner').forEach((el) => {
          gsap.from(el, {
            scrollTrigger: { trigger: el, start: 'top 82%', once: true },
            y: 36, opacity: 0, duration: 1, ease: 'power3.out',
          });
        });

        gsap.from('.capability', {
          scrollTrigger: { trigger: '.capability-grid', start: 'top 78%', once: true },
          y: 34, opacity: 0, duration: 0.9, stagger: 0.12, ease: 'power3.out',
        });

        gsap.from('.steps li', {
          scrollTrigger: { trigger: '.steps', start: 'top 80%', once: true },
          x: 30, opacity: 0, duration: 0.8, stagger: 0.14, ease: 'power3.out',
        });

        gsap.from('.principles span', {
          scrollTrigger: { trigger: '.principles', start: 'top 88%', once: true },
          y: 16, opacity: 0, duration: 0.7, stagger: 0.06, ease: 'power2.out',
        });

        gsap.to('.closing-word', {
          scrollTrigger: { trigger: '.closing', start: 'top bottom', end: 'bottom top', scrub: 1 },
          yPercent: -18, ease: 'none',
        });

        const plate = document.querySelector('.flow-plate');
        if (plate) {
          gsap.to(plate, {
            scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 1 },
            y: 50, ease: 'none',
          });
        }
      }, root);
    })();

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, []);

  return <div ref={rootRef} className="motion-orchestrator" aria-hidden="true" />;
}
