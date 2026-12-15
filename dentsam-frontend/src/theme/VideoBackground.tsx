import { useEffect, useRef } from 'react';

const BACKGROUND_PLAYBACK_RATE = 0.6;

/**
 * Fixed, full-page looping video behind every screen.
 * Pauses cleanly when tab is hidden or prefers-reduced-motion is active.
 */
export default function VideoBackground() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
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
  }, []);

  return (
    <div className="glass-video" aria-hidden="true">
      <video ref={videoRef} autoPlay loop muted playsInline preload="metadata" poster="">
        <source src="/hero.mp4?v=4x" type="video/mp4" />
      </video>
      <div className="glass-video__shade" />
    </div>
  );
}
