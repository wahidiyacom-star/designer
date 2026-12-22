'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { imageSrc } from '@/lib/drive';

type B = { img: string; mobile: string; link: string; alt: string };

/** হোমপেজের ব্যানার স্লাইডার — কম্পিউটারে ৩:১, মোবাইলে ৪:৩ (আলাদা ছবি থাকলে) */
export default function HeroSlider({ banners }: { banners: B[] }) {
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  const touch = useRef<number | null>(null);
  const n = banners.length;
  const go = useCallback((d: number) => setI((x) => (x + d + n) % n), [n]);

  useEffect(() => {
    if (n < 2 || hold) return;
    const t = setInterval(() => go(1), 5000);
    return () => clearInterval(t);
  }, [n, hold, go]);

  return (
    <div
      className="hero-slider"
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; setHold(true); }}
      onTouchEnd={(e) => {
        setHold(false);
        if (touch.current == null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        touch.current = null;
      }}
    >
      <div className="hs-track" style={{ transform: `translateX(-${i * 100}%)` }}>
        {banners.map((b, k) => {
          const pic = (
            <picture>
              {b.mobile && <source media="(max-width: 767px)" srcSet={imageSrc(b.mobile, 1200)} />}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imageSrc(b.img, 2000)} alt={b.alt || 'ব্যানার'} loading={k === 0 ? 'eager' : 'lazy'} fetchPriority={k === 0 ? 'high' : 'auto'} referrerPolicy="no-referrer" className={b.mobile ? 'has-m' : ''} />
            </picture>
          );
          return (
            <div className="hs-slide" key={k} aria-hidden={k !== i}>
              {b.link ? (b.link.startsWith('/') ? <Link href={b.link}>{pic}</Link> : <a href={b.link} target="_blank" rel="noreferrer">{pic}</a>) : pic}
            </div>
          );
        })}
      </div>
      {n > 1 && (
        <>
          <button type="button" className="hs-arrow l" onClick={() => go(-1)} aria-label="আগের">‹</button>
          <button type="button" className="hs-arrow r" onClick={() => go(1)} aria-label="পরের">›</button>
          <div className="hs-dots">
            {banners.map((_, k) => (
              <button type="button" key={k} className={k === i ? 'on' : ''} onClick={() => setI(k)} aria-label={`ব্যানার ${k + 1}`} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
