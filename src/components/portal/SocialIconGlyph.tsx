import React from 'react';
import {
  Camera,
  Globe,
  MessageCircle,
  MessageSquare,
  Play,
  Send,
  Share2,
  Briefcase,
  Bookmark,
  AtSign,
} from 'lucide-react';
import { SocialPlatform } from '../../portal/types';

export const SocialIconGlyph: React.FC<{
  platform: SocialPlatform;
  customIcon?: string;
  className?: string;
}> = ({ platform, customIcon, className = 'w-4 h-4' }) => {
  const iconKey = (customIcon || platform).toLowerCase();
  if (iconKey.includes('facebook') && !iconKey.includes('messenger')) {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M13.5 9H16V6h-2.5C11.57 6 10 7.57 10 9.5V11H8v3h2v7h3v-7h2.3l.7-3H13V9.5c0-.28.22-.5.5-.5z" />
      </svg>
    );
  }
  if (iconKey.includes('messenger')) {
    return <MessageSquare className={className} aria-hidden="true" />;
  }
  if (iconKey.includes('instagram')) {
    return <Camera className={className} aria-hidden="true" />;
  }
  if (iconKey.includes('whatsapp')) {
    return <MessageCircle className={className} aria-hidden="true" />;
  }
  if (iconKey.includes('tiktok')) {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M16.5 3c.36 2.15 1.9 3.85 4 4.2v3.1c-1.46.02-2.85-.4-4-1.15v5.65a5.5 5.5 0 1 1-5.5-5.5c.34 0 .68.03 1 .1v3.18a2.5 2.5 0 1 0 1.5 2.22V3h3z" />
      </svg>
    );
  }
  if (iconKey.includes('youtube')) {
    return <Play className={className} aria-hidden="true" />;
  }
  if (iconKey.includes('linkedin')) {
    return <Briefcase className={className} aria-hidden="true" />;
  }
  if (iconKey.includes('pinterest')) {
    return <Bookmark className={className} aria-hidden="true" />;
  }
  if (iconKey.includes('telegram')) {
    return <Send className={className} aria-hidden="true" />;
  }
  if (iconKey === 'x' || iconKey.includes('twitter')) {
    return <AtSign className={className} aria-hidden="true" />;
  }
  if (iconKey.includes('share')) {
    return <Share2 className={className} aria-hidden="true" />;
  }
  return <Globe className={className} aria-hidden="true" />;
};
