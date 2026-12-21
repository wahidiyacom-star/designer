'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { saveClient } from '@/actions/customers';

type Init = { mobile: string; name: string; company: string; email: string; address: string };

export default function ClientForm({ initial, isEdit }: { initial: Init; isEdit: boolean }) {
  const router = useRouter();
  const [f, setF] = useState(initial);
  const [error, setError] = useState('');
  const [pending, start] = useTransition();
  const set = (k: keyof Init) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  function submit() {
    setError('');
    start(async () => {
      const r = await saveClient({ originalMobile: isEdit ? initial.mobile : null, ...f });
      if (!r.ok) return setError(r.error);
      router.push(`/ledger?mobile=${r.mobile}`);
    });
  }

  return (
    <div className="panel" style={{ maxWidth: 760 }}>
      <div className="panel-body row g-3">
        <div className="col-md-6"><label className="form-label">ক্লায়েন্টের নাম *</label><input className="form-control" value={f.name} onChange={set('name')} /></div>
        <div className="col-md-6"><label className="form-label">মোবাইল নম্বর *</label><input type="tel" className="form-control" value={f.mobile} onChange={set('mobile')} placeholder="01XXXXXXXXX" /></div>
        <div className="col-md-6"><label className="form-label">প্রতিষ্ঠান</label><input className="form-control" value={f.company} onChange={set('company')} /></div>
        <div className="col-md-6"><label className="form-label">ইমেইল</label><input type="email" className="form-control" value={f.email} onChange={set('email')} /></div>
        <div className="col-12"><label className="form-label">ঠিকানা</label><textarea className="form-control" rows={2} value={f.address} onChange={set('address')} /></div>
        {isEdit && f.mobile !== initial.mobile && (
          <div className="col-12"><div className="alert alert-warning py-2 mb-0">মোবাইল নম্বর বদলালে এই ক্লায়েন্টের সব ইনভয়েস ও পেমেন্ট নতুন নম্বরে চলে যাবে।</div></div>
        )}
        {error && <div className="col-12"><div className="alert alert-danger py-2 mb-0">{error}</div></div>}
        <div className="col-12 d-flex justify-content-end gap-2">
          <button className="btn btn-light" onClick={() => router.back()} disabled={pending}>বাতিল</button>
          <button className="btn btn-primary px-4" onClick={submit} disabled={pending}>{pending ? 'সেভ হচ্ছে…' : 'সেভ করুন'}</button>
        </div>
      </div>
    </div>
  );
}
