'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { imageSrc } from '@/lib/drive';
import { formatMoney } from '@/lib/format';
import type { PublicService } from '@/lib/site';

/** সেবার কার্ড এক সারিতে; বেশি হলে দুই পাশে আগে/পরে বাটন, মোবাইলে আঙুলে টেনেও সরানো যায় */
export default function PackageCarousel({ services }: { services: PublicService[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ prev: false, next: false, scroll: false });

  const check = () => {
    const el = track.current;
    if (!el) return;
    setEdge({ prev: el.scrollLeft > 4, next: el.scrollLeft + el.clientWidth < el.scrollWidth - 4, scroll: el.scrollWidth > el.clientWidth + 4 });
  };
  useEffect(() => {
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const go = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>('.pkg-card');
    const step = card ? card.offsetWidth + 18 : el.clientWidth;
    const per = Math.max(1, Math.floor((el.clientWidth + 18) / step));
    el.scrollBy({ left: dir * step * per, behavior: 'smooth' });
  };

  return (
    <div className="pkg-carousel">
      {edge.scroll && (
        <button type="button" className="pkg-nav prev" disabled={!edge.prev} onClick={() => go(-1)} aria-label="আগের">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
        </button>
      )}
      <div className="pkg-track" ref={track} onScroll={check}>
        {services.map((sv) => (
          <div className="pkg-card" key={sv.id}>
            <Link href={`/package/${sv.id}`} className="thumb position-relative">
              {sv.compareRate > sv.rate && sv.rate > 0 && <span className="pkg-off">{Math.round(((sv.compareRate - sv.rate) / sv.compareRate) * 100)}% ছাড়</span>}
              {imageSrc(sv.imageUrl) ? (
                <>
                  {/* ছবি যে মাপেরই হোক পুরোটা দেখায়; পেছনে একই ছবির ঝাপসা রূপ ফাঁকা জায়গা ভরায় */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="thumb-bg" src={imageSrc(sv.imageUrl, 200)} alt="" aria-hidden loading="lazy" referrerPolicy="no-referrer" />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="thumb-fg" src={imageSrc(sv.imageUrl, 700)} alt={sv.name} loading="lazy" referrerPolicy="no-referrer" />
                </>
              ) : (
                <span className="thumb-ph">{sv.name.charAt(0)}</span>
              )}
            </Link>
            <div className="body">
              <div className="fw-bold fs-5">{sv.name}</div>
              <div className="price">
                {sv.rate > 0 ? <>{formatMoney(sv.rate)} ৳{sv.unit && <span className="fs-6 fw-normal muted"> / {sv.unit}</span>}</> : <span className="fs-6">দাম আলোচনা সাপেক্ষে</span>}
                {sv.compareRate > sv.rate && sv.rate > 0 && <del className="ms-2 fs-6 fw-normal muted">{formatMoney(sv.compareRate)} ৳</del>}
              </div>
              {sv.description && <div className="desc clamp">{sv.description.split('\n').filter(Boolean).join(' · ')}</div>}
              <div className="pkg-actions">
                <Link href={`/package/${sv.id}`} className="btn btn-outline-primary">বিস্তারিত</Link>
                <Link href={`/order?service=${encodeURIComponent(sv.name)}`} className="btn btn-primary">অর্ডার করুন</Link>
              </div>
            </div>
          </div>
        ))}
      </div>
      {edge.scroll && (
        <button type="button" className="pkg-nav next" disabled={!edge.next} onClick={() => go(1)} aria-label="পরের">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6" /></svg>
        </button>
      )}
    </div>
  );
}
