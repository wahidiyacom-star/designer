import { imageSrc, openLink } from '@/lib/drive';
import type { PortfolioItem } from '@/lib/site';

export default function PortfolioCard({ p }: { p: PortfolioItem }) {
  const src = imageSrc(p.imageUrl, 800);
  const href = p.linkUrl ? openLink(p.linkUrl) : openLink(p.imageUrl);
  return (
    <a className="pf-card" href={href || undefined} target="_blank" rel="noreferrer" title={p.title}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img src={src} alt={p.title} loading="lazy" referrerPolicy="no-referrer" />}
      <div className="cap">
        <div className="t">{p.title}</div>
        <div className="c">{[p.category, p.clientName].filter(Boolean).join(' · ')}</div>
      </div>
    </a>
  );
}
