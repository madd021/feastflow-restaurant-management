import { useEffect, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

if (typeof window !== 'undefined' && gsap?.registerPlugin) {
  gsap.registerPlugin(ScrollTrigger);
}

export const MOTION_EASE = [0.22, 1, 0.36, 1];

export const pageVariants = {
  initial: { opacity: 0, y: 12 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.42, ease: MOTION_EASE },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: { duration: 0.22, ease: MOTION_EASE },
  },
};

export const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06, delayChildren: 0.05 },
  },
};

export const staggerItem = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.48, ease: MOTION_EASE },
  },
};

export const drawerSpring = {
  type: 'spring',
  stiffness: 340,
  damping: 32,
  mass: 0.9,
};

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function useReducedMotionPref() {
  const [reduced, setReduced] = useState(prefersReducedMotion);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e) => setReduced(e.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);

  return reduced;
}

/**
 * Smooth scrolling via Lenis synced with GSAP ticker for customer editorial portal.
 * Safely skips execution under reduced-motion or non-visual test environments.
 */
export function useLenisSmoothScroll(enabled = true) {
  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || prefersReducedMotion()) return undefined;
    if (import.meta.env?.MODE === 'test') return undefined;

    let lenis;
    let rafId;
    try {
      lenis = new Lenis({
        duration: 1.05,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });

      const raf = (time) => {
        lenis.raf(time);
        rafId = requestAnimationFrame(raf);
      };
      rafId = requestAnimationFrame(raf);
    } catch {
      return undefined;
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      lenis?.destroy?.();
    };
  }, [enabled]);
}

/**
 * Declarative GSAP ScrollTrigger reveal hook with automatic context cleanup.
 */
export function useGsapScrollReveal(containerRef, selector = '.gsap-reveal') {
  useEffect(() => {
    const el = containerRef?.current;
    if (!el || typeof window === 'undefined' || prefersReducedMotion()) return undefined;
    if (import.meta.env?.MODE === 'test') return undefined;

    const ctx = gsap.context(() => {
      const targets = gsap.utils.toArray(selector);
      if (!targets.length) return;
      gsap.fromTo(
        targets,
        { y: 26, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.65,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            once: true,
          },
        }
      );
    }, containerRef);

    return () => ctx.revert();
  }, [containerRef, selector]);
}
