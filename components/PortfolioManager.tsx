'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { behanceCover, deletePortfolioItem, movePortfolioItem, savePortfolioItem, togglePortfolio } from '@/actions/site';
import { behanceProjectId, driveFolderId, driveId, imageSrc, openLink } from '@/lib/drive';
import ThumbUpload from './ThumbUpload';

type Item = { id: number; title: string; category: string; clientName: string; description: string; imageUrl: string; linkUrl: string; published: boolean };
const blank = { id: null as number | null, title: '', category: '', clientName: '', description: '', imageUrl: '', linkUrl: '', published: true };

export default function PortfolioManager({ items, categories }: { items: Item[]; categories: string[] }) {
  const router = useRouter();
  const [d, setD] = useState(blank);
  const [error, setError] = useState('');
  const [pending, start] = useTransition();

  const [thumbMsg, setThumbMsg] = useState('');
  const linkKind = behanceProjectId(d.linkUrl) ? 'Behance প্রজেক্ট — সাইটে পুরো প্রজেক্ট দেখাবে' : driveFolderId(d.linkUrl) ? 'Drive ফোল্ডার — সাইটে ফাইলগুলো দেখাবে' : driveId(d.linkUrl) ? 'Drive ফাইল — সাইটে বড় করে দেখাবে' : '';

  /** বড় লিংক থেকে থাম্বনেইল নিজে থেকে */
  const autoThumb = async () => {
    setThumbMsg('');
    const u = d.linkUrl.trim();
    if (!u || d.imageUrl) return;
    if (behanceProjectId(u)) {
      const r = await behanceCover(u);
      if (r.ok) setD((x) => ({ ...x, imageUrl: x.imageUrl || r.url, title: x.title || r.title }));
      else setThumbMsg(r.error);
    } else if (driveId(u) && !driveFolderId(u)) {
      setD((x) => ({ ...x, imageUrl: x.imageUrl || u }));
    }
  };

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    start(async () => {
      setError('');
      const r = await fn();
      if (!r.ok) return setError(r.error ?? 'সমস্যা হয়েছে।');
      after?.();
      router.refresh();
    });


  return (
    <div className="row g-3">
      <div className="col-lg-4">
        <div className="panel" style={{ position: 'sticky', top: 16 }}>
          <div className="panel-head"><h2>{d.id ? 'কাজ এডিট' : 'নতুন কাজ যোগ করুন'}</h2></div>
          <div className="panel-body">
            <label className="form-label">থাম্বনেইল ছবি *</label>
            <div className="mb-3">
              <ThumbUpload folder="portfolio" value={d.imageUrl} maxWidth={1000} height={180} onChange={(u) => setD({ ...d, imageUrl: u })} />
            </div>

            <label className="form-label">কাজের নাম *</label>
            <input className="form-control mb-2" value={d.title} placeholder="যেমন: আদর্শ নারী — প্রচ্ছদ" onChange={(e) => setD({ ...d, title: e.target.value })} />
            <div className="row g-2 mb-2">
              <div className="col-6">
                <label className="form-label">ধরন</label>
                <input className="form-control" list="pf-cats" value={d.category} placeholder="কভার ডিজাইন" onChange={(e) => setD({ ...d, category: e.target.value })} />
                <datalist id="pf-cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>
              </div>
              <div className="col-6">
                <label className="form-label">ক্লায়েন্ট (ঐচ্ছিক)</label>
                <input className="form-control" value={d.clientName} onChange={(e) => setD({ ...d, clientName: e.target.value })} />
              </div>
            </div>
            <label className="form-label">ছোট বিবরণ</label>
            <textarea className="form-control mb-2" rows={2} value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} />
            <label className="form-label">বড় মকআপ / পুরো কাজের লিংক <span className="small-muted">(Google Drive বা Behance)</span></label>
            <input className="form-control mb-1" value={d.linkUrl} placeholder="https://drive.google.com/… বা https://www.behance.net/gallery/…" onChange={(e) => setD({ ...d, linkUrl: e.target.value.trim() })} onBlur={autoThumb} />
            {linkKind && <div className="small text-success mb-1">✓ {linkKind}</div>}
            {thumbMsg && <div className="small text-danger mb-1">{thumbMsg}</div>}
            <div className="small-muted mb-2">Behance প্রজেক্ট বা Drive-এর ছবির লিংক দিলে থাম্বনেইল নিজে থেকে বসে যায় (থাম্বনেইল ফাঁকা থাকলে)। ওয়েবসাইটে চাপলে কাজটা সাইটের ভেতরেই পপআপে খুলবে।</div>
            <div className="form-check mb-3">
              <input id="pf-pub" type="checkbox" className="form-check-input" checked={d.published} onChange={(e) => setD({ ...d, published: e.target.checked })} />
              <label htmlFor="pf-pub" className="form-check-label">ওয়েবসাইটে দেখাবে</label>
            </div>
            {error && <div className="alert alert-danger py-2">{error}</div>}
            <div className="d-flex gap-2">
              <button className="btn btn-primary flex-fill" disabled={pending} onClick={() => run(() => savePortfolioItem(d), () => setD(blank))}>
                {d.id ? 'আপডেট' : 'যোগ করুন'}
              </button>
              {d.id && <button className="btn btn-light border" onClick={() => setD(blank)}>বাতিল</button>}
            </div>
          </div>
        </div>
      </div>

      <div className="col-lg-8">
        <div className="panel">
          <div className="panel-head">
            <h2>পোর্টফোলিও</h2>
            <span className="small-muted">{items.filter((i) => i.published).length}টি দেখানো হচ্ছে · মোট {items.length}টি</span>
          </div>
          {items.length === 0 ? (
            <div className="text-center muted py-5">এখনো কোনো কাজ যোগ করা হয়নি। বাম পাশের ফর্ম থেকে যোগ করুন।</div>
          ) : (
            <div className="panel-body">
              <div className="row g-3">
                {items.map((it, idx) => (
                  <div className="col-sm-6 col-xl-4" key={it.id}>
                    <div className={`border rounded-3 overflow-hidden h-100 d-flex flex-column ${it.published ? '' : 'opacity-50'}`}>
                      <a href={openLink(it.linkUrl || it.imageUrl)} target="_blank" rel="noreferrer" className="d-block" style={{ aspectRatio: '4 / 3', background: '#e2e8f0' }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {imageSrc(it.imageUrl) && <img src={imageSrc(it.imageUrl, 500)} alt="" loading="lazy" referrerPolicy="no-referrer" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                      </a>
                      <div className="p-2 d-flex flex-column flex-fill">
                        <div className="fw-semibold small">{it.title}</div>
                        <div className="small-muted">{[it.category, it.clientName].filter(Boolean).join(' · ') || '—'}</div>
                        <div className="d-flex align-items-center gap-1 mt-auto pt-2">
                          <div className="form-check form-switch m-0 me-auto" title="ওয়েবসাইটে দেখাবে">
                            <input className="form-check-input" type="checkbox" role="switch" checked={it.published} disabled={pending}
                              onChange={(e) => run(() => togglePortfolio(it.id, e.target.checked))} aria-label="ওয়েবসাইটে দেখাবে" />
                          </div>
                          <button className="btn btn-sm btn-light" title="আগে" disabled={pending || idx === 0} onClick={() => run(() => movePortfolioItem(it.id, -1))}>←</button>
                          <button className="btn btn-sm btn-light" title="পরে" disabled={pending || idx === items.length - 1} onClick={() => run(() => movePortfolioItem(it.id, 1))}>→</button>
                          <button className="btn btn-sm btn-light" onClick={() => { setD({ ...it }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>এডিট</button>
                          <button className="btn btn-sm btn-light text-danger" disabled={pending}
                            onClick={() => confirm(`"${it.title}" পোর্টফোলিও থেকে মুছবেন?`) && run(() => deletePortfolioItem(it.id))}>✕</button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
