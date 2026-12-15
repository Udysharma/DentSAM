import { useEffect, useRef } from 'react';

const BACKGROUND_PLAYBACK_RATE = 0.6;

/**
 * Fixed, full-page looping video behind every screen.
 * The app shell is transparent so the video shows through the glass panels.
 */
export default function VideoBackground() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const applySpeed = () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        video.pause();
        return;
      }
      video.defaultPlaybackRate = BACKGROUND_PLAYBACK_RATE;
      video.playbackRate = BACKGROUND_PLAYBACK_RATE;
    };

    applySpeed();
    video.addEventListener('loadedmetadata', applySpeed);
    video.addEventListener('play', applySpeed);

    return () => {
      video.removeEventListener('loadedmetadata', applySpeed);
      video.removeEventListener('play', applySpeed);
    };
  }, []);

  return (
    <div className="glass-video" aria-hidden="true">
      <video ref={videoRef} autoPlay loop muted playsInline preload="auto" poster="">
        <source src="/hero.mp4?v=4x" type="video/mp4" />
      </video>
      <div className="glass-video__shade" />
    </div>
  );
}
