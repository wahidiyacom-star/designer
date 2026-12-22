'use client';

import { useState, useTransition } from 'react';
import { submitReview } from '@/actions/reviews';

const LABEL = ['', 'খারাপ', 'চলনসই', 'ভালো', 'খুব ভালো', 'অসাধারণ'];

export default function ReviewForm({ serviceId, defaultName = '', defaultMobile = '' }: { serviceId: number; defaultName?: string; defaultMobile?: string }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [name, setName] = useState(defaultName);
  const [mobile, setMobile] = useState(defaultMobile);
  const [comment, setComment] = useState('');
  const [trap, setTrap] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  if (msg?.ok) {
    return <div className="alert alert-success mb-0">✓ ধন্যবাদ! আপনার রিভিউ পেয়েছি — যাচাইয়ের পর এখানে দেখাবে।</div>;
  }
  if (!open) {
    return (
      <button type="button" className="btn btn-outline-primary" onClick={() => setOpen(true)}>
        ★ রিভিউ দিন
      </button>
    );
  }

  const send = () =>
    start(async () => {
      setMsg(null);
      const r = await submitReview({ serviceId, name, mobile, rating, comment, website: trap });
      setMsg(r.ok ? { ok: true, text: '' } : { ok: false, text: r.error });
    });

  const shown = hover || rating;
  return (
    <div className="rv-form">
      <div className="mb-2">
        <div className="small-muted mb-1">আপনার রেটিং *</div>
        <div className="rv-pick" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((k) => (
            <button type="button" key={k} className={k <= shown ? 'on' : ''} onMouseEnter={() => setHover(k)} onClick={() => setRating(k)} aria-label={`${k} তারকা`}>★</button>
          ))}
          <span className="ms-2 small">{LABEL[shown]}</span>
        </div>
      </div>
      <div className="row g-2">
        <div className="col-md-6">
          <input className="form-control" value={name} placeholder="আপনার নাম *" onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="col-md-6">
          <input className="form-control" value={mobile} inputMode="tel" placeholder="মোবাইল নম্বর * (প্রকাশ হবে না)" onChange={(e) => setMobile(e.target.value)} />
        </div>
        <div className="col-12">
          <textarea className="form-control" rows={3} value={comment} placeholder="কাজ কেমন লেগেছে? (ঐচ্ছিক)" onChange={(e) => setComment(e.target.value)} />
        </div>
        <input type="text" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} className="d-none" aria-hidden />
      </div>
      {msg && !msg.ok && <div className="alert alert-danger py-2 mt-2 mb-0">{msg.text}</div>}
      <div className="d-flex gap-2 mt-2">
        <button type="button" className="btn btn-primary" disabled={pending} onClick={send}>{pending ? 'পাঠানো হচ্ছে…' : 'রিভিউ পাঠান'}</button>
        <button type="button" className="btn btn-light border" onClick={() => setOpen(false)}>বাতিল</button>
      </div>
      <div className="small-muted mt-2">মোবাইল নম্বর শুধু যাচাইয়ের জন্য — ওয়েবসাইটে দেখানো হবে না।</div>
    </div>
  );
}
