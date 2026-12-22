import { useEffect, useState } from 'react';
import type { ImageSource } from '../lib/types';

export default function PhotoSequence({ images, label, className = '', sizes }: { images: ImageSource[]; label: string; className?: string; sizes?: string }) {
  const [slide, setSlide] = useState<{ active: number; previous: number | null }>({ active: 0, previous: null });
  const [isPaused, setIsPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [userStartedPlayback, setUserStartedPlayback] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const shouldPlay = !isPaused && (!prefersReducedMotion || userStartedPlayback);

  useEffect(() => {
    setHydrated(true);
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setPrefersReducedMotion(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (images.length < 2 || !shouldPlay) return;
    const timer = window.setInterval(() => {
      setSlide(state => ({ active: (state.active + 1) % images.length, previous: state.active }));
    }, 5200);
    return () => window.clearInterval(timer);
  }, [images.length, shouldPlay]);

  if (images.length === 0) return null;

  const currentIndex = slide.active % images.length;
  const previousIndex = slide.previous === null ? null : slide.previous % images.length;
  const nextIndex = (currentIndex + 1) % images.length;
  const candidates = [previousIndex, currentIndex, nextIndex].filter((index): index is number => index !== null);
  const renderedSlides = candidates.filter((index, position) => candidates.indexOf(index) === position);

  return (
    <div className={`photo-sequence ${className}`} data-hydrated={hydrated ? 'true' : 'false'}>
      <div className="photo-sequence__viewport" role="img" aria-label={label}>
        {renderedSlides.map(index => {
          const image = images[index];
          return (
            <img
              className={`photo-sequence__image${index === currentIndex ? ' is-active' : ''}`}
              key={`${image.src}-${index}`}
              src={image.src}
              srcSet={image.srcSet}
              sizes={sizes ?? image.sizes}
              width={image.width}
              height={image.height}
              alt=""
              aria-hidden="true"
              loading={index === currentIndex ? 'eager' : 'lazy'}
              fetchPriority={index === 0 ? 'high' : 'auto'}
              decoding="async"
            />
          );
        })}
      </div>
      {images.length > 1 && (
        <button
          type="button"
          className="photo-sequence__control"
          aria-label={shouldPlay ? 'Pause slideshow' : 'Play slideshow'}
          onClick={() => {
            if (shouldPlay) {
              setIsPaused(true);
              setUserStartedPlayback(false);
            } else {
              setIsPaused(false);
              setUserStartedPlayback(true);
            }
          }}
        >
          {shouldPlay ? 'Pause' : 'Play'}
        </button>
      )}
    </div>
  );
}
