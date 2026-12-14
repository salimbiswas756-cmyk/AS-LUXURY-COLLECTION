import React, { useEffect, useState } from 'react';
import { Gem } from 'lucide-react';

interface ProductVisualProps {
  src?: string;
  artworkType?: 'silk_foulard';
  alt: string;
  category: string;
  className?: string;
}

export const ProductVisual: React.FC<ProductVisualProps> = ({
  src,
  artworkType,
  alt,
  category,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [src]);

  if (!src && artworkType === 'silk_foulard') {
    return (
      <div
        className={`w-full h-full bg-[#EFEAE1] flex items-center justify-center p-6 select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg
          viewBox="0 0 400 300"
          className="w-full h-full max-w-[320px] max-h-[240px] drop-shadow-sm"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Silk Scarf Outer Border */}
          <rect
            x="40"
            y="18"
            width="320"
            height="264"
            fill="#FAF8F5"
            stroke="#1C1917"
            strokeWidth="2.5"
          />
          <rect
            x="52"
            y="30"
            width="296"
            height="240"
            fill="none"
            stroke="#8A6D3B"
            strokeWidth="1.2"
          />
          <rect
            x="64"
            y="42"
            width="272"
            height="216"
            fill="#F5F1EA"
            stroke="#1C1917"
            strokeWidth="0.75"
          />
          {/* Corner Botanical & Geometric Motifs */}
          <path d="M64 78 L100 42 M300 42 L336 78 M64 222 L100 258 M300 258 L336 222" stroke="#8A6D3B" strokeWidth="1" />
          <circle cx="82" cy="60" r="4" fill="#1C1917" />
          <circle cx="318" cy="60" r="4" fill="#1C1917" />
          <circle cx="82" cy="240" r="4" fill="#1C1917" />
          <circle cx="318" cy="240" r="4" fill="#1C1917" />
          {/* Central Architectural Medallion */}
          <circle cx="200" cy="150" r="76" fill="#FAF8F5" stroke="#1C1917" strokeWidth="1.5" />
          <circle cx="200" cy="150" r="64" fill="none" stroke="#8A6D3B" strokeWidth="1" strokeDasharray="3 3" />
          <polygon
            points="200,92 258,150 200,208 142,150"
            fill="none"
            stroke="#1C1917"
            strokeWidth="1.2"
          />
          <rect
            x="166"
            y="116"
            width="68"
            height="68"
            fill="none"
            stroke="#8A6D3B"
            strokeWidth="1"
          />
          <text
            x="200"
            y="156"
            textAnchor="middle"
            fill="#1C1917"
            fontFamily="Cormorant Garamond, Georgia, serif"
            fontSize="24"
            fontWeight="600"
            letterSpacing="4"
          >
            AS
          </text>
          <text
            x="200"
            y="174"
            textAnchor="middle"
            fill="#8A6D3B"
            fontFamily="DM Sans, sans-serif"
            fontSize="7"
            letterSpacing="2.5"
          >
            ATELIER
          </text>
        </svg>
      </div>
    );
  }

  if (!src || imgError) {
    return (
      <div
        className={`w-full h-full bg-gradient-to-br from-[#F2EFE9] to-[#E6E1D8] flex flex-col items-center justify-center p-6 text-center ${className}`}
      >
        <Gem className="w-7 h-7 text-[#8A6D3B] mb-2" aria-hidden="true" />
        <span className="text-xs uppercase tracking-widest text-[#6B655E]">{category}</span>
        <span className="font-serif text-base text-[#1C1917] mt-1">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className={`w-full h-full object-cover object-center ${className}`}
    />
  );
};
