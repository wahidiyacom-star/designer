'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logout } from '@/actions/auth';
import Icon from './Icon';

export const groups = [
  {
    title: '',
    links: [{ href: '/dashboard', label: 'ড্যাশবোর্ড', icon: 'dashboard' }],
  },
  {
    title: 'বিলিং',
    links: [
      { href: '/invoices/new', label: 'নতুন ইনভয়েস', icon: 'plus' },
      { href: '/invoices', label: 'ইনভয়েস', icon: 'invoice' },
      { href: '/payments', label: 'পেমেন্ট গ্রহণ', icon: 'payment' },
    ],
  },
  {
    title: 'ক্লায়েন্ট',
    links: [
      { href: '/clients', label: 'ক্লায়েন্ট', icon: 'clients' },
      { href: '/ledger', label: 'স্টেটমেন্ট', icon: 'statement' },
    ],
  },
  {
    title: 'রিপোর্ট',
    links: [{ href: '/reports', label: 'কাজের রিপোর্ট', icon: 'report' }],
  },
  {
    title: 'ওয়েবসাইট',
    links: [
      { href: '/orders', label: 'অনলাইন অর্ডার', icon: 'invoice', badge: 'orders' },
      { href: '/website/portfolio', label: 'পোর্টফোলিও', icon: 'services' },
      { href: '/reviews', label: 'রিভিউ', icon: 'services', badge: 'reviews' },
      { href: '/', label: 'ওয়েবসাইট দেখুন ↗', icon: 'dashboard', external: true },
    ],
  },
  {
    title: 'সেটআপ',
    links: [
      { href: '/services', label: 'সেবা ও দর', icon: 'services' },
      { href: '/settings', label: 'সেটিংস', icon: 'settings' },
      { href: '/import', label: 'পুরনো ডাটা ইমপোর্ট', icon: 'import' },
    ],
  },
];

function Brand({ name, logo }: { name: string; logo: string }) {
  return logo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={logo} alt="" />
  ) : (
    <span className="brand-mark">{name.trim().charAt(0) || 'D'}</span>
  );
}

export type NavLink = { href: string; label: string; icon: string; badge?: string; external?: boolean };

export default function Sidebar({ businessName, logo, newOrders = 0, newReviews = 0 }: { businessName: string; logo: string; newOrders?: number; newReviews?: number }) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === '/invoices') return pathname === '/invoices' || /^\/invoices\/\d+/.test(pathname);
    return pathname.startsWith(href);
  };

  return (
    <>
      <aside className="sidebar no-print">
        <Link href="/dashboard" className="sidebar-brand">
          <Brand name={businessName} logo={logo} />
          <span className="name lbl">{businessName}</span>
        </Link>
        <nav className="sidebar-nav">
          {groups.map((g) => (
            <div key={g.title || 'main'}>
              {g.title && <div className="sidebar-section">{g.title}</div>}
              {(g.links as NavLink[]).map((l) =>
                l.external ? (
                  <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="sidebar-link" title={l.label}>
                    <Icon name={l.icon} />
                    <span className="lbl">{l.label}</span>
                  </a>
                ) : (
                  <Link key={l.href} href={l.href} title={l.label} className={`sidebar-link ${isActive(l.href) ? 'active' : ''}`}>
                    <Icon name={l.icon} />
                    <span className="lbl">{l.label}</span>
                    {l.badge === 'orders' && newOrders > 0 && <span className="badge-new">{newOrders}</span>}
                    {l.badge === 'reviews' && newReviews > 0 && <span className="badge-new">{newReviews}</span>}
                  </Link>
                ),
              )}
            </div>
          ))}
        </nav>
        <div className="sidebar-foot">
          <form action={logout}>
            <button className="sidebar-link w-100 border-0 bg-transparent text-start">
              <Icon name="logout" />
              <span className="lbl">লগআউট</span>
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
