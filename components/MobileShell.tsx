'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { logout } from '@/actions/auth';
import Icon from './Icon';
import { groups, type NavLink } from './Sidebar';

/** মোবাইলে (≤৭৬৭px) অ্যাপের মতো উপরের বার, নিচের ট্যাব বার আর “আরও” শিট। ডেস্কটপে CSS দিয়ে লুকানো থাকে। */

const TABS: { href: string; label: string; icon: string; fab?: boolean }[] = [
  { href: '/dashboard', label: 'হোম', icon: 'home' },
  { href: '/invoices', label: 'ইনভয়েস', icon: 'invoice' },
  { href: '/payments', label: 'পেমেন্ট', icon: 'payment' },
  { href: '/orders', label: 'অর্ডার', icon: 'order' },
];

const FALLBACK: [RegExp, string][] = [
  [/^\/dashboard/, 'ড্যাশবোর্ড'],
  [/^\/invoices\/new/, 'নতুন ইনভয়েস'],
  [/^\/invoices\/\d+\/edit/, 'ইনভয়েস এডিট'],
  [/^\/invoices/, 'ইনভয়েস'],
  [/^\/payments/, 'পেমেন্ট'],
  [/^\/clients/, 'ক্লায়েন্ট'],
  [/^\/ledger/, 'স্টেটমেন্ট'],
  [/^\/reports/, 'রিপোর্ট'],
  [/^\/orders/, 'অনলাইন অর্ডার'],
  [/^\/reviews/, 'রিভিউ'],
  [/^\/website/, 'পোর্টফোলিও'],
  [/^\/services\/new/, 'নতুন সেবা'],
  [/^\/services\/\d+/, 'সেবা এডিট'],
  [/^\/services/, 'সেবা ও দর'],
  [/^\/settings/, 'সেটিংস'],
  [/^\/import/, 'ইমপোর্ট'],
];

// এসব পেজ "ভেতরের" পেজ — উপরে পেছনে যাওয়ার তীর দেখাবে
const DEEP: [RegExp, string][] = [
  [/^\/invoices\/new/, '/invoices'],
  [/^\/invoices\/\d+\/edit/, '/invoices'],
  [/^\/payments\/new/, '/payments'],
  [/^\/clients\/edit/, '/clients'],
  [/^\/services\/(new|\d+\/edit)/, '/services'],
];

