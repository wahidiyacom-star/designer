'use client';

import Link from 'next/link';

type LinkItem = { href: string; label: string; primary?: boolean };

/** প্রিন্ট পেজের উপরের বাটন (প্রিন্টে দেখাবে না) */
export default function PrintToolbar({ links, message, extra }: { links: LinkItem[]; message?: string; extra?: React.ReactNode }) {
  return (
    <div className="print-toolbar no-print">
      {message && <div className="alert alert-success py-2 mb-2">✓ {message}</div>}
      <div className="d-flex flex-wrap gap-2 align-items-center">
        <button className="btn btn-primary" onClick={() => window.print()}>🖨️ প্রিন্ট / PDF</button>
        {extra}
        {links.map((l) => (
          <Link key={l.href + l.label} href={l.href} className={`btn ${l.primary ? 'btn-outline-primary' : 'btn-light border'}`}>{l.label}</Link>
        ))}
        <span className="small-muted ms-auto">PDF বানাতে প্রিন্ট ডায়ালগে “Save as PDF” বাছুন</span>
      </div>
    </div>
  );
}
