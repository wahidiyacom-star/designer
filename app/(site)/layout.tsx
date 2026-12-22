import Link from 'next/link';
import { Suspense } from 'react';
import SearchBox from '@/components/site/SearchBox';
import { redirect } from 'next/navigation';
import SiteMobileNav from '@/components/site/SiteMobileNav';
import WhatsAppFloat from '@/components/site/WhatsAppFloat';
import { missingEnv } from '@/lib/env';
import { getSettings } from '@/lib/settings';
import { waNumber } from '@/lib/wa';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const s = await getSettings();
  return {
    title: { default: `${s.businessName} — ${s.tagline || 'গ্রাফিক্স ডিজাইন'}`, template: `%s | ${s.businessName}` },
    description: s.siteIntro,
    robots: { index: true, follow: true },
  };
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  if (missingEnv().includes('DATABASE_URL')) redirect('/login');
  const s = await getSettings();
  if (!s.siteEnabled) redirect('/login');
  const wa = waNumber(s.siteWhatsapp || s.phone);

  return (
    <div className="site" style={{ '--accent': s.accent } as React.CSSProperties}>
      <header className="site-header">
        <div className="site-wrap">
          <Link href="/" className="site-brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {s.logo ? <img src={s.logo} alt={s.businessName} /> : <span className="brand-mark" style={{ background: s.accent }}>{s.businessName.charAt(0)}</span>}
            <span>{s.businessName}</span>
          </Link>
          <Suspense fallback={<div className="site-search d-none d-md-block" />}>
            <SearchBox className="d-none d-md-block" />
          </Suspense>
          <Link href="/login" className="site-user d-md-none" aria-label="লগইন / আমার হিসাব">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-1a5 5 0 0 0-5-5H9a5 5 0 0 0-5 5v1M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" /></svg>
          </Link>
          <nav className="site-nav gap-2">
            <Link href="/#services" className="link">সেবা ও প্যাকেজ</Link>
            <Link href="/portfolio" className="link">পোর্টফোলিও</Link>
            {wa && (
              <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className="link">WhatsApp</a>
            )}
            <Link href="/order" className="btn btn-primary">অর্ডার করুন</Link>
            <Link href="/login" className="btn btn-light border">লগইন</Link>
          </nav>
        </div>
        <div className="site-wrap site-search-row d-md-none">
          <Suspense fallback={<div className="site-search" />}>
            <SearchBox />
          </Suspense>
        </div>
      </header>

      <main>{children}</main>

      <WhatsAppFloat wa={wa} />
      <SiteMobileNav
        info={{ businessName: s.businessName, tagline: s.tagline, address: s.address, phone: s.phone, email: s.email, facebook: s.siteFacebook, wa }}
      />

      <footer className="site-footer">
        <div className="site-wrap d-flex flex-wrap gap-3 justify-content-between">
          <div>
            <div className="fw-semibold text-body">{s.businessName}</div>
            <div>{[s.address, s.phone, s.email].filter(Boolean).join(' · ')}</div>
          </div>
          <div className="d-flex gap-3 align-items-center">
            {s.siteFacebook && <a href={s.siteFacebook} target="_blank" rel="noreferrer">ফেসবুক</a>}
            <span>© {new Date().getFullYear()}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
