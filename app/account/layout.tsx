import Link from 'next/link';
import { clientLogout } from '@/actions/portal';
import { requireClient } from '@/lib/clientAuth';
import { getSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'আমার হিসাব', robots: { index: false, follow: false } };

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const [c, s] = await Promise.all([requireClient(), getSettings()]);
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
              <button className="btn btn-light border btn-sm">লগআউট</button>
            </form>
          </nav>
        </div>
      </header>
      <main className="py-4">
        <div className="site-wrap">{children}</div>
      </main>
    </div>
  );
}
