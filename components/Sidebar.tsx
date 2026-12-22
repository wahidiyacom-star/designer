'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { logout } from '@/actions/auth';
import Icon from './Icon';

const groups = [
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

type NavLink = { href: string; label: string; icon: string; badge?: string; external?: boolean };

export default function Sidebar({ businessName, logo, newOrders = 0 }: { businessName: string; logo: string; newOrders?: number }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === '/invoices') return pathname === '/invoices' || /^\/invoices\/\d+/.test(pathname);
    return pathname.startsWith(href);
  };

  return (
    <>
      <div className="mobile-bar no-print">
        <button onClick={() => setOpen(true)} aria-label="মেনু খুলুন"><Icon name="menu" size={22} /></button>
        <span className="fw-semibold">{businessName}</span>
      </div>
      <div className={`sidebar-backdrop no-print ${open ? 'open' : ''}`} onClick={() => setOpen(false)} />
      <aside className={`sidebar no-print ${open ? 'open' : ''}`}>
        <Link href="/dashboard" className="sidebar-brand" onClick={() => setOpen(false)}>
          <Brand name={businessName} logo={logo} />
          <span className="name">{businessName}</span>
        </Link>
        <nav className="sidebar-nav">
          {groups.map((g) => (
            <div key={g.title || 'main'}>
              {g.title && <div className="sidebar-section">{g.title}</div>}
              {(g.links as NavLink[]).map((l) =>
                l.external ? (
                  <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="sidebar-link">
                    <Icon name={l.icon} />
                    {l.label}
                  </a>
                ) : (
                  <Link key={l.href} href={l.href} className={`sidebar-link ${isActive(l.href) ? 'active' : ''}`} onClick={() => setOpen(false)}>
                    <Icon name={l.icon} />
                    {l.label}
                    {l.badge === 'orders' && newOrders > 0 && <span className="badge-new">{newOrders}</span>}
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
              লগআউট
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
