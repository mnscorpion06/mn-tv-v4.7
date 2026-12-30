import React, { useState } from 'react';
import { Film } from 'lucide-react';
import { MediaItem } from '../types/tv';
import { Exit8ArtworkSvg } from './AppIcons';

interface MediaArtworkProps {
  item: MediaItem;
  className?: string;
}

export const MediaArtwork: React.FC<MediaArtworkProps> = ({ item, className = 'w-full h-full object-cover' }) => {
  const [hasError, setHasError] = useState(false);

  if (item.artworkKind === 'exit8') {
    return <Exit8ArtworkSvg className="w-full h-full" />;
  }

  if (!item.image || hasError) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-dark-surface-container-high via-dark-secondary-container/40 to-dark-surface-dim flex flex-col items-center justify-center gap-2 p-4 text-center">
        <Film className="w-7 h-7 text-dark-primary" aria-hidden="true" />
        <span className="text-xs font-medium text-dark-on-surface-variant line-clamp-1">{item.title}</span>
      </div>
    );
  }

  return (
    <img
      src={item.image}
      alt={item.title}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`${className} ${item.imagePosition === 'top' ? 'object-top' : 'object-center'}`}
    />
  );
};
