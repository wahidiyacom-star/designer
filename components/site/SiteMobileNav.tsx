'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import Icon from '../Icon';

type Info = { businessName: string; tagline: string; address: string; phone: string; email: string; facebook: string; wa: string };

/** ওয়েবসাইটের মোবাইল ট্যাব বার + ☰ মেনু শিট (উপরে লগইন, নিচে লিংক ও যোগাযোগ) */
export default function SiteMobileNav({ info }: { info: Info }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.classList.toggle('m-lock', open);
    return () => document.body.classList.remove('m-lock');
  }, [open]);

  const tab = (href: string, label: string, icon: string) => (
    <Link href={href} className={`m-tab ${(href === '/' ? pathname === '/' : pathname.startsWith(href)) ? 'active' : ''}`}>
      <Icon name={icon} size={22} />
      <span>{label}</span>
    </Link>
  );

  return (
    <>
      <nav className="m-tabbar no-print">
        {tab('/', 'হোম', 'home')}
        {tab('/portfolio', 'পোর্টফোলিও', 'image')}
        <Link href="/order" className="m-fab" aria-label="অর্ডার করুন"><Icon name="plus" size={26} /></Link>
        <a href="/#services" className="m-tab"><Icon name="services" size={22} /><span>সেবা</span></a>
        <button type="button" className={`m-tab ${open ? 'active' : ''}`} onClick={() => setOpen(true)}>
          <Icon name="menu" size={22} />
          <span>মেনু</span>
        </button>
      </nav>

      <div className={`m-sheet-backdrop no-print ${open ? 'open' : ''}`} onClick={() => setOpen(false)} />
      <div className={`m-sheet no-print ${open ? 'open' : ''}`} role="dialog" aria-modal="true" aria-label="মেনু">
        <div className="m-grabber" />
        <div className="m-sheet-head">
          <span className="fw-semibold">{info.businessName}</span>
          <button type="button" className="btn-close" onClick={() => setOpen(false)} aria-label="বন্ধ" />
        </div>

        {/* সবার উপরে লগইন */}
        <div className="m-sheet-group">
          <div className="m-sheet-label">লগইন</div>
          <div className="m-login-row">
            <Link href="/login?as=client" className="m-login-card">
              <span className="ic"><Icon name="user" size={22} /></span>
              <span><b>ক্লায়েন্ট লগইন</b><small>মোবাইল নম্বর দিয়ে নিজের হিসাব দেখুন</small></span>
            </Link>
            <Link href="/login?as=admin" className="m-login-card dark">
              <span className="ic"><Icon name="settings" size={22} /></span>
              <span><b>অ্যাডমিন লগইন</b><small>প্রতিষ্ঠানের ব্যবস্থাপনা</small></span>
            </Link>
          </div>
        </div>

        <div className="m-sheet-group">
          <div className="m-sheet-label">ওয়েবসাইট</div>
          <div className="m-list">
            <Link href="/" className="m-list-item"><Icon name="home" /> হোম</Link>
            <a href="/#services" className="m-list-item"><Icon name="services" /> সেবা ও প্যাকেজ</a>
            <Link href="/portfolio" className="m-list-item"><Icon name="image" /> পোর্টফোলিও</Link>
            <Link href="/order" className="m-list-item"><Icon name="order" /> অর্ডার করুন</Link>
          </div>
        </div>

        {(info.phone || info.wa || info.email || info.facebook || info.address) && (
          <div className="m-sheet-group">
            <div className="m-sheet-label">যোগাযোগ</div>
            <div className="m-list">
              {info.phone && <a href={`tel:${info.phone.replace(/[^\d+]/g, '')}`} className="m-list-item"><Icon name="phone" /> কল করুন<span className="ms-auto small-muted">{info.phone}</span></a>}
              {info.wa && <a href={`https://wa.me/${info.wa}`} target="_blank" rel="noreferrer" className="m-list-item"><Icon name="chat" /> WhatsApp-এ মেসেজ</a>}
              {info.email && <a href={`mailto:${info.email}`} className="m-list-item"><Icon name="mail" /> ইমেইল<span className="ms-auto small-muted text-truncate" style={{ maxWidth: 170 }}>{info.email}</span></a>}
              {info.facebook && <a href={info.facebook} target="_blank" rel="noreferrer" className="m-list-item"><Icon name="globe" /> ফেসবুক পেজ</a>}
              {info.address && <div className="m-list-item"><Icon name="pin" /> <span>{info.address}</span></div>}
            </div>
          </div>
        )}
        {info.tagline && <div className="text-center small-muted px-3 pt-2">{info.tagline}</div>}
      </div>
    </>
  );
}
