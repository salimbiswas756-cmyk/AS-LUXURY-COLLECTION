import React, { useEffect, useState } from 'react';
import { getVideoObjectUrlFromIdb, resolveVideoSource } from '../utils/mediaUtils';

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
  const [idbBlobUrl, setIdbBlobUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    if (resolved?.kind === 'idb') {
      void getVideoObjectUrlFromIdb(resolved.src).then((objUrl) => {
        if (!active) {
          if (objUrl) URL.revokeObjectURL(objUrl);
          return;
        }
        createdUrl = objUrl;
        setIdbBlobUrl(objUrl);
      });
    } else {
      setIdbBlobUrl(null);
    }

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [resolved?.kind, resolved?.src]);

  if (!resolved) return null;

  if (resolved.kind === 'idb') {
    if (!idbBlobUrl) {
      return (
        <div
          className={`w-full h-full bg-black flex items-center justify-center text-xs text-stone-300 ${className}`}
        >
          Loading video...
        </div>
      );
    }
    return (
      <video
        src={idbBlobUrl}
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
