'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Icon from '../Icon';

export type TabItem = { href: string; label: string; icon: string; external?: boolean; fab?: boolean };

/** ওয়েবসাইট ও ক্লায়েন্ট পোর্টালের জন্য মোবাইলের নিচের ট্যাব বার (ডেস্কটপে লুকানো)। */
export default function MobileTabbar({ items }: { items: TabItem[] }) {
  const pathname = usePathname();
  const active = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href.split('#')[0]) && !href.includes('#'));
  return (
    <nav className="m-tabbar no-print">
      {items.map((t) => {
        const inner = t.fab ? (
          <Icon name={t.icon} size={26} />
        ) : (
          <>
            <Icon name={t.icon} size={22} />
            <span>{t.label}</span>
          </>
        );
        const cls = t.fab ? 'm-fab' : `m-tab ${active(t.href) ? 'active' : ''}`;
        return t.external ? (
          <a key={t.href} href={t.href} target="_blank" rel="noreferrer" className={cls} aria-label={t.label}>{inner}</a>
        ) : (
          <Link key={t.href} href={t.href} className={cls} aria-label={t.label}>{inner}</Link>
        );
      })}
    </nav>
  );
}
