'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { setOrderStatus } from '@/actions/site';
import WhatsAppButton from '@/components/WhatsAppButton';
import { openLink } from '@/lib/drive';
import { formatDate } from '@/lib/format';

export type OrderView = {
  id: number;
  orderNo: number;
  name: string;
  mobile: string;
  email: string;
  company: string;
  service: string;
  details: string;
  referenceLink: string;
  budget: string;
  deadline: string | null;
  status: 'new' | 'contacted' | 'converted' | 'cancelled';
  adminNote: string;
  voucherNo: number | null;
  createdAt: string;
};

export const ORDER_STATUS: Record<OrderView['status'], { label: string; cls: string }> = {
  new: { label: 'নতুন', cls: 'st-overdue' },
  contacted: { label: 'যোগাযোগ হয়েছে', cls: 'st-partial' },
  converted: { label: 'ইনভয়েস হয়েছে', cls: 'st-paid' },
  cancelled: { label: 'বাতিল', cls: 'st-unpaid' },
};

export default function OrderRow({ o, businessName, invoicePrefix }: { o: OrderView; businessName: string; invoicePrefix: string }) {
  const router = useRouter();
  const [note, setNote] = useState(o.adminNote);
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(o.status === 'new');

  const change = (status: OrderView['status']) =>
    start(async () => {
      const r = await setOrderStatus(o.id, status, note);
      if (!r.ok) alert(r.error);
      else router.refresh();
    });

  const waText = `আসসালামু আলাইকুম ${o.name},\n${businessName}-এ আপনার অর্ডার (নং ${o.orderNo}) পেয়েছি।${o.service ? `\nকাজ: ${o.service}` : ''}\n\nবিস্তারিত জানতে আপনার সাথে কথা বলতে চাই।`;

  return (
    <div className={`panel mb-2 ${o.status === 'new' ? 'border-danger-subtle' : ''}`}>
      <div className="panel-body py-3">
        <div className="d-flex flex-wrap align-items-start gap-3">
          <div className="me-auto" style={{ minWidth: 220 }}>
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <span className="fw-bold">#{o.orderNo}</span>
              <span className={`badge-status ${ORDER_STATUS[o.status].cls}`}>{ORDER_STATUS[o.status].label}</span>
              <span className="small-muted">{o.createdAt}</span>
            </div>
            <div className="fs-6 fw-semibold mt-1">{o.name}{o.company && <span className="muted fw-normal"> — {o.company}</span>}</div>
            <div className="small-muted">{[o.mobile, o.email].filter(Boolean).join(' · ')}</div>
          </div>
          <div style={{ minWidth: 180 }}>
            <div className="small-muted">কাজ</div>
            <div className="fw-medium">{o.service || '—'}</div>
            {(o.budget || o.deadline) && (
              <div className="small-muted mt-1">{[o.budget && `বাজেট: ${o.budget}`, o.deadline && `সময়: ${formatDate(o.deadline)}`].filter(Boolean).join(' · ')}</div>
            )}
          </div>
          <div className="d-flex flex-wrap gap-1 align-items-start">
            <WhatsAppButton variant="icon" phones={[{ label: 'ক্লায়েন্ট', phone: o.mobile }]} text={waText} />
            {o.voucherNo ? (
              <Link className="btn btn-sm btn-outline-success" href={`/print/invoice/${o.voucherNo}`}>{invoicePrefix}{o.voucherNo}</Link>
            ) : (
              <Link className="btn btn-sm btn-primary" href={`/invoices/new?order=${o.id}`}>ইনভয়েস তৈরি</Link>
            )}
            <button className="btn btn-sm btn-light border" onClick={() => setOpen((x) => !x)}>{open ? 'লুকান' : 'বিস্তারিত'}</button>
          </div>
        </div>

        {open && (
          <div className="mt-3 pt-3 border-top">
            <div className="small-muted">কাজের বিবরণ</div>
            <div style={{ whiteSpace: 'pre-line' }} className="mb-2">{o.details}</div>
            {o.referenceLink && (
              <div className="mb-2">
                <a href={openLink(o.referenceLink)} target="_blank" rel="noreferrer">📎 ক্লায়েন্টের পাঠানো ফাইল দেখুন ↗</a>
              </div>
            )}
            <div className="row g-2 align-items-end">
              <div className="col-md-7">
                <label className="form-label">নিজের নোট (ক্লায়েন্ট দেখবে না)</label>
                <input className="form-control form-control-sm" value={note} onChange={(e) => setNote(e.target.value)} placeholder="যেমন: দাম ১৫০০ বলেছি, রবিবার জানাবে" />
              </div>
              <div className="col-md-5 d-flex flex-wrap gap-1">
                {(['new', 'contacted', 'cancelled'] as const).map((st) => (
                  <button key={st} className={`btn btn-sm ${o.status === st ? 'btn-dark' : 'btn-light border'}`} disabled={pending} onClick={() => change(st)}>
                    {ORDER_STATUS[st].label}
                  </button>
                ))}
                <button className="btn btn-sm btn-outline-primary" disabled={pending} onClick={() => change(o.status)}>নোট সেভ</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
