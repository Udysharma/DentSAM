import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

const BACKGROUND_PLAYBACK_RATE = 0.6;

/**
 * Fixed full-page backdrop:
 * - On the landing page ('/'), plays the looping 3D hero video.
 * - On all other routes, renders a calm atmospheric clinical mesh + faint coordinate grid
 *   with zero video decoding overhead behind forms, tables, and OPG scans.
 */
export default function VideoBackground() {
  const { pathname } = useLocation();
  const isHome = pathname === '/' || pathname === '';
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!isHome) return;
    const video = videoRef.current;
    if (!video) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const applySpeed = () => {
      if (reducedMotion || document.visibilityState !== 'visible') {
        video.pause();
        return;
      }
      video.defaultPlaybackRate = BACKGROUND_PLAYBACK_RATE;
      video.playbackRate = BACKGROUND_PLAYBACK_RATE;
      if (video.paused) {
        video.play().catch(() => {});
      }
    };

    applySpeed();
    video.addEventListener('loadedmetadata', applySpeed);
    video.addEventListener('play', applySpeed);
    document.addEventListener('visibilitychange', applySpeed);

    return () => {
      video.removeEventListener('loadedmetadata', applySpeed);
      video.removeEventListener('play', applySpeed);
      document.removeEventListener('visibilitychange', applySpeed);
    };
  }, [isHome]);

  if (!isHome) {
    return (
      <div className="glass-ambient" aria-hidden="true">
        <div className="glass-ambient__mesh" />
        <div className="glass-ambient__grid" />
        <div className="glass-ambient__ring" />
      </div>
    );
  }

  return (
    <div className="glass-video" aria-hidden="true">
      <video ref={videoRef} autoPlay loop muted playsInline preload="metadata" poster="">
        <source src="/hero.mp4?v=4x" type="video/mp4" />
      </video>
      <div className="glass-video__shade" />
    </div>
  );
}
