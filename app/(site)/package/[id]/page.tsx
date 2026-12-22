import Link from 'next/link';
import { notFound } from 'next/navigation';
import PackageCarousel from '@/components/site/PackageCarousel';
import PackageGallery from '@/components/site/PackageGallery';
import PortfolioCard from '@/components/site/PortfolioCard';
import ReviewForm from '@/components/site/ReviewForm';
import ShareRow from '@/components/site/ShareRow';
import Stars, { bn } from '@/components/site/Stars';
import { getPortalClient } from '@/lib/clientAuth';
import { approvedReviews, ratingSummary } from '@/lib/reviews';
import { behanceEmbed, behanceLink, behanceProjectId, imageSrc } from '@/lib/drive';
import { formatDate, formatMoney } from '@/lib/format';
import { getSettings } from '@/lib/settings';
import { bumpServiceView, publicService, publicServices, relatedPortfolio } from '@/lib/site';
import { waNumber } from '@/lib/wa';

type P = { params: Promise<{ id: string }> };

async function load(params: P['params']) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return null;
  return publicService(id).catch(() => null);
}

export async function generateMetadata({ params }: P) {
  const sv = await load(params);
  if (!sv) return { title: 'প্যাকেজ' };
  const img = imageSrc(sv.gallery.find((u) => !behanceProjectId(u)) || sv.imageUrl, 1200);
  const desc = (sv.description || sv.details).replace(/\s+/g, ' ').slice(0, 160);
  const keywords = sv.tags.split(/[,،]/).map((t) => t.trim()).filter(Boolean);
  return { title: sv.name, description: desc, keywords, openGraph: { title: sv.name, description: desc, images: img ? [img] : [] }, twitter: { card: 'summary_large_image' } };
}

