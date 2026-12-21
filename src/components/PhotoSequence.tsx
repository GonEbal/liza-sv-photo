import { useEffect, useState } from 'react';
import type { ImageSource } from '../lib/types';

export default function PhotoSequence({ images, label, className = '' }: { images: ImageSource[]; label: string; className?: string }) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (images.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      setActiveIndex(index => (index + 1) % images.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [images.length]);

  return (
    <div className={`photo-sequence ${className}`} role="img" aria-label={label}>
      {images.map((image, index) => (
        <img
          className={`photo-sequence__image${index === activeIndex ? ' is-active' : ''}`}
          key={`${image.src}-${index}`}
          src={image.src}
          srcSet={image.srcSet}
          sizes={image.sizes}
          width={image.width}
          height={image.height}
          alt=""
          aria-hidden="true"
          loading={index === 0 ? 'eager' : 'lazy'}
          decoding="async"
        />
      ))}
    </div>
  );
}
