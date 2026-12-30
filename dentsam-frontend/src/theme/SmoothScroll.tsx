import { useEffect } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { observeDisplayRefreshRate } from '../lib/displayRefresh';

/**
 * Lenis inertia scrolling synced to GSAP's uncapped display VSync ticker
 * (adapts automatically to 60Hz, 90Hz, 120Hz, 144Hz, 240Hz panels).
 */
export default function SmoothScroll() {
  useEffect(() => {
    const stopRefreshObserver = observeDisplayRefreshRate();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return () => {
        stopRefreshObserver();
      };
    }

    gsap.registerPlugin(ScrollTrigger);
    gsap.ticker.fps(-1);
    gsap.ticker.lagSmoothing(0);

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.35,
      prevent: (node: HTMLElement) =>
        Boolean(node.closest('[data-lenis-prevent], .studio-viewport, .ed-modal, .ed-chat-window, .ed-chat-body')),
    });
    lenis.on('scroll', ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);

    return () => {
      stopRefreshObserver();
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);
  return null;
}
