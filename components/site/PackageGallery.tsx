'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { imageSrc } from '@/lib/drive';

/** প্যাকেজের ছবির গ্যালারি: বড় ছবি + নিচে থাম্বনেইল; চাপলে পূর্ণ পর্দায় (আগে/পরে, জুম, সোয়াইপ) */
export default function PackageGallery({ images, title }: { images: string[]; title: string }) {
  const [i, setI] = useState(0);
  const [full, setFull] = useState(false);
  const [zoom, setZoom] = useState(false);
  const touch = useRef<number | null>(null);
  const n = images.length;

  const go = useCallback((d: number) => { setZoom(false); setI((x) => (x + d + n) % n); }, [n]);

  useEffect(() => {
    if (!full) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFull(false);
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    document.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', k);
      document.body.style.overflow = '';
    };
  }, [full, go]);

  if (n === 0) {
    return <div className="pg-main pg-empty"><span className="thumb-ph">{title.charAt(0)}</span></div>;
  }

  const swipe = {
    onTouchStart: (e: React.TouchEvent) => { touch.current = e.touches[0].clientX; },
    onTouchEnd: (e: React.TouchEvent) => {
      if (touch.current == null || zoom) return;
      const dx = e.changedTouches[0].clientX - touch.current;
      if (Math.abs(dx) > 45) go(dx < 0 ? 1 : -1);
      touch.current = null;
    },
  };

  return (
    <div className="pg">
      <div className="pg-main" {...swipe}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imageSrc(images[i], 1400)} alt={title} referrerPolicy="no-referrer" onClick={() => setFull(true)} />
        <button type="button" className="pg-expand" onClick={() => setFull(true)} aria-label="বড় করে দেখুন">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
        </button>
        {n > 1 && (
          <>
            <button type="button" className="pg-arrow l" onClick={() => go(-1)} aria-label="আগের">‹</button>
            <button type="button" className="pg-arrow r" onClick={() => go(1)} aria-label="পরের">›</button>
            <span className="pg-count">{i + 1} / {n}</span>
          </>
        )}
      </div>
      {n > 1 && (
        <div className="pg-thumbs">
          {images.map((u, k) => (
            <button type="button" key={u + k} className={k === i ? 'on' : ''} onClick={() => { setZoom(false); setI(k); }} aria-label={`ছবি ${k + 1}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imageSrc(u, 240)} alt="" loading="lazy" referrerPolicy="no-referrer" />
            </button>
          ))}
        </div>
      )}

      {full && (
        <div className="pg-lightbox" role="dialog" aria-modal="true" onClick={() => setFull(false)}>
          <div className="pg-lb-top" onClick={(e) => e.stopPropagation()}>
            <span>{title}{n > 1 && ` · ${i + 1}/${n}`}</span>
            <span className="d-flex gap-2">
              <button type="button" onClick={() => setZoom((z) => !z)}>{zoom ? '− ছোট' : '+ জুম'}</button>
              <button type="button" onClick={() => setFull(false)} aria-label="বন্ধ">✕</button>
            </span>
          </div>
          <div className={`pg-lb-stage ${zoom ? 'zoom' : ''}`} {...swipe} onClick={(e) => { e.stopPropagation(); setZoom((z) => !z); }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageSrc(images[i], 2400)} alt={title} referrerPolicy="no-referrer" />
          </div>
          {n > 1 && (
            <>
              <button type="button" className="pg-lb-arrow l" onClick={(e) => { e.stopPropagation(); go(-1); }} aria-label="আগের">‹</button>
              <button type="button" className="pg-lb-arrow r" onClick={(e) => { e.stopPropagation(); go(1); }} aria-label="পরের">›</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
