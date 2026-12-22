'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { changeReview, removeReview, replyReview } from '@/actions/reviews';
import type { Review } from '@/lib/reviews';
import { formatDate } from '@/lib/format';
import Stars from './site/Stars';

export default function ReviewAdmin({ r }: { r: Review }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [reply, setReply] = useState(r.reply);
  const [showReply, setShowReply] = useState(false);
  const run = (fn: () => Promise<unknown>) => start(async () => { await fn(); router.refresh(); });

  return (
    <div className={`panel panel-body mb-2 rv-admin st-${r.status}`}>
      <div className="d-flex flex-wrap align-items-center gap-2">
        <Stars value={r.rating} size={16} />
        <b>{r.name}</b>
        <a href={`tel:${r.mobile}`} className="small">{r.mobile}</a>
        {r.verified && <span className="rv-verified">✓ ক্লায়েন্ট</span>}
        <span className="small-muted">· {formatDate(r.createdAt)}</span>
        <a href={`/package/${r.serviceId}#reviews`} target="_blank" rel="noreferrer" className="ms-auto small">{r.serviceName} ↗</a>
      </div>
      {r.comment ? <p className="mb-2 mt-2" style={{ whiteSpace: 'pre-line' }}>{r.comment}</p> : <p className="muted small mt-2 mb-2">(মন্তব্য নেই, শুধু রেটিং)</p>}
      {r.reply && !showReply && <div className="rv-reply mb-2"><b>আপনার উত্তর:</b> {r.reply}</div>}
      {showReply && (
        <div className="mb-2">
          <textarea className="form-control" rows={2} value={reply} placeholder="ধন্যবাদ জানিয়ে উত্তর লিখুন — ওয়েবসাইটে রিভিউয়ের নিচে দেখাবে" onChange={(e) => setReply(e.target.value)} />
          <div className="d-flex gap-2 mt-2">
            <button className="btn btn-sm btn-primary" disabled={pending} onClick={() => run(async () => { await replyReview(r.id, reply); setShowReply(false); })}>উত্তর সেভ</button>
            <button className="btn btn-sm btn-light border" onClick={() => setShowReply(false)}>বাতিল</button>
          </div>
        </div>
      )}
      <div className="d-flex flex-wrap gap-2">
        {r.status !== 'approved' && <button className="btn btn-sm btn-success" disabled={pending} onClick={() => run(() => changeReview(r.id, 'approved'))}>✓ অনুমোদন (দেখাবে)</button>}
        {r.status !== 'hidden' && <button className="btn btn-sm btn-light border" disabled={pending} onClick={() => run(() => changeReview(r.id, 'hidden'))}>লুকান</button>}
        {!showReply && <button className="btn btn-sm btn-light border" onClick={() => setShowReply(true)}>{r.reply ? 'উত্তর বদলান' : '↩ উত্তর দিন'}</button>}
        <button className="btn btn-sm btn-light border text-danger ms-auto" disabled={pending} onClick={() => confirm('রিভিউটি একেবারে মুছবেন?') && run(() => removeReview(r.id))}>মুছুন</button>
      </div>
    </div>
  );
}
