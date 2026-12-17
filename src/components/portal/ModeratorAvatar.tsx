import React, { useState } from 'react';
import { Moderator } from '../../portal/types';

interface ModeratorAvatarProps {
  moderator?: Pick<Moderator, 'name' | 'initials' | 'avatarColor' | 'avatarUrl' | 'online'>;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showOnlineDot?: boolean;
  className?: string;
}

const SIZE_MAP: Record<NonNullable<ModeratorAvatarProps['size']>, string> = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-7 h-7 text-[11px]',
  md: 'w-9 h-9 text-xs',
  lg: 'w-11 h-11 text-sm',
};

const DOT_MAP: Record<NonNullable<ModeratorAvatarProps['size']>, string> = {
  xs: 'w-2 h-2',
  sm: 'w-2 h-2',
  md: 'w-2.5 h-2.5',
  lg: 'w-3 h-3',
};

export const ModeratorAvatar: React.FC<ModeratorAvatarProps> = ({
  moderator,
  size = 'md',
  showOnlineDot = false,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  const initials = moderator?.initials || 'AD';
  const colorVal = moderator?.avatarColor || '#EA580C';
  const isCssColor =
    colorVal.startsWith('#') || colorVal.startsWith('rgb') || colorVal.startsWith('hsl');
  const hasPhoto = Boolean(moderator?.avatarUrl) && !imgError;

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      <div
        className={`${SIZE_MAP[size]} rounded-full overflow-hidden text-white font-bold flex items-center justify-center shadow-xs border border-white/20 ${
          !hasPhoto && !isCssColor ? colorVal : ''
        }`}
        style={!hasPhoto && isCssColor ? { backgroundColor: colorVal } : undefined}
      >
        {hasPhoto ? (
          <img
            src={moderator!.avatarUrl}
            alt={moderator?.name || 'Admin'}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <span>{initials}</span>
        )}
      </div>
      {showOnlineDot && (
        <span
          className={`absolute -bottom-0.5 -right-0.5 ${DOT_MAP[size]} rounded-full border-2 border-[#111115] dark:border-slate-900 ${
            moderator?.online ? 'bg-emerald-500' : 'bg-slate-400'
          }`}
        />
      )}
    </div>
  );
};

export function resizeProfileImageFile(file: File, maxSize = 180): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        reject(new Error('Empty image data.'));
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
