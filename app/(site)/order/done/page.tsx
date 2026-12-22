import Link from 'next/link';
import { getSettings } from '@/lib/settings';
import { waNumber } from '@/lib/wa';

export const metadata = { title: 'অর্ডার পাঠানো হয়েছে' };

export default async function OrderDonePage({ searchParams }: { searchParams: Promise<{ no?: string }> }) {
  const sp = await searchParams;
  const no = /^\d{1,9}$/.test(sp.no ?? '') && sp.no !== '0' ? sp.no : '';
  const s = await getSettings();
  const wa = waNumber(s.siteWhatsapp || s.phone);
  const msg = `আসসালামু আলাইকুম, আমি ওয়েবসাইটে একটি অর্ডার দিয়েছি।${no ? `\nঅর্ডার নং: ${no}` : ''}`;

  return (
    <section className="section">
      <div className="site-wrap text-center" style={{ maxWidth: 620 }}>
        <div className="display-4 mb-2">✅</div>
        <h1 className="section-title">ধন্যবাদ! অর্ডার পাঠানো হয়েছে</h1>
        {no && <p className="fs-5">আপনার অর্ডার নং: <b>{no}</b></p>}
        <p className="muted">আমরা শীঘ্রই আপনার দেওয়া নম্বরে যোগাযোগ করব। তাড়া থাকলে WhatsApp-এ জানাতে পারেন।</p>
        <div className="d-flex flex-wrap justify-content-center gap-2 mt-4">
          {wa && (
            <a className="btn btn-success btn-lg" href={`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer">
              WhatsApp-এ জানান
            </a>
          )}
          <Link href="/" className="btn btn-light border btn-lg">মূল পাতায় ফিরুন</Link>
        </div>
      </div>
    </section>
  );
}
