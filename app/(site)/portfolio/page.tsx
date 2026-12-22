import Link from 'next/link';
import PortfolioCard from '@/components/site/PortfolioCard';
import { listPortfolio, portfolioCategories } from '@/lib/site';

export const metadata = { title: 'পোর্টফোলিও' };

export default async function PortfolioPage({ searchParams }: { searchParams: Promise<{ cat?: string }> }) {
  const sp = await searchParams;
  const cat = (sp.cat ?? '').trim();
  const [items, cats] = await Promise.all([listPortfolio({ onlyPublished: true, category: cat }), portfolioCategories()]);

  return (
    <section className="section">
      <div className="site-wrap">
        <h1 className="section-title">পোর্টফোলিও</h1>
        <p className="section-sub">আমাদের করা কিছু কাজ — ছবিতে চাপলে বড় করে দেখা যাবে।</p>
        {cats.length > 1 && (
          <div className="chips mb-4">
            <Link href="/portfolio" className={!cat ? 'active' : ''}>সব</Link>
            {cats.map((c) => (
              <Link key={c} href={`/portfolio?cat=${encodeURIComponent(c)}`} className={c.toLowerCase() === cat.toLowerCase() ? 'active' : ''}>{c}</Link>
            ))}
          </div>
        )}
        {items.length === 0 ? (
          <div className="muted py-5 text-center">এখনো কোনো কাজ যোগ করা হয়নি।</div>
        ) : (
          <div className="pf-grid">{items.map((p) => <PortfolioCard key={p.id} p={p} />)}</div>
        )}
        <div className="text-center mt-5">
          <Link href="/order" className="btn btn-primary btn-lg px-5">এমন কাজের অর্ডার করুন</Link>
        </div>
      </div>
    </section>
  );
}