export default async function PackagePage({ params }: P) {
  const [sv, s, all] = await Promise.all([load(params), getSettings(), publicServices().catch(() => [])]);
  if (!sv) notFound();
  const tags = sv.tags.split(/[,،]/).map((t) => t.trim()).filter(Boolean);
  const specs = sv.specs
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const k = l.search(/[:：]/);
      return k > 0 ? { k: l.slice(0, k).trim(), v: l.slice(k + 1).trim() } : { k: l, v: '' };
    });
  const [works, , summary, reviews, client] = await Promise.all([
    relatedPortfolio([sv.name, ...tags, ...sv.name.split(/\s+/)], 8).catch(() => []),
    bumpServiceView(sv.id).catch(() => undefined),
    ratingSummary(sv.id).catch(() => ({ avg: 0, count: 0, dist: [0, 0, 0, 0, 0] })),
    approvedReviews(sv.id).catch(() => []),
    getPortalClient().catch(() => null),
  ]);
  const wa = waNumber(s.siteWhatsapp || s.phone);
  const ask = encodeURIComponent(`আসসালামু আলাইকুম, "${sv.name}" প্যাকেজ সম্পর্কে জানতে চাই।`);
  const behance = sv.gallery.map(behanceProjectId).filter((x): x is string => Boolean(x));
  const pics = sv.gallery.filter((u) => !behanceProjectId(u));
  const images = pics.length ? pics : sv.imageUrl ? [sv.imageUrl] : [];
  const features = sv.description.split('\n').map((l) => l.replace(/^[\s•\-*✓✔]+/, '').trim()).filter(Boolean);
  const off = sv.compareRate > sv.rate && sv.rate > 0 ? Math.round(((sv.compareRate - sv.rate) / sv.compareRate) * 100) : 0;
  const others = all.filter((x) => x.id !== sv.id);
  const orderHref = `/order?service=${encodeURIComponent(sv.name)}`;

  const price = sv.rate > 0 ? (
    <>
      <span className="pd-price">{formatMoney(sv.rate)} ৳</span>
      {sv.unit && <span className="muted"> / {sv.unit}</span>}
      {off > 0 && (
        <>
          <del className="pd-old">{formatMoney(sv.compareRate)} ৳</del>
          <span className="pd-off">{off}% ছাড়</span>
        </>
      )}
    </>
  ) : (
    <span className="pd-price fs-4">দাম আলোচনা সাপেক্ষে</span>
  );

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: sv.name,
    description: sv.description || sv.details,
    image: images.map((u) => imageSrc(u, 1200)),
    brand: { '@type': 'Organization', name: s.businessName },
    ...(summary.count > 0
      ? {
          aggregateRating: { '@type': 'AggregateRating', ratingValue: Number(summary.avg.toFixed(1)), reviewCount: summary.count },
          review: reviews.slice(0, 5).map((r) => ({
            '@type': 'Review',
            author: { '@type': 'Person', name: r.name },
            reviewRating: { '@type': 'Rating', ratingValue: r.rating },
            reviewBody: r.comment,
          })),
        }
      : {}),
    ...(sv.rate > 0 ? { offers: { '@type': 'Offer', price: sv.rate, priceCurrency: 'BDT', availability: 'https://schema.org/InStock' } } : {}),
  };

  return (
    <>
      <div className="pd-band">
        <div className="site-wrap">
          <nav className="pd-crumb">
            <Link href="/">হোম</Link><span>›</span><Link href="/#services">সেবা ও প্যাকেজ</Link><span>›</span><b>{sv.name}</b>
          </nav>
        </div>
      </div>

      <section className="site-wrap pd-wrap">
        <div className="pd-card">
          <div className="pd-media">
            <PackageGallery images={images} title={sv.name} />
          </div>

          <aside className="pd-side">
            <h1 className="pd-title">{sv.name}</h1>
            <a href="#reviews" className="pd-rating">
              {summary.count > 0 ? (
                <>
                  <Stars value={summary.avg} size={16} />
                  <b>{bn(summary.avg, 1)}</b>
                  <span>· {bn(summary.count)}টি রিভিউ</span>
                </>
              ) : (
                <span>★ প্রথম রিভিউ দিন</span>
              )}
            </a>
            <div className="pd-price-row">{price}</div>

            {features.length > 0 && (
              <ul className="pd-features">
                {features.map((f, k) => <li key={k}>{f}</li>)}
              </ul>
            )}

            <div className="pd-actions">
              <Link href={orderHref} className="btn btn-primary btn-lg">অর্ডার করুন</Link>
              {wa && <a href={`https://wa.me/${wa}?text=${ask}`} target="_blank" rel="noreferrer" className="btn btn-wa btn-lg">WhatsApp-এ জিজ্ঞাসা</a>}
            </div>

            <ul className="pd-meta">
              {sv.delivery && <li><span>ডেলিভারি</span><b>{sv.delivery}</b></li>}
              {specs.map((x, k) => <li key={k}><span>{x.k}</span><b className="text-end">{x.v}</b></li>)}
              {sv.unit && <li><span>একক</span><b>{sv.unit}</b></li>}
              <li><span>পেমেন্ট</span><b>কাজ বুঝে নেওয়ার পর</b></li>
              {sv.views > 0 && <li><span>দেখেছেন</span><b>{(sv.views + 1).toLocaleString('bn-BD')} বার</b></li>}
            </ul>

            <div className="pd-by">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {s.logo ? <img src={s.logo} alt="" /> : <span className="brand-mark" style={{ background: s.accent }}>{s.businessName.charAt(0)}</span>}
              <div className="flex-fill">
                <small className="muted d-block">ডিজাইন করবে</small>
                <b>{s.businessName}</b>
              </div>
            </div>
            <ShareRow title={sv.name} />
          </aside>
        </div>

        {(sv.details || tags.length > 0) && (
          <div className="pd-section">
            <h2 className="pd-h2">বিস্তারিত বিবরণ</h2>
            <div className="pd-details">
              {sv.details}
              {tags.length > 0 && (
                <div className={`pd-tags ${sv.details ? 'mt-3 pt-3 border-top' : ''}`}>
                  <span className="small-muted me-1">কীওয়ার্ড:</span>
                  {tags.map((t) => <span key={t} className="pd-tag">{t}</span>)}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="pd-section">
          <h2 className="pd-h2">কীভাবে অর্ডার করবেন</h2>
          <ol className="pd-steps">
            <li><b>অর্ডার ফর্ম পূরণ</b><span>কাজের বিবরণ ও দরকারি ফাইলের Drive লিংক দিন।</span></li>
            <li><b>আলোচনা</b><span>আমরা যোগাযোগ করে কাজ ও সময় নিশ্চিত করব।</span></li>
            <li><b>খসড়া ও রিভিশন</b><span>আপনার মতামত অনুযায়ী ঠিক করে দেওয়া হবে।</span></li>
            <li><b>ফাইনাল ফাইল</b><span>প্রিন্ট-রেডি ফাইল আপনার হাতে।</span></li>
          </ol>
        </div>

        <div className="pd-section" id="reviews">
          <h2 className="pd-h2">রিভিউ</h2>
          <div className="rv-wrap">
            <div className="rv-summary">
              <div className="rv-big">{summary.count ? bn(summary.avg, 1) : '—'}</div>
              <Stars value={summary.avg} size={18} />
              <div className="small-muted mt-1">{summary.count ? `${bn(summary.count)}টি রিভিউ` : 'এখনো কোনো রিভিউ নেই'}</div>
              <div className="rv-bars">
                {summary.dist.map((c, k) => (
                  <div key={k} className="rv-bar">
                    <span>{bn(5 - k)}★</span>
                    <i><b style={{ width: `${summary.count ? (c / summary.count) * 100 : 0}%` }} /></i>
                    <span>{bn(c)}</span>
                  </div>
                ))}
              </div>
              <div className="mt-3">
                <ReviewForm serviceId={sv.id} defaultName={client?.name ?? ''} defaultMobile={client?.mobile ?? ''} />
              </div>
            </div>
            <div className="rv-list">
              {reviews.length === 0 ? (
                <div className="muted py-4 text-center">এই প্যাকেজে এখনো কেউ রিভিউ দেননি। কাজ নিয়ে থাকলে প্রথম রিভিউটি আপনিই দিন!</div>
              ) : (
                reviews.map((r) => (
                  <div className="rv-item" key={r.id}>
                    <div className="d-flex align-items-center gap-2 flex-wrap">
                      <span className="rv-avatar">{r.name.trim().charAt(0)}</span>
                      <b>{r.name}</b>
                      {r.verified && <span className="rv-verified">✓ যাচাইকৃত ক্লায়েন্ট</span>}
                      <span className="ms-auto small-muted">{formatDate(r.createdAt)}</span>
                    </div>
                    <div className="mt-1"><Stars value={r.rating} size={14} /></div>
                    {r.comment && <p className="mb-0 mt-1 rv-text">{r.comment}</p>}
                    {r.reply && (
                      <div className="rv-reply">
                        <b>{s.businessName}:</b> {r.reply}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {behance.length > 0 && (
          <div className="pd-section">
            <div className="d-flex justify-content-between align-items-end gap-2 mb-2">
              <h2 className="pd-h2 mb-0">Behance-এ পুরো কাজ</h2>
              <a href={behanceLink(behance[0])} target="_blank" rel="noreferrer" className="small text-decoration-none">Behance-এ খুলুন ↗</a>
            </div>
            {behance.map((id) => (
              <div className="pd-behance" key={id}>
                <iframe src={behanceEmbed(id)} title={`${sv.name} — Behance`} loading="lazy" allowFullScreen allow="clipboard-write" referrerPolicy="strict-origin-when-cross-origin" />
              </div>
            ))}
          </div>
        )}

        {works.length > 0 && (
          <div className="pd-section">
            <div className="d-flex justify-content-between align-items-end gap-2 mb-2">
              <h2 className="pd-h2 mb-0">এই ধরনের আমাদের কাজ</h2>
              <Link href="/portfolio" className="small text-decoration-none">সব কাজ দেখুন →</Link>
            </div>
            <div className="pf-grid">
              {works.map((p) => <PortfolioCard key={p.id} p={p} />)}
            </div>
          </div>
        )}


        {others.length > 0 && (
          <div className="pd-section">
            <h2 className="pd-h2">আরও প্যাকেজ</h2>
            <PackageCarousel services={others} />
          </div>
        )}
      </section>

      {/* মোবাইলে নিচে আটকে থাকা দাম + অর্ডার বার */}
      <div className="pd-buybar no-print">
        <div className="lh-sm">
          <b>{sv.rate > 0 ? `${formatMoney(sv.rate)} ৳` : 'দাম আলোচনা সাপেক্ষে'}</b>
          {off > 0 && <del className="ms-1 small muted">{formatMoney(sv.compareRate)} ৳</del>}
        </div>
        <Link href={orderHref} className="btn btn-primary">অর্ডার করুন</Link>
      </div>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    </>
  );
}
