'use client';

import { useRef, useState } from 'react';

type Summary = {
  customers: number;
  vouchers: number;
  items: number;
  payments: number;
  linkedPayments: number;
  totalBill: number;
  totalPaid: number;
  warnings: string[];
  warningCount: number;
  sample: { no: number; date: string; mobile: string; net: number }[];
};

export default function ImportForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState<Summary | null>(null);
  const [done, setDone] = useState(false);

  async function send(dryRun: boolean) {
    if (!formRef.current) return;
    const fd = new FormData(formRef.current);
    fd.set('dryRun', dryRun ? '1' : '0');
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/import', { method: 'POST', body: fd });
      const json = await res.json().catch(() => ({ error: 'সার্ভার থেকে ঠিক উত্তর আসেনি (ফাইল কি ৪ MB-এর বেশি?)' }));
      if (!res.ok || json.error) throw new Error(json.error || 'সমস্যা হয়েছে।');
      setSummary(json.summary);
      setDone(!dryRun);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'সমস্যা হয়েছে।');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={(e) => e.preventDefault()} onChange={() => { setSummary(null); setDone(false); }}>
      <div className="row g-3">
        <div className="col-md-5">
          <label className="form-label fw-semibold">১. ইনভয়েস শিট (Sheet1) — CSV</label>
          <input type="file" name="invoices" accept=".csv,text/csv" className="form-control" required />
        </div>
        <div className="col-md-4">
          <label className="form-label fw-semibold">২. পেমেন্ট শিট (Payments) — CSV</label>
          <input type="file" name="payments" accept=".csv,text/csv" className="form-control" />
        </div>
        <div className="col-md-3">
          <label className="form-label fw-semibold">শিটে তারিখের ধরন</label>
          <select name="dateOrder" className="form-select" defaultValue="DMY">
            <option value="DMY">দিন/মাস/বছর (21/12/2026)</option>
            <option value="MDY">মাস/দিন/বছর (12/21/2026)</option>
          </select>
        </div>
      </div>

      <div className="d-flex gap-2 mt-3">
        <button type="button" className="btn btn-outline-primary" disabled={busy} onClick={() => send(true)}>
          {busy && !summary ? 'পরীক্ষা হচ্ছে…' : 'আগে যাচাই করুন (কিছু সেভ হবে না)'}
        </button>
        {summary && !done && (
          <button
            type="button"
            className="btn btn-success"
            disabled={busy}
            onClick={() => confirm(`${summary.vouchers}টি ইনভয়েস ও ${summary.payments}টি জমা ডাটাবেসে তোলা হবে। নিশ্চিত?`) && send(false)}
          >
            {busy ? 'ইমপোর্ট হচ্ছে…' : 'ঠিক আছে, ইমপোর্ট করুন'}
          </button>
        )}
      </div>

      {error && <div className="alert alert-danger mt-3">{error}</div>}

      {summary && (
        <div className={`alert mt-3 ${done ? 'alert-success' : 'alert-info'}`}>
          <div className="fw-bold mb-1">{done ? '✅ ইমপোর্ট সম্পন্ন হয়েছে' : 'যাচাইয়ের ফলাফল (এখনো সেভ হয়নি)'}</div>
          <div>কাস্টমার: {summary.customers} জন · ইনভয়েস: {summary.vouchers}টি · আইটেম: {summary.items}টি</div>
          <div>পেমেন্ট: {summary.payments}টি (এর মধ্যে ইনভয়েসের সাথে যুক্ত: {summary.linkedPayments}টি)</div>
          <div>মোট বিল: {summary.totalBill.toLocaleString('en-IN')} ৳ · মোট জমা: {summary.totalPaid.toLocaleString('en-IN')} ৳ · বাকি: {(summary.totalBill - summary.totalPaid).toLocaleString('en-IN')} ৳</div>
          {summary.sample.length > 0 && (
            <div className="small mt-2">
              নমুনা: {summary.sample.map((s) => `#${s.no} (${s.date}, ${s.mobile}, ${s.net}৳)`).join(' · ')}
            </div>
          )}
          {summary.warningCount > 0 && (
            <details className="mt-2">
              <summary className="text-danger">{summary.warningCount}টি সতর্কবার্তা দেখুন</summary>
              <ul className="small mb-0 mt-1">{summary.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
            </details>
          )}
        </div>
      )}
    </form>
  );
}
