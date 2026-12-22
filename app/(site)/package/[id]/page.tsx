import Link from 'next/link';
import { notFound } from 'next/navigation';
import { imageSrc } from '@/lib/drive';
import { formatMoney } from '@/lib/format';
import { getSettings } from '@/lib/settings';
import { publicService } from '@/lib/site';
import { waNumber } from '@/lib/wa';

type P = { params: Promise<{ id: string }> };

async function load(params: P['params']) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return null;
  return publicService(id).catch(() => null);
}

export async function generateMetadata({ params }: P) {
  const sv = await load(params);
  return sv ? { title: sv.name, description: sv.description.slice(0, 160) } : { title: 'প্যাকেজ' };
}

export default async function PackagePage({ params }: P) {
  const [sv, s] = await Promise.all([load(params), getSettings()]);
  if (!sv) notFound();
  const wa = waNumber(s.siteWhatsapp || s.phone);
  const img = imageSrc(sv.imageUrl, 1200);
  const ask = encodeURIComponent(`আসসালামু আলাইকুম, "${sv.name}" সম্পর্কে জানতে চাই।`);

  return (
    <section className="section">
      <div className="site-wrap">
        <Link href="/#services" className="small text-decoration-none">← সব সেবা ও প্যাকেজ</Link>
        <div className="row g-4 g-lg-5 mt-1 align-items-start">
          <div className="col-lg-6">
            <div className="pkg-hero">
              {img ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={img} alt={sv.name} referrerPolicy="no-referrer" />
              ) : (
                <span className="thumb-ph">{sv.name.charAt(0)}</span>
              )}
            </div>
          </div>
          <div className="col-lg-6">
            <h1 className="section-title mb-2">{sv.name}</h1>
            <div className="fs-3 fw-bold text-accent mb-3">
              {sv.rate > 0 ? <>{formatMoney(sv.rate)} ৳{sv.unit && <span className="fs-5 fw-normal muted"> / {sv.unit}</span>}</> : <span className="fs-5">দাম আলোচনা সাপেক্ষে</span>}
            </div>
            {sv.description ? (
              <div className="mb-4" style={{ whiteSpace: 'pre-line', fontSize: 16, color: 'var(--ink-2)' }}>{sv.description}</div>
            ) : (
              <p className="muted mb-4">কাজের বিস্তারিত জানতে অর্ডার ফর্মে লিখুন বা WhatsApp-এ যোগাযোগ করুন।</p>
            )}
            <div className="d-flex flex-wrap gap-2">
              <Link href={`/order?service=${encodeURIComponent(sv.name)}`} className="btn btn-primary btn-lg px-4">অর্ডার করুন</Link>
              {wa && <a href={`https://wa.me/${wa}?text=${ask}`} target="_blank" rel="noreferrer" className="btn btn-wa btn-lg px-4">WhatsApp-এ জিজ্ঞাসা</a>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
