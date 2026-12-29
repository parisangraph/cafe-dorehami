import { useState } from 'react';
import { Coffee } from 'lucide-react';
import { resolveCafeImage, type ImageKey } from '../data/images';

interface CafeImageProps {
  src?: string | null;
  fallbackKey?: ImageKey;
  alt: string;
  className?: string;
  objectPosition?: string;
}

export function CafeImage({
  src,
  fallbackKey = 'hot_coffee',
  alt,
  className = '',
  objectPosition,
}: CafeImageProps) {
  const [failed, setFailed] = useState(false);
  const resolved = resolveCafeImage(src, fallbackKey);

  if (failed || !resolved) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-[var(--bg-surface)] text-[var(--text-muted)] ${className}`}
      >
        <Coffee className="w-8 h-8 opacity-60 mb-2" strokeWidth={1.5} />
        <span className="text-xs font-medium px-3 text-center truncate max-w-full">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      style={objectPosition ? { objectPosition } : undefined}
      className={`object-cover ${className}`}
    />
  );
}
