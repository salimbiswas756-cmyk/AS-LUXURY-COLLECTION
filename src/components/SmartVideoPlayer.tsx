import React from 'react';
import { resolveVideoSource } from '../utils/mediaUtils';

interface SmartVideoPlayerProps {
  url?: string;
  title?: string;
  className?: string;
  autoPlayMuted?: boolean;
  controls?: boolean;
  poster?: string;
}

export const SmartVideoPlayer: React.FC<SmartVideoPlayerProps> = ({
  url,
  title = 'Showcase video',
  className = '',
  autoPlayMuted = false,
  controls = true,
  poster,
}) => {
  const resolved = resolveVideoSource(url);
  if (!resolved) return null;

  if (resolved.kind === 'native') {
    return (
      <video
        src={resolved.src}
        poster={poster}
        controls={controls}
        autoPlay={autoPlayMuted}
        muted={autoPlayMuted}
        loop={autoPlayMuted}
        playsInline
        className={`w-full h-full object-cover bg-black ${className}`}
      />
    );
  }

  return (
    <iframe
      src={resolved.src}
      title={title}
      className={`w-full h-full bg-black border-0 ${className}`}
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      allowFullScreen
    />
  );
};
