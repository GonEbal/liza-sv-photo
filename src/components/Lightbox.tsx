import { useEffect, useRef, useState } from 'react';

interface Photo { image:string; alt:string; caption?:string }
export default function Lightbox({ photos, slug }:{photos:Photo[];slug:string}) {
  const [index,setIndex] = useState<number|null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (index === null) return;
    closeRef.current?.focus();
    const key=(event:KeyboardEvent)=>{ if(event.key==='Escape') setIndex(null); if(event.key==='ArrowLeft') setIndex(value => value===null?null:(value+photos.length-1)%photos.length); if(event.key==='ArrowRight') setIndex(value => value===null?null:(value+1)%photos.length); };
    document.addEventListener('keydown',key); return()=>document.removeEventListener('keydown',key);
  },[index,photos.length]);
  return <>
    <div className="photo-grid">{photos.map((photo,i)=><button className={photo.layoutHint==='full'?'photo-full':'photo-pair'} onClick={()=>setIndex(i)} key={i} aria-label={`Open ${photo.alt}`}><img src={photo.image} alt={photo.alt} loading="lazy" />{photo.caption&&<span>{photo.caption}</span>}</button>)}</div>
    {index!==null&&<div className="lightbox" role="dialog" aria-modal="true" aria-label={photos[index].alt} onClick={()=>setIndex(null)}>
      <button className="lightbox-close" ref={closeRef} aria-label="Close" onClick={()=>setIndex(null)}>Close</button>
      <button className="lightbox-prev" aria-label="Previous photo" onClick={(event)=>{event.stopPropagation();setIndex((index+photos.length-1)%photos.length)}}>←</button>
      <img src={photos[index].image} alt={photos[index].alt} onClick={(event)=>event.stopPropagation()} />
      <button className="lightbox-next" aria-label="Next photo" onClick={(event)=>{event.stopPropagation();setIndex((index+1)%photos.length)}}>→</button>
    </div>}
  </>;
}
