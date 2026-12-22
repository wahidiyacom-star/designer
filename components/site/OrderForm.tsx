'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { submitOrder } from '@/actions/order';
import DateInput from '@/components/DateInput';

export default function OrderForm({ services, initialService }: { services: string[]; initialService: string }) {
  const router = useRouter();
  const [f, setF] = useState({
    name: '',
    mobile: '',
    email: '',
    company: '',
    service: initialService,
    details: '',
    referenceLink: '',
    budget: '',
    deadline: '',
    website: '',
  });
  const [error, setError] = useState('');
  const [pending, start] = useTransition();
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    start(async () => {
      const r = await submitOrder(f);
      if (!r.ok) return setError(r.error);
      router.push(`/order/done?no=${r.orderNo}`);
    });
  }

  const options = services.includes(initialService) || !initialService ? services : [initialService, ...services];

  return (
    <form className="panel panel-body order-card" onSubmit={submit} noValidate>
      <div className="row g-3">
        <div className="col-md-6"><label className="form-label">আপনার নাম *</label><input className="form-control" value={f.name} onChange={set('name')} autoComplete="name" /></div>
        <div className="col-md-6"><label className="form-label">মোবাইল নম্বর (WhatsApp) *</label><input className="form-control" type="tel" inputMode="tel" placeholder="01XXXXXXXXX" value={f.mobile} onChange={set('mobile')} autoComplete="tel" /></div>
        <div className="col-md-6"><label className="form-label">প্রতিষ্ঠান / প্রকাশনী</label><input className="form-control" value={f.company} onChange={set('company')} /></div>
        <div className="col-md-6"><label className="form-label">ইমেইল</label><input className="form-control" type="email" value={f.email} onChange={set('email')} autoComplete="email" /></div>

        <div className="col-12">
          <label className="form-label">কোন কাজ?</label>
          <select className="form-select" value={f.service} onChange={set('service')}>
            <option value="">— বাছুন —</option>
            {options.map((s) => <option key={s} value={s}>{s}</option>)}
            <option value="অন্য কাজ">অন্য কাজ</option>
          </select>
        </div>
        <div className="col-12">
          <label className="form-label">কাজের বিবরণ *</label>
          <textarea className="form-control" rows={5} value={f.details} onChange={set('details')}
            placeholder="যেমন: বইয়ের নাম, কতগুলো, সাইজ, রং, কী লেখা থাকবে, কেমন ডিজাইন চান…" />
        </div>
        <div className="col-12">
          <label className="form-label">দরকারি ফাইলের লিংক (Google Drive)</label>
          <input className="form-control" value={f.referenceLink} onChange={set('referenceLink')} placeholder="https://drive.google.com/…" />
          <div className="small-muted mt-1">লেখা, ছবি বা পছন্দের নমুনা Google Drive-এ রেখে “Anyone with the link” করে শেয়ার করুন, তারপর লিংক দিন।</div>
        </div>
        <div className="col-md-6"><label className="form-label">বাজেট (ঐচ্ছিক)</label><input className="form-control" value={f.budget} onChange={set('budget')} placeholder="যেমন: ২০০০ টাকা" /></div>
        <div className="col-md-6"><label className="form-label">কবের মধ্যে দরকার (ঐচ্ছিক)</label><DateInput value={f.deadline} onChange={(v) => setF({ ...f, deadline: v })} /></div>

        <div className="hp-field" aria-hidden="true">
          <label>Website<input tabIndex={-1} autoComplete="off" value={f.website} onChange={set('website')} /></label>
        </div>

        {error && <div className="col-12"><div className="alert alert-danger py-2 mb-0">{error}</div></div>}
        <div className="col-12">
          <button className="btn btn-primary btn-lg w-100" disabled={pending}>
            {pending ? <><span className="spinner-border spinner-border-sm me-2" />পাঠানো হচ্ছে…</> : 'অর্ডার পাঠান'}
          </button>
          <div className="small-muted text-center mt-2">অর্ডার পাঠালে কোনো টাকা কাটবে না — আমরা যোগাযোগ করে দাম ও সময় জানাব।</div>
        </div>
      </div>
    </form>
  );
}
