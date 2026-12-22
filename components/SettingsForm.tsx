'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { saveSettings, type SettingsPayload } from '@/actions/settings';
import BannerEditor from './BannerEditor';

/** ছবি ব্রাউজারেই ছোট করে (সর্বোচ্চ ৪০০px) data URL বানায় */
function resizeImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const max = 400;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => reject(new Error('ছবিটি পড়া যায়নি।'));
    img.src = url;
  });
}

const COLORS = ['#4338ca', '#0f766e', '#be123c', '#c2410c', '#7c3aed', '#0369a1', '#15803d', '#111827'];

export default function SettingsForm({ initial }: { initial: SettingsPayload }) {
  const router = useRouter();
  const [f, setF] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof SettingsPayload>(k: K, v: SettingsPayload[K]) => setF((x) => ({ ...x, [k]: v }));
  const text = (k: keyof SettingsPayload) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(k, e.target.value as never);

  async function onLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      set('logo', await resizeImage(file));
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'ছবিটি পড়া যায়নি।' });
    }
  }

  function submit() {
    setMsg(null);
    start(async () => {
      const r = await saveSettings(f);
      setMsg(r.ok ? { ok: true, text: 'সেটিংস সেভ হয়েছে।' } : { ok: false, text: r.error });
      if (r.ok) router.refresh();
    });
  }

  return (
    <div className="row g-3">
      <div className="col-lg-7">
        <div className="panel mb-3">
          <div className="panel-head"><h2>প্রতিষ্ঠানের তথ্য</h2></div>
          <div className="panel-body row g-3">
            <div className="col-md-7"><label className="form-label">প্রতিষ্ঠানের নাম *</label><input className="form-control" value={f.businessName} onChange={text('businessName')} /></div>
            <div className="col-md-5"><label className="form-label">ট্যাগলাইন</label><input className="form-control" value={f.tagline} onChange={text('tagline')} /></div>
            <div className="col-12"><label className="form-label">ঠিকানা</label><input className="form-control" value={f.address} onChange={text('address')} /></div>
            <div className="col-md-4"><label className="form-label">ফোন</label><input className="form-control" value={f.phone} onChange={text('phone')} /></div>
            <div className="col-md-4"><label className="form-label">ইমেইল</label><input className="form-control" value={f.email} onChange={text('email')} /></div>
            <div className="col-md-4"><label className="form-label">ওয়েবসাইট / পেজ</label><input className="form-control" value={f.website} onChange={text('website')} /></div>
          </div>
        </div>

        <div className="panel mb-3">
          <div className="panel-head">
            <h2>ওয়েবসাইট</h2>
            <a href="/" target="_blank" rel="noreferrer" className="small">ওয়েবসাইট দেখুন ↗</a>
          </div>
          <div className="panel-body row g-3">
            <div className="col-12">
              <div className="form-check form-switch">
                <input id="site-on" type="checkbox" className="form-check-input" role="switch" checked={f.siteEnabled} onChange={(e) => set('siteEnabled', e.target.checked)} />
                <label htmlFor="site-on" className="form-check-label">পাবলিক ওয়েবসাইট চালু (বন্ধ থাকলে মূল ঠিকানায় শুধু লগইন পেজ আসবে)</label>
              </div>
            </div>
            <div className="col-12">
              <label className="form-label">হোমপেজের ব্যানার</label>
              <BannerEditor value={f.heroBanners ?? []} onChange={(v) => set('heroBanners', v)} />
            </div>
            <div className="col-12 small-muted">ব্যানার না থাকলে হোমপেজে নিচের শিরোনাম ও পরিচিতি দেখাবে।</div>
            <div className="col-12"><label className="form-label">বড় শিরোনাম</label><input className="form-control" value={f.siteHeadline} onChange={text('siteHeadline')} /></div>
            <div className="col-12"><label className="form-label">পরিচিতি</label><textarea className="form-control" rows={3} value={f.siteIntro} onChange={text('siteIntro')} /></div>
            <div className="col-md-5"><label className="form-label">WhatsApp নম্বর (অর্ডারের জন্য)</label><input className="form-control" value={f.siteWhatsapp} placeholder="01XXXXXXXXX" onChange={text('siteWhatsapp')} /></div>
            <div className="col-md-7"><label className="form-label">ফেসবুক পেজের লিংক</label><input className="form-control" value={f.siteFacebook} placeholder="https://facebook.com/…" onChange={text('siteFacebook')} /></div>
          </div>
        </div>

        <div className="panel mb-3">
          <div className="panel-head"><h2>ইনভয়েসের লেখা</h2></div>
          <div className="panel-body row g-3">
            <div className="col-12">
              <label className="form-label">পেমেন্টের তথ্য</label>
              <textarea className="form-control" rows={3} value={f.paymentInfo} onChange={text('paymentInfo')}
                placeholder={'যেমন:\nবিকাশ (পার্সোনাল): 01XXXXXXXXX\nব্যাংক: … , হিসাব নং …'} />
            </div>
            <div className="col-12">
              <label className="form-label">শর্তাবলি</label>
              <textarea className="form-control" rows={3} value={f.terms} onChange={text('terms')}
                placeholder={'যেমন:\nকাজ শুরুর আগে ৫০% অগ্রিম।\nফাইনাল ফাইল পূর্ণ পরিশোধের পর হস্তান্তর।'} />
            </div>
            <div className="col-12"><label className="form-label">নিচের ধন্যবাদ বার্তা</label><input className="form-control" value={f.footerNote} onChange={text('footerNote')} /></div>
          </div>
        </div>
      </div>

      <div className="col-lg-5">
        <div className="panel mb-3">
          <div className="panel-head"><h2>ব্র্যান্ড</h2></div>
          <div className="panel-body">
            <label className="form-label">লোগো</label>
            <div className="d-flex align-items-center gap-3 mb-3">
              <div className="border rounded-3 d-grid" style={{ width: 84, height: 84, placeItems: 'center', background: '#f8fafc' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {f.logo ? <img src={f.logo} alt="" style={{ maxWidth: 76, maxHeight: 76, objectFit: 'contain' }} /> : <span className="small-muted">লোগো নেই</span>}
              </div>
              <div>
                <input type="file" accept="image/png,image/jpeg,image/webp" className="form-control form-control-sm mb-2" onChange={onLogo} />
                {f.logo && <button className="btn btn-sm btn-light text-danger" onClick={() => set('logo', '')}>লোগো সরান</button>}
              </div>
            </div>
            <label className="form-label">ব্র্যান্ডের রং</label>
            <div className="d-flex flex-wrap align-items-center gap-2">
              {COLORS.map((c) => (
                <button key={c} type="button" aria-label={c} onClick={() => set('accent', c)}
                  style={{ width: 30, height: 30, borderRadius: 8, background: c, border: f.accent === c ? '3px solid #0f172a' : '2px solid #fff', boxShadow: '0 0 0 1px #cbd5e1' }} />
              ))}
              <input type="color" className="form-control form-control-color" value={f.accent} onChange={(e) => set('accent', e.target.value)} title="নিজের রং" />
            </div>
          </div>
        </div>

        <div className="panel mb-3">
          <div className="panel-head"><h2>নম্বর ও নিয়ম</h2></div>
          <div className="panel-body row g-3">
            <div className="col-6"><label className="form-label">ইনভয়েস নম্বরের আগে</label><input className="form-control" value={f.invoicePrefix} onChange={text('invoicePrefix')} /></div>
            <div className="col-6"><label className="form-label">রিসিট নম্বরের আগে</label><input className="form-control" value={f.receiptPrefix} onChange={text('receiptPrefix')} /></div>
            <div className="col-12">
              <label className="form-label">পরিশোধের সময় (দিন)</label>
              <input type="number" min={0} max={365} className="form-control" value={f.defaultDueDays}
                onChange={(e) => set('defaultDueDays', Math.max(0, Math.min(365, Number(e.target.value) || 0)))} />
              <div className="small-muted mt-1">নতুন ইনভয়েসে শেষ তারিখ = ইনভয়েসের তারিখ + এত দিন (০ দিলে ফাঁকা থাকবে)</div>
            </div>
            <div className="col-12">
              <div className="form-check">
                <input id="prevdue" type="checkbox" className="form-check-input" checked={f.showPrevDue} onChange={(e) => set('showPrevDue', e.target.checked)} />
                <label htmlFor="prevdue" className="form-check-label">ইনভয়েসে ক্লায়েন্টের আগের বাকি দেখাবে</label>
              </div>
            </div>
          </div>
        </div>

        {msg && <div className={`alert ${msg.ok ? 'alert-success' : 'alert-danger'} py-2`}>{msg.text}</div>}
        <button className="btn btn-primary btn-lg w-100" onClick={submit} disabled={pending}>{pending ? 'সেভ হচ্ছে…' : 'সেটিংস সেভ করুন'}</button>
      </div>
    </div>
  );
}
