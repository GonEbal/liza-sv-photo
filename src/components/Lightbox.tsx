import { useEffect, useRef, useState, type TouchEvent } from 'react';
import { trackEvent } from '../lib/analytics';
import type { ImageSource } from '../lib/types';

const gallerySizes = '(max-width: 480px) calc(100vw - 32px), (max-width: 760px) 50vw, (max-width: 1328px) 33vw, 416px';

interface Photo { image:ImageSource; alt:string; caption?:string }
export default function Lightbox({ photos, slug }:{photos:Photo[];slug:string}) {
  const [index,setIndex] = useState<number|null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement|null>(null);
  const touchStartRef = useRef<{x:number;y:number}|null>(null);

  useEffect(() => {
    if (index === null) {
      previousFocusRef.current?.focus();
      previousFocusRef.current = null;
      return;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const key=(event:KeyboardEvent)=>{
      if (event.key === 'Escape') setIndex(null);
      if (event.key === 'ArrowLeft') setIndex(value => value===null?null:(value+photos.length-1)%photos.length);
      if (event.key === 'ArrowRight') setIndex(value => value===null?null:(value+1)%photos.length);
      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled])');
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener('keydown',key);
    return()=>{
      document.removeEventListener('keydown',key);
      document.body.style.overflow = previousOverflow;
    };
  },[index,photos.length]);

  const openPhoto = (photoIndex:number) => {
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    trackEvent({ name: 'photo_expanded', props: { slug, index: photoIndex } });
    setIndex(photoIndex);
  };

  const closePhoto = () => setIndex(null);
  const step = (delta:number) => setIndex(value => value===null?null:(value+delta+photos.length)%photos.length);
  const handleTouchEnd = (event:TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;
    const touch = event.changedTouches[0];
    const deltaX = touch.clientX - start.x;
    const deltaY = touch.clientY - start.y;
    if (Math.abs(deltaX) > 50 && Math.abs(deltaX) > Math.abs(deltaY)) step(deltaX < 0 ? 1 : -1);
  };

  return <>
    <div className="photo-grid">{photos.map((photo,i)=><button className="photo-item" onClick={()=>openPhoto(i)} key={i} aria-label={`Open ${photo.alt}`}><img src={photo.image.src} srcSet={photo.image.srcSet} sizes={gallerySizes} width={photo.image.width} height={photo.image.height} alt={photo.alt} loading="lazy" decoding="async" />{photo.caption&&<span>{photo.caption}</span>}</button>)}</div>
    {index!==null&&<div
      className="lightbox"
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={photos[index].alt}
      onClick={event=>{if(event.target===event.currentTarget)closePhoto()}}
      onTouchStart={event=>{const touch=event.touches[0];touchStartRef.current={x:touch.clientX,y:touch.clientY}}}
      onTouchEnd={handleTouchEnd}
    >
      <button className="lightbox-close" ref={closeRef} aria-label="Close" onClick={closePhoto}>Close</button>
      {photos.length > 1 && <button className="lightbox-prev" aria-label="Previous photo" onClick={()=>step(-1)}>←</button>}
      <img src={photos[index].image.src} srcSet={photos[index].image.srcSet} sizes="90vw" width={photos[index].image.width} height={photos[index].image.height} alt={photos[index].alt} />
      {photos.length > 1 && <button className="lightbox-next" aria-label="Next photo" onClick={()=>step(1)}>→</button>}
    </div>}
  </>;
}
