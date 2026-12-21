'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { logout } from '@/actions/auth';

const links = [
  { href: '/', label: 'ড্যাশবোর্ড' },
  { href: '/vouchers/new', label: 'নতুন ভাউচার' },
  { href: '/receipts/new', label: 'মানি রিসিট' },
  { href: '/vouchers', label: 'ভাউচার তালিকা' },
  { href: '/customers', label: 'কাস্টমার' },
  { href: '/ledger', label: 'লেজার (খাতা)' },
  { href: '/import', label: 'ইমপোর্ট' },
];

export default function Nav({ shopName }: { shopName: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : href === '/vouchers' ? pathname === '/vouchers' || /^\/vouchers\/\d+/.test(pathname) : pathname.startsWith(href);

  return (
    <nav className="navbar navbar-expand-lg navbar-dark app-nav no-print">
      <div className="container-fluid px-3">
        <Link className="navbar-brand fw-bold" href="/">{shopName}</Link>
        <button className="navbar-toggler" type="button" aria-label="মেনু" onClick={() => setOpen((o) => !o)}>
          <span className="navbar-toggler-icon" />
        </button>
        <div className={`collapse navbar-collapse ${open ? 'show' : ''}`}>
          <ul className="navbar-nav me-auto gap-1">
            {links.map((l) => (
              <li className="nav-item" key={l.href}>
                <Link className={`nav-link ${isActive(l.href) ? 'active' : ''}`} href={l.href} onClick={() => setOpen(false)}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <form action={logout}>
            <button className="btn btn-sm btn-outline-light">লগআউট</button>
          </form>
        </div>
      </div>
    </nav>
  );
}
