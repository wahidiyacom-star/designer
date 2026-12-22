import Link from 'next/link';

/** সেবা পেজের উপরের অংশ: শিরোনাম + "তালিকা" ট্যাব + "নতুন সেবা" বাটন (ERP আইটেম পেজের মতো) */
export default function ServiceTabs({ active, title, right }: { active: 'list' | 'new' | 'edit'; title?: string; right?: React.ReactNode }) {
  return (
    <>
      <div className="page-head mb-2">
        <div className="d-flex align-items-center gap-3">
          <span style={{ width: 6, height: 38, borderRadius: 6, background: 'var(--accent)' }} />
          <div>
            <h1 className="page-title">{title ?? 'সেবা ও দর'}</h1>
            <p className="page-sub">কাজের ধরন, দর, আর ওয়েবসাইটের প্যাকেজ</p>
          </div>
        </div>
        {right}
      </div>
      <div className="page-tabs">
        <Link href="/services" className={`tab ${active === 'list' ? 'active' : ''}`}>☰ তালিকা</Link>
        {active === 'edit' && <span className="tab active">✎ এডিট</span>}
        <Link href="/services/new" className="btn btn-primary fw-semibold px-3" style={active === 'new' ? { boxShadow: '0 0 0 3px var(--accent-soft)' } : undefined}>
          ＋ নতুন সেবা
        </Link>
      </div>
    </>
  );
}