export default function MobileShell({ businessName, logo, newOrders = 0, newReviews = 0 }: { businessName: string; logo: string; newOrders?: number; newReviews?: number }) {
  const alerts = newReviews; // নতুন অর্ডারের সংখ্যা “অর্ডার” ট্যাবেই দেখায়
  const pathname = usePathname();
  const router = useRouter();
  const [sheet, setSheet] = useState(false);
  const [title, setTitle] = useState('');

  // পেজের নিজের শিরোনাম (h1.page-title) উপরের বারে দেখাই
  useEffect(() => {
    setSheet(false);
    const read = () => {
      const h = document.querySelector('.app-content .page-title');
      setTitle(h?.textContent?.trim() ?? '');
    };
    read();
    const main = document.querySelector('.app-content');
    if (!main) return;
    const obs = new MutationObserver(read);
    obs.observe(main, { childList: true, subtree: true, characterData: true });
    return () => obs.disconnect();
  }, [pathname]);

  // শিট খোলা থাকলে পেছনের পেজ স্ক্রল বন্ধ
  useEffect(() => {
    document.body.classList.toggle('m-lock', sheet);
    return () => document.body.classList.remove('m-lock');
  }, [sheet]);

  const deep = DEEP.find(([re]) => re.test(pathname));
  const shownTitle = title || FALLBACK.find(([re]) => re.test(pathname))?.[1] || businessName;

  const tabActive = (href: string) => {
    if (href === '/invoices') return pathname === '/invoices' || /^\/invoices\/\d+/.test(pathname);
    if (href === '/invoices/new') return pathname.startsWith('/invoices/new');
    return pathname.startsWith(href);
  };
  const inTabs = TABS.some((t) => tabActive(t.href));

  const goBack = () => {
    if (window.history.length > 1) router.back();
    else router.push(deep ? deep[1] : '/dashboard');
  };

  return (
    <>
      <header className="m-appbar no-print">
        {deep ? (
          <button type="button" className="m-icon-btn" onClick={goBack} aria-label="পেছনে">
            <Icon name="back" size={24} />
          </button>
        ) : (
          <Link href="/dashboard" className="m-brand" aria-label={businessName}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {logo ? <img src={logo} alt="" /> : <span className="brand-mark">{businessName.trim().charAt(0) || 'D'}</span>}
          </Link>
        )}
        <div className="m-title">{shownTitle}</div>
      </header>

      <nav className="m-tabbar no-print">
        {TABS.map((t) =>
          t.fab ? (
            <Link key={t.href} href={t.href} className="m-fab" aria-label="নতুন ইনভয়েস">
              <Icon name="plus" size={26} />
            </Link>
          ) : (
            <Link key={t.href} href={t.href} className={`m-tab ${tabActive(t.href) ? 'active' : ''}`}>
              <span className="position-relative d-inline-flex">
                <Icon name={t.icon} size={22} />
                {t.href === '/orders' && newOrders > 0 && <span className="m-badge">{newOrders}</span>}
              </span>
              <span>{t.label}</span>
            </Link>
          ),
        )}
        <button type="button" className={`m-tab ${!inTabs || sheet ? 'active' : ''}`} onClick={() => setSheet(true)}>
          <span className="position-relative d-inline-flex">
            <Icon name="more" size={22} />
            {alerts > 0 && <span className="m-badge">{alerts}</span>}
          </span>
          <span>আরও</span>
        </button>
      </nav>

      <div className={`m-sheet-backdrop no-print ${sheet ? 'open' : ''}`} onClick={() => setSheet(false)} />
      <div className={`m-sheet no-print ${sheet ? 'open' : ''}`} role="dialog" aria-modal="true" aria-label="মেনু">
        <div className="m-grabber" />
        <div className="m-sheet-head">
          <span className="fw-semibold">{businessName}</span>
          <button type="button" className="btn-close" onClick={() => setSheet(false)} aria-label="বন্ধ" />
        </div>
        {groups
          .map((g) => ({ ...g, links: (g.links as NavLink[]).filter((l) => !TABS.some((t) => t.href === l.href)) }))
          .filter((g) => g.title && g.links.length > 0)
          .map((g) => (
            <div key={g.title} className="m-sheet-group">
              <div className="m-sheet-label">{g.title}</div>
              <div className="m-grid">
                {g.links.map((l) =>
                  l.external ? (
                    <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="m-tile">
                      <span className="ic"><Icon name="globe" size={22} /></span>
                      <span>ওয়েবসাইট</span>
                    </a>
                  ) : (
                    <Link key={l.href} href={l.href} className={`m-tile ${pathname.startsWith(l.href) ? 'active' : ''}`} onClick={() => setSheet(false)}>
                      <span className="ic position-relative">
                        <Icon name={l.badge === 'orders' ? 'order' : l.badge === 'reviews' ? 'star' : l.href.startsWith('/website') ? 'image' : l.icon} size={22} />
                        {l.badge === 'orders' && newOrders > 0 && <span className="m-badge">{newOrders}</span>}
                        {l.badge === 'reviews' && newReviews > 0 && <span className="m-badge">{newReviews}</span>}
                      </span>
                      <span>{l.label}</span>
                    </Link>
                  ),
                )}
              </div>
            </div>
          ))}
        <form action={logout} className="px-3 pt-2">
          <button className="btn btn-light border w-100 text-danger d-flex align-items-center justify-content-center gap-2">
            <Icon name="logout" /> লগআউট
          </button>
        </form>
      </div>
    </>
  );
}
