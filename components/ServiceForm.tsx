'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { saveService } from '@/actions/services';
import { behanceProjectId, imageSrc } from '@/lib/drive';
import { formatMoney, parseNum } from '@/lib/format';
import type { Service } from '@/lib/queries';
import GalleryUpload from './GalleryUpload';
import Mockup, { MOCKUP_OPTIONS } from './site/Mockup';
import ThumbUpload from './ThumbUpload';

type Draft = Omit<Service, 'id' | 'rate' | 'compareRate' | 'views'> & { id: number | null; rate: string; compareRate: string };

const blank: Draft = {
  id: null, name: '', unit: '', rate: '', active: true, isPublic: false, description: '', imageUrl: '',
  compareRate: '', delivery: '', details: '', gallery: [], specs: '', tags: '', mockup: 'auto',
};

/** সেবা যোগ/এডিটের পুরো পেজের ফর্ম — বাঁয়ে অংশভিত্তিক ঘর, ডানে ওয়েবসাইট কার্ডের প্রিভিউ */
export default function ServiceForm({ service }: { service?: Service | null }) {
  const router = useRouter();
  const [d, setD] = useState<Draft>(
    service ? { ...service, rate: service.rate ? String(service.rate) : '', compareRate: service.compareRate ? String(service.compareRate) : '' } : blank,
  );
  const [error, setError] = useState('');
  const [pending, start] = useTransition();
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));

  const save = (again: boolean) =>
    start(async () => {
      setError('');
      const r = await saveService({
        id: d.id, name: d.name, unit: d.unit, rate: parseNum(d.rate), active: d.active, isPublic: d.isPublic,
        description: d.description, imageUrl: d.imageUrl, compareRate: parseNum(d.compareRate), delivery: d.delivery,
        details: d.details, gallery: d.gallery, specs: d.specs, tags: d.tags, mockup: d.mockup,
      });
      if (!r.ok) {
        setError(r.error ?? 'সমস্যা হয়েছে।');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (again) {
        setD(blank);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        router.refresh();
      } else router.push('/services');
    });

  const rate = parseNum(d.rate);
  const cmp = parseNum(d.compareRate);
  const off = cmp > rate && rate > 0 ? Math.round(((cmp - rate) / cmp) * 100) : 0;
  const thumb = imageSrc(d.imageUrl || d.gallery.find((u) => !behanceProjectId(u)) || '', 600);
  const features = d.description.split('\n').map((l) => l.trim()).filter(Boolean);

  return (
    <div className="row g-3">
      <div className="col-xl-8">
        {error && <div className="alert alert-danger py-2">{error}</div>}

        <div className="panel mb-3">
          <div className="panel-head"><h2>① মূল তথ্য</h2><span className="small-muted">ইনভয়েসে ব্যবহার হয়</span></div>
          <div className="panel-body">
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label">কাজের ধরন / সেবার নাম *</label>
                <input className="form-control" value={d.name} placeholder="যেমন: কভার ডিজাইন" onChange={(e) => set('name', e.target.value)} autoFocus={!d.id} />
              </div>
              <div className="col-6 col-md-2">
                <label className="form-label">একক</label>
                <input className="form-control" value={d.unit} placeholder="টি / পেজ" onChange={(e) => set('unit', e.target.value)} />
              </div>
              <div className="col-6 col-md-2">
                <label className="form-label">দর (৳)</label>
                <input inputMode="decimal" className="form-control text-end" value={d.rate} placeholder="0" onChange={(e) => set('rate', e.target.value)} />
              </div>
              <div className="col-md-2">
                <label className="form-label">আগের দাম</label>
                <input inputMode="decimal" className="form-control text-end" value={d.compareRate} placeholder="ঐচ্ছিক" onChange={(e) => set('compareRate', e.target.value)} />
              </div>
            </div>
            <div className="d-flex flex-wrap gap-4 mt-3">
              <div className="form-check form-switch">
                <input id="sf-active" className="form-check-input" type="checkbox" role="switch" checked={d.active} onChange={(e) => set('active', e.target.checked)} />
                <label htmlFor="sf-active" className="form-check-label">চালু — ইনভয়েসে সাজেশনে আসবে</label>
              </div>
              <div className="form-check form-switch">
                <input id="sf-public" className="form-check-input" type="checkbox" role="switch" checked={d.isPublic} onChange={(e) => set('isPublic', e.target.checked)} />
                <label htmlFor="sf-public" className="form-check-label">ওয়েবসাইটে প্যাকেজ হিসেবে দেখাবে</label>
              </div>
            </div>
          </div>
        </div>

        <div className={`panel mb-3 ${d.isPublic ? '' : 'svc-dim'}`}>
          <div className="panel-head"><h2>② ওয়েবসাইটের তথ্য</h2>{!d.isPublic && <span className="small-muted">ওয়েবসাইটে দেখানো বন্ধ</span>}</div>
          <div className="panel-body">
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label">কী কী পাবেন <span className="small-muted">(প্রতি লাইনে একটি)</span></label>
                <textarea className="form-control" rows={5} value={d.description} placeholder={'২টি কনসেপ্ট\n৩ বার রিভিশন\nপ্রিন্ট-রেডি ফাইল'} onChange={(e) => set('description', e.target.value)} />
              </div>
              <div className="col-md-6">
                <label className="form-label">ফাইল ও অন্যান্য তথ্য <span className="small-muted">(“লেবেল: মান”)</span></label>
                <textarea className="form-control" rows={5} value={d.specs} placeholder={'ফাইল ফরম্যাট: AI, PDF\nসাইজ: ৭ × ৩ ফুট\nকালার মোড: CMYK'} onChange={(e) => set('specs', e.target.value)} />
              </div>
              <div className="col-md-4">
                <label className="form-label">ডেলিভারি সময়</label>
                <input className="form-control" value={d.delivery} placeholder="যেমন: ২–৩ দিন" onChange={(e) => set('delivery', e.target.value)} />
              </div>
              <div className="col-md-8">
                <label className="form-label">কীওয়ার্ড <span className="small-muted">(কমা দিয়ে — সার্চে কাজে লাগে)</span></label>
                <input className="form-control" value={d.tags} placeholder="ব্যানার, banner, দোকানের ব্যানার, মাহফিল" onChange={(e) => set('tags', e.target.value)} />
              </div>
              <div className="col-12">
                <label className="form-label">বিস্তারিত বিবরণ</label>
                <textarea className="form-control" rows={5} value={d.details} placeholder="কাজের ধরন, কী কী লাগবে, কীভাবে কাজ হবে…" onChange={(e) => set('details', e.target.value)} />
              </div>
            </div>
          </div>
        </div>

        <div className={`panel mb-3 ${d.isPublic ? '' : 'svc-dim'}`}>
          <div className="panel-head"><h2>③ ছবি</h2></div>
          <div className="panel-body">
            <div className="row g-3">
              <div className="col-md-4">
                <label className="form-label">কার্ডের ছবি (থাম্বনেইল)</label>
                <ThumbUpload folder="services" value={d.imageUrl} maxWidth={1200} height={170} onChange={(u) => set('imageUrl', u)} />
                <label className="form-label mt-2">কার্ডে মকআপ</label>
                <select className="form-select" value={d.mockup} onChange={(e) => set('mockup', e.target.value)}>
                  {MOCKUP_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
                <div className="small-muted mt-1">শুধু ডিজাইনের ফাইল দিলেই কার্ডে মকআপের মতো সেজে দেখাবে।</div>
              </div>
              <div className="col-md-8">
                <label className="form-label">গ্যালারি — বড় ছবি / মকআপ <span className="small-muted">(সর্বোচ্চ ১২টি; প্রথমটি আগে দেখাবে)</span></label>
                <GalleryUpload value={d.gallery} onChange={(g) => set('gallery', g)} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="col-xl-4">
        <div className="svc-side">
          <div className="panel mb-3">
            <div className="panel-head"><h2>ওয়েবসাইটে যেভাবে দেখাবে</h2></div>
            <div className="panel-body">
              <div className="pkg-card">
                <div className="thumb position-relative">
                  {off > 0 && <span className="pkg-off">{off}% ছাড়</span>}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {thumb ? (
                    <Mockup key={thumb + d.mockup} src={thumb} kind={d.mockup} alt={d.name} />
                  ) : (
                    <span className="thumb-ph">{(d.name || 'স').charAt(0)}</span>
                  )}
                </div>
                <div className="body">
                  <div className="fw-bold fs-5">{d.name || 'সেবার নাম'}</div>
                  <div className="price">
                    {rate > 0 ? <>{formatMoney(rate)} ৳{d.unit && <span className="fs-6 fw-normal muted"> / {d.unit}</span>}</> : <span className="fs-6">দাম আলোচনা সাপেক্ষে</span>}
                    {off > 0 && <del className="ms-2 fs-6 fw-normal muted">{formatMoney(cmp)} ৳</del>}
                  </div>
                  {features.length > 0 && <div className="desc clamp">{features.join(' · ')}</div>}
                  <div className="pkg-actions">
                    <span className="btn btn-outline-primary">বিস্তারিত</span>
                    <span className="btn btn-primary">অর্ডার করুন</span>
                  </div>
                </div>
              </div>
              {!d.isPublic && <div className="small-muted mt-2 text-center">“ওয়েবসাইটে দেখাবে” চালু না করলে এটি সাইটে আসবে না।</div>}
            </div>
          </div>
          <div className="panel panel-body d-grid gap-2">
            <button className="btn btn-primary btn-lg" disabled={pending} onClick={() => save(false)}>{pending ? 'সেভ হচ্ছে…' : d.id ? '✓ আপডেট করুন' : '✓ সেভ করুন'}</button>
            {!d.id && <button className="btn btn-outline-primary" disabled={pending} onClick={() => save(true)}>সেভ করে আরেকটি যোগ করুন</button>}
            <div className="d-flex gap-2">
              <Link href="/services" className="btn btn-light border flex-fill">বাতিল</Link>
              {d.id && d.isPublic && d.active && <a href={`/package/${d.id}`} target="_blank" rel="noreferrer" className="btn btn-light border flex-fill">↗ সাইটে দেখুন</a>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
