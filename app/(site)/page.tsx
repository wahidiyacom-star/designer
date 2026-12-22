import Link from 'next/link';
import PortfolioCard from '@/components/site/PortfolioCard';
import { imageSrc } from '@/lib/drive';
import { formatMoney } from '@/lib/format';
import { getSettings } from '@/lib/settings';
import { listPortfolio, publicServices } from '@/lib/site';
import { waNumber } from '@/lib/wa';

const STEPS = [
  { t: 'অর্ডার দিন', d: 'ফর্মে কাজের বিবরণ লিখুন, দরকারি ফাইল থাকলে Google Drive লিংক দিন।' },
  { t: 'আলোচনা ও দাম', d: 'আমরা যোগাযোগ করে কাজ বুঝে নেব এবং দাম ও সময় জানাব।' },
  { t: 'ডিজাইন ও রিভিশন', d: 'প্রথম খসড়া দেখে আপনার মতামত অনুযায়ী ঠিক করে দেওয়া হবে।' },
  { t: 'ফাইনাল ফাইল', d: 'পরিশোধের পর প্রিন্ট-রেডি ফাইল আপনার হাতে।' },
];

export default async function HomePage() {
  const [s, services, portfolio] = await Promise.all([getSettings(), publicServices().catch(() => []), listPortfolio({ onlyPublished: true, limit: 8 }).catch(() => [])]);
  const wa = waNumber(s.siteWhatsapp || s.phone);
  const collage = portfolio.filter((p) => imageSrc(p.imageUrl)).slice(0, 4);

  return (
    <>
      <section className="hero">
        <div className="site-wrap row align-items-center g-5">
          <div className="col-lg-6">
            {s.tagline && <div className="badge-status st-unpaid mb-3">{s.tagline}</div>}
            <h1 className="mb-3">{s.siteHeadline || s.businessName}</h1>
            <p className="lead mb-4">{s.siteIntro}</p>
            <div className="d-flex flex-wrap gap-2">
              <Link href="/order" className="btn btn-primary btn-lg px-4">অর্ডার করুন</Link>
              <Link href="/portfolio" className="btn btn-outline-primary btn-lg px-4">আমাদের কাজ দেখুন</Link>
            </div>
          </div>
          {collage.length > 0 && (
            <div className="col-lg-6">
              <div className="hero-collage">
                {collage.map((p) => (
                  <div className="img" key={p.id}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={imageSrc(p.imageUrl, 700)} alt={p.title} referrerPolicy="no-referrer" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {services.length > 0 && (
        <section className="section" id="services">
          <div className="site-wrap">
            <h2 className="section-title">সেবা ও প্যাকেজ</h2>
            <p className="section-sub">পছন্দের প্যাকেজ বেছে অর্ডার করুন, অথবা নিজের মতো কাজের বিবরণ দিন।</p>
            <div className="pkg-grid">
              {services.map((sv) => (
                <div className="pkg-card" key={sv.id}>
                  {imageSrc(sv.imageUrl) && (
                    <div className="thumb">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={imageSrc(sv.imageUrl, 700)} alt={sv.name} loading="lazy" referrerPolicy="no-referrer" />
                    </div>
                  )}
                  <div className="body">
                    <div className="fw-bold fs-5">{sv.name}</div>
                    <div className="price">
                      {sv.rate > 0 ? <>{formatMoney(sv.rate)} ৳{sv.unit && <span className="fs-6 fw-normal muted"> / {sv.unit}</span>}</> : <span className="fs-6">দাম আলোচনা সাপেক্ষে</span>}
                    </div>
                    {sv.description && <div className="desc">{sv.description}</div>}
                    <Link href={`/order?service=${encodeURIComponent(sv.name)}`} className="btn btn-outline-primary mt-2">এই কাজের অর্ডার</Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {portfolio.length > 0 && (
        <section className="section alt">
          <div className="site-wrap">
            <div className="d-flex flex-wrap justify-content-between align-items-end gap-2">
              <div>
                <h2 className="section-title">আমাদের কিছু কাজ</h2>
                <p className="section-sub">ছবিতে চাপলে বড় করে দেখা যাবে।</p>
              </div>
              <Link href="/portfolio" className="btn btn-light border mb-4">সব কাজ দেখুন →</Link>
            </div>
            <div className="pf-grid">
              {portfolio.map((p) => <PortfolioCard key={p.id} p={p} />)}
            </div>
          </div>
        </section>
      )}

      <section className="section">
        <div className="site-wrap">
          <h2 className="section-title">কীভাবে কাজ হয়</h2>
          <p className="section-sub">চার ধাপে আপনার ডিজাইন তৈরি।</p>
          <div className="steps">
            {STEPS.map((st, i) => (
              <div className="step" key={st.t}>
                <div className="num">{i + 1}</div>
                <div className="fw-bold mb-1">{st.t}</div>
                <div className="muted small">{st.d}</div>
              </div>
            ))}
          </div>

          <div className="cta-band mt-5 d-flex flex-wrap align-items-center justify-content-between gap-3">
            <div>
              <div className="fs-4 fw-bold">নতুন কাজের পরিকল্পনা আছে?</div>
              <div style={{ opacity: 0.9 }}>বিবরণ পাঠান — আমরা দ্রুত যোগাযোগ করব।</div>
            </div>
            <div className="d-flex flex-wrap gap-2">
              <Link href="/order" className="btn btn-light btn-lg fw-semibold">অর্ডার করুন</Link>
              {wa && <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className="btn btn-outline-light btn-lg">WhatsApp-এ কথা বলুন</a>}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
