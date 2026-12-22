'use client';

import { useEffect, useState } from 'react';
import { embedUrl, imageSrc, openLink } from '@/lib/drive';
import type { PortfolioItem } from '@/lib/site';

/** পোর্টফোলিও কার্ড — চাপলে সাইটের ভেতরেই পপআপে খোলে (Behance প্রজেক্ট / Drive ফাইল-ফোল্ডার / বড় ছবি) */
export default function PortfolioCard({ p }: { p: PortfolioItem }) {
  const [open, setOpen] = useState(false);
  const src = imageSrc(p.imageUrl, 800);
  const link = p.linkUrl || p.imageUrl;
  const embed = embedUrl(p.linkUrl);
  const external = openLink(link);

  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', k);
      document.body.style.overflow = '';
    };
  }, [open]);

  const badge = embed?.kind === 'behance' ? 'Bē' : embed?.kind === 'folder' ? '📁' : null;

  return (
    <>
      <button type="button" className="pf-card" onClick={() => setOpen(true)} title={p.title}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {src && <img src={src} alt={p.title} loading="lazy" referrerPolicy="no-referrer" />}
        {badge && <span className="pf-badge">{badge}</span>}
        <div className="cap">
          <div className="t">{p.title}</div>
          <div className="c">{[p.category, p.clientName].filter(Boolean).join(' · ')}</div>
        </div>
      </button>

      {open && (
        <div className="pf-modal" role="dialog" aria-modal="true" onClick={() => setOpen(false)}>
          <div className="pf-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="pf-modal-head">
              <div className="min-w-0">
                <b className="d-block text-truncate">{p.title}</b>
                <small className="muted">{[p.category, p.clientName].filter(Boolean).join(' · ')}</small>
              </div>
              <span className="d-flex gap-2 flex-shrink-0">
                {external && (
                  <a href={external} target="_blank" rel="noreferrer" className="btn btn-sm btn-light border">
                    {embed?.kind === 'behance' ? 'Behance-এ খুলুন ↗' : embed ? 'Drive-এ খুলুন ↗' : 'নতুন ট্যাবে ↗'}
                  </a>
                )}
                <button type="button" className="btn btn-sm btn-light border" onClick={() => setOpen(false)} aria-label="বন্ধ">✕</button>
              </span>
            </div>
            <div className={`pf-modal-body ${embed ? 'is-frame' : ''}`}>
              {embed ? (
                <iframe src={embed.src} title={p.title} allow="autoplay; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imageSrc(link, 2000)} alt={p.title} referrerPolicy="no-referrer" />
              )}
            </div>
            {p.description && <div className="pf-modal-desc">{p.description}</div>}
          </div>
        </div>
      )}
    </>
  );
}
