import type { Settings } from '@/lib/settings';

/** প্রিন্ট ডকুমেন্টের উপরের অংশ — বাম পাশে ব্র্যান্ড, ডান পাশে ডকুমেন্টের নাম */
export default function DocHeader({ s, title, number, children }: { s: Settings; title: string; number?: string; children?: React.ReactNode }) {
  const contact = [s.address, s.phone, s.email, s.website].filter(Boolean);
  return (
    <div className="doc-head">
      <div>
        <div className="doc-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {s.logo ? <img src={s.logo} alt="" /> : <span className="brand-mark">{s.businessName.trim().charAt(0) || 'D'}</span>}
          <div>
            <div className="bname">{s.businessName}</div>
            {s.tagline && <div className="btag">{s.tagline}</div>}
          </div>
        </div>
        {contact.length > 0 && <div className="doc-contact">{contact.map((c, i) => <div key={i}>{c}</div>)}</div>}
      </div>
      <div className="doc-title">
        <div className="t">{title}</div>
        {number && <div className="no">{number}</div>}
        {children}
      </div>
    </div>
  );
}
