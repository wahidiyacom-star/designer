'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { addStarterServices, deleteService, saveService, toggleService, toggleServicePublic } from '@/actions/services';
import GalleryUpload from './GalleryUpload';
import ThumbUpload from './ThumbUpload';
import { formatMoney, parseNum } from '@/lib/format';

type Svc = { id: number; name: string; unit: string; rate: number; active: boolean; isPublic: boolean; description: string; imageUrl: string; compareRate: number; delivery: string; details: string; gallery: string[]; specs: string; tags: string };
type Draft = { id: number | null; name: string; unit: string; rate: string; active: boolean; isPublic: boolean; description: string; imageUrl: string; compareRate: string; delivery: string; details: string; gallery: string[]; specs: string; tags: string };

const blank: Draft = { id: null, name: '', unit: '', rate: '', active: true, isPublic: false, description: '', imageUrl: '', compareRate: '', delivery: '', details: '', gallery: [], specs: '', tags: '' };

export default function ServiceManager({ services }: { services: Svc[] }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>(blank);
  const [error, setError] = useState('');
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    start(async () => {
      setError('');
      const r = await fn();
      if (!r.ok) return setError(r.error ?? 'সমস্যা হয়েছে।');
      after?.();
      router.refresh();
    });

  const submit = () =>
    run(
      () =>
        saveService({
          id: draft.id, name: draft.name, unit: draft.unit, rate: parseNum(draft.rate), active: draft.active, isPublic: draft.isPublic,
          description: draft.description, imageUrl: draft.imageUrl, compareRate: parseNum(draft.compareRate), delivery: draft.delivery,
          details: draft.details, gallery: draft.gallery, specs: draft.specs, tags: draft.tags,
        }),
      () => setDraft(blank),
    );

  return (
    <div className="row g-3">
      <div className="col-lg-4">
        <div className="panel">
          <div className="panel-head"><h2>{draft.id ? 'এডিট' : 'নতুন কাজের ধরন'}</h2></div>
          <div className="panel-body">
            <label className="form-label">কাজের ধরন / সেবা *</label>
            <input className="form-control mb-3" value={draft.name} placeholder="যেমন: কভার ডিজাইন" onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            <div className="row g-2 mb-3">
              <div className="col-5">
                <label className="form-label">একক</label>
                <input className="form-control" value={draft.unit} placeholder="টি / পেজ" onChange={(e) => setDraft({ ...draft, unit: e.target.value })} />
              </div>
              <div className="col-7">
                <label className="form-label">দর (৳)</label>
                <input inputMode="decimal" className="form-control text-end" value={draft.rate} placeholder="0" onChange={(e) => setDraft({ ...draft, rate: e.target.value })} />
              </div>
            </div>
            <div className="form-check mb-3">
              <input id="svc-active" type="checkbox" className="form-check-input" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} />
              <label htmlFor="svc-active" className="form-check-label">ইনভয়েসে সাজেশন হিসেবে দেখাবে</label>
            </div>
            <div className="form-check mb-2">
              <input id="svc-public" type="checkbox" className="form-check-input" checked={draft.isPublic} onChange={(e) => setDraft({ ...draft, isPublic: e.target.checked })} />
              <label htmlFor="svc-public" className="form-check-label">ওয়েবসাইটে প্যাকেজ হিসেবে দেখাবে</label>
            </div>
            {draft.isPublic && (
              <div className="border rounded-3 p-2 mb-3 bg-light">
                <label className="form-label">কার্ডের ছবি (থাম্বনেইল)</label>
                <ThumbUpload folder="services" value={draft.imageUrl} maxWidth={900} height={130} onChange={(u) => setDraft({ ...draft, imageUrl: u })} />
                <div className="row g-2 mt-1">
                  <div className="col-6">
                    <label className="form-label">আগের দাম (ঐচ্ছিক)</label>
                    <input inputMode="decimal" className="form-control form-control-sm text-end" value={draft.compareRate} placeholder="কেটে দেখাবে" onChange={(e) => setDraft({ ...draft, compareRate: e.target.value })} />
                  </div>
                  <div className="col-6">
                    <label className="form-label">ডেলিভারি সময়</label>
                    <input className="form-control form-control-sm" value={draft.delivery} placeholder="যেমন: ২–৩ দিন" onChange={(e) => setDraft({ ...draft, delivery: e.target.value })} />
                  </div>
                </div>
                <label className="form-label mt-2">কী কী পাবেন <span className="small-muted">(প্রতি লাইনে একটি)</span></label>
                <textarea className="form-control form-control-sm" rows={4} value={draft.description} placeholder={'২টি কনসেপ্ট\n৩ বার রিভিশন\nপ্রিন্ট-রেডি ফাইল'} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
                <label className="form-label mt-2">বিস্তারিত বিবরণ</label>
                <textarea className="form-control form-control-sm" rows={4} value={draft.details} placeholder="কাজের ধরন, কী কী লাগবে, কীভাবে কাজ হবে…" onChange={(e) => setDraft({ ...draft, details: e.target.value })} />
                <label className="form-label mt-2">ফাইল ও অন্যান্য তথ্য <span className="small-muted">(প্রতি লাইনে “লেবেল: মান”)</span></label>
                <textarea className="form-control form-control-sm" rows={3} value={draft.specs} placeholder={'ফাইল ফরম্যাট: AI, PDF\nসাইজ: ৭ × ৩ ফুট\nকালার মোড: CMYK'} onChange={(e) => setDraft({ ...draft, specs: e.target.value })} />
                <label className="form-label mt-2">কীওয়ার্ড <span className="small-muted">(কমা দিয়ে)</span></label>
                <input className="form-control form-control-sm" value={draft.tags} placeholder="ব্যানার, দোকানের ব্যানার, মাহফিল" onChange={(e) => setDraft({ ...draft, tags: e.target.value })} />
                <label className="form-label mt-2">গ্যালারি — বড় ছবি / মকআপ</label>
                <GalleryUpload value={draft.gallery} onChange={(g) => setDraft({ ...draft, gallery: g })} />
              </div>
            )}
            {error && <div className="alert alert-danger py-2">{error}</div>}
            <div className="d-flex gap-2">
              <button className="btn btn-primary flex-fill" disabled={pending} onClick={submit}>{draft.id ? 'আপডেট' : 'যোগ করুন'}</button>
              {draft.id && <button className="btn btn-light" onClick={() => setDraft(blank)}>বাতিল</button>}
            </div>
          </div>
        </div>
      </div>

      <div className="col-lg-8">
        <div className="panel">
          <div className="panel-head"><h2>সেবার তালিকা</h2><span className="small-muted">{services.filter((x) => x.active).length}টি চালু · মোট {services.length}টি</span></div>
          {services.length === 0 ? (
            <div className="text-center py-5">
              <p className="muted mb-3">এখনো কোনো সেবা যোগ করা হয়নি।</p>
              <button className="btn btn-outline-primary" disabled={pending} onClick={() => run(addStarterServices)}>সাধারণ ডিজাইন সেবাগুলো যোগ করুন</button>
              <div className="small-muted mt-2">(দর ০ থাকবে — পরে নিজের দর বসিয়ে নেবেন)</div>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-clean">
                <thead><tr><th style={{ width: 70 }}>সক্রিয়</th><th>কাজের ধরন</th><th>একক</th><th className="num">দর</th><th style={{ width: 90 }}>ওয়েবসাইটে</th><th></th></tr></thead>
                <tbody>
                  {services.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <div className="form-check form-switch m-0" title={s.active ? 'চালু — ইনভয়েসে সাজেশনে আসবে' : 'বন্ধ — ইনভয়েসে সাজেশনে আসবে না'}>
                          <input
                            className="form-check-input"
                            type="checkbox"
                            role="switch"
                            checked={s.active}
                            disabled={pending}
                            onChange={(e) => run(() => toggleService(s.id, e.target.checked))}
                            aria-label={`${s.name} চালু/বন্ধ`}
                          />
                        </div>
                      </td>
                      <td className={`fw-medium ${s.active ? '' : 'opacity-50'}`}>{s.name}{!s.active && <span className="small-muted"> (বন্ধ)</span>}</td>
                      <td>{s.unit || '—'}</td>
                      <td className={`num ${s.rate === 0 ? 'text-danger' : ''}`}>{s.rate === 0 ? 'দর বসানো হয়নি' : `${formatMoney(s.rate)} ৳`}</td>
                      <td>
                        <div className="form-check form-switch m-0" title="ওয়েবসাইটে প্যাকেজ হিসেবে দেখাবে">
                          <input className="form-check-input" type="checkbox" role="switch" checked={s.isPublic} disabled={pending}
                            onChange={(e) => run(() => toggleServicePublic(s.id, e.target.checked))} aria-label={`${s.name} ওয়েবসাইটে দেখাবে`} />
                        </div>
                      </td>
                      <td className="text-end text-nowrap">
                        <button className="btn btn-sm btn-light" onClick={() => { setDraft({ ...s, rate: String(s.rate), compareRate: s.compareRate ? String(s.compareRate) : '' }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>এডিট</button>{' '}
                        <button className="btn btn-sm btn-light text-danger" disabled={pending}
                          onClick={() => confirm(`"${s.name}" সেবাটি তালিকা থেকে মুছবেন? আগের ইনভয়েসে কোনো প্রভাব পড়বে না।`) && run(() => deleteService(s.id))}>মুছুন</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
