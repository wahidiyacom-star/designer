import Link from 'next/link';
import CardTables from '@/components/CardTables';
import MobileTabbar, { type TabItem } from '@/components/site/MobileTabbar';
import { waNumber } from '@/lib/wa';
import { clientLogout } from '@/actions/portal';
import { requireClient } from '@/lib/clientAuth';
import { getSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'আমার হিসাব', robots: { index: false, follow: false } };

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const [c, s] = await Promise.all([requireClient(), getSettings()]);
  const wa = waNumber(s.siteWhatsapp || s.phone);
  const tabs: TabItem[] = [
    { href: '/account', label: 'আমার হিসাব', icon: 'statement' },
    ...(s.siteEnabled ? [{ href: '/order', label: 'নতুন অর্ডার', icon: 'plus', fab: true }, { href: '/portfolio', label: 'পোর্টফোলিও', icon: 'image' }] : []),
    ...(wa ? [{ href: `https://wa.me/${wa}`, label: 'যোগাযোগ', icon: 'chat', external: true }] : []),
  ];
  return (
    <div className="site" style={{ '--accent': s.accent, background: 'var(--bg)' } as React.CSSProperties}>
      <header className="site-header no-print">
        <div className="site-wrap">
          <Link href={s.siteEnabled ? '/' : '/account'} className="site-brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {s.logo ? <img src={s.logo} alt={s.businessName} /> : <span className="brand-mark" style={{ background: s.accent }}>{s.businessName.charAt(0)}</span>}
            <span>{s.businessName}</span>
          </Link>
          <nav className="site-nav gap-2">
            <Link href="/account" className="link">আমার হিসাব</Link>
            <span className="small-muted d-none d-md-inline">{c.name || c.mobile}</span>
            <form action={clientLogout}>
              <button className="btn btn-light border btn-sm" title="লগআউট">লগআউট</button>
            </form>
          </nav>
        </div>
      </header>
      <main className="py-4">
        <div className="site-wrap">{children}</div>
      </main>
      <MobileTabbar items={tabs} />
      <CardTables />
    </div>
  );
}
