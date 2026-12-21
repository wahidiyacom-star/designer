'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';

type LinkItem = { href: string; label: string; variant?: string };

/** প্রিন্ট পেজের উপরের বাটন; auto হলে পেজ খুলেই প্রিন্ট ডায়ালগ আসে */
export default function PrintToolbar({ auto, links, message }: { auto?: boolean; links: LinkItem[]; message?: string }) {
  const done = useRef(false);
  useEffect(() => {
    if (auto && !done.current) {
      done.current = true;
      const t = setTimeout(() => window.print(), 400); // ফন্ট লোড হওয়ার সময়
      return () => clearTimeout(t);
    }
  }, [auto]);

  return (
    <div className="print-toolbar no-print px-2">
      {message && <div className="alert alert-success py-2 mb-2">{message}</div>}
      <div className="d-flex flex-wrap gap-2">
        <button className="btn btn-primary" onClick={() => window.print()}>🖨️ প্রিন্ট করুন</button>
        {links.map((l) => (
          <Link key={l.href + l.label} href={l.href} className={`btn btn-${l.variant ?? 'outline-secondary'}`}>{l.label}</Link>
        ))}
      </div>
    </div>
  );
}
