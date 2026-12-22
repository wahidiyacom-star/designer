import Link from 'next/link';

/** পেমেন্ট পেজের উপরের অংশ: শিরোনাম + "তালিকা" ট্যাব + "পেমেন্ট যোগ করুন" বাটন */
export default function PaymentTabs({ active, right }: { active: 'list' | 'new'; right?: React.ReactNode }) {
  return (
    <>
      <div className="page-head mb-2">
        <div className="d-flex align-items-center gap-3">
          <span style={{ width: 6, height: 38, borderRadius: 6, background: '#16a34a' }} />
          <div>
            <h1 className="page-title">পেমেন্ট গ্রহণ</h1>
            <p className="page-sub">ক্লায়েন্টের কাছ থেকে পাওয়া টাকা</p>
          </div>
        </div>
        {right}
      </div>
      <div className="page-tabs">
        <Link href="/payments" className={`tab ${active === 'list' ? 'active' : ''}`}>☰ তালিকা</Link>
        <Link href="/payments/new" className="btn btn-success fw-semibold px-3" style={active === 'new' ? { boxShadow: '0 0 0 3px #bbf7d0' } : undefined}>
          ＋ পেমেন্ট যোগ করুন
        </Link>
      </div>
    </>
  );
}
