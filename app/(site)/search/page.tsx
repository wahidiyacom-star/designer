import Link from 'next/link';
import PackageCarousel from '@/components/site/PackageCarousel';
import PortfolioCard from '@/components/site/PortfolioCard';
import { searchPortfolio, searchServices } from '@/lib/site';

export const metadata = { title: 'খুঁজুন', robots: { index: false, follow: true } };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? '').trim().slice(0, 80);
  const [services, works] = q
    ? await Promise.all([searchServices(q).catch(() => []), searchPortfolio(q).catch(() => [])])
    : [[], []];
  const total = services.length + works.length;

  return (
    <section className="section">
      <div className="site-wrap">
        <h1 className="section-title">{q ? <>“{q}” — খোঁজার ফলাফল</> : 'খুঁজুন'}</h1>
        <p className="section-sub">{q ? `${total}টি পাওয়া গেছে` : 'উপরের সার্চ বক্সে সেবা, প্যাকেজ বা কাজের নাম লিখুন।'}</p>

        {services.length > 0 && (
          <div className="mb-5">
            <h2 className="pd-h2">সেবা ও প্যাকেজ <span className="small-muted fw-normal">({services.length})</span></h2>
            <PackageCarousel services={services} />
          </div>
        )}

        {works.length > 0 && (
          <div className="mb-5">
            <h2 className="pd-h2">আমাদের কাজ <span className="small-muted fw-normal">({works.length})</span></h2>
            <div className="pf-grid">{works.map((p) => <PortfolioCard key={p.id} p={p} />)}</div>
          </div>
        )}

        {q && total === 0 && (
          <div className="text-center py-5">
            <div className="fs-5 mb-2">কিছু পাওয়া যায়নি</div>
            <p className="muted mb-4">অন্য শব্দে খুঁজে দেখুন, অথবা সরাসরি আপনার কাজের কথা জানান — আমরা করে দেব।</p>
            <div className="d-flex gap-2 justify-content-center flex-wrap">
              <Link href={`/order?service=${encodeURIComponent(q)}`} className="btn btn-primary">“{q}” অর্ডার করুন</Link>
              <Link href="/#services" className="btn btn-light border">সব সেবা দেখুন</Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
