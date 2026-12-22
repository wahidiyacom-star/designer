'use client';

import ThumbUpload from './ThumbUpload';

export type BannerItem = { img: string; mobile: string; link: string; alt: string };

/** সেটিংসে হোমপেজের ব্যানার যোগ/সাজানো */
export default function BannerEditor({ value, onChange }: { value: BannerItem[]; onChange: (v: BannerItem[]) => void }) {
  const upd = (i: number, k: keyof BannerItem, v: string) => onChange(value.map((b, j) => (j === i ? { ...b, [k]: v } : b)));
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const v = [...value];
    [v[i], v[j]] = [v[j], v[i]];
    onChange(v);
  };

  return (
    <div>
      <div className="small-muted mb-2">
        মাপ — <b>কম্পিউটার: ১৮০০ × ৬০০ পিক্সেল (৩:১)</b> · <b>মোবাইল: ১২০০ × ৯০০ পিক্সেল (৪:৩)</b>। মোবাইলের ছবি না দিলে কম্পিউটারেরটাই দেখাবে।
        একাধিক ব্যানার দিলে ৫ সেকেন্ড পরপর নিজে থেকে পাল্টাবে।
      </div>
      {value.map((b, i) => (
        <div key={i} className="border rounded-3 p-2 mb-2 bg-light">
          <div className="d-flex align-items-center gap-2 mb-2">
            <b className="small">ব্যানার {i + 1}</b>
            <span className="ms-auto d-flex gap-1">
              <button type="button" className="btn btn-sm btn-light border" disabled={i === 0} onClick={() => move(i, -1)} title="আগে">↑</button>
              <button type="button" className="btn btn-sm btn-light border" disabled={i === value.length - 1} onClick={() => move(i, 1)} title="পরে">↓</button>
              <button type="button" className="btn btn-sm btn-light border text-danger" onClick={() => onChange(value.filter((_, j) => j !== i))}>মুছুন</button>
            </span>
          </div>
          <div className="row g-2">
            <div className="col-md-8">
              <label className="form-label small">কম্পিউটারের ব্যানার (৩:১) *</label>
              <ThumbUpload folder="banners" value={b.img} maxWidth={2000} height={120} onChange={(u) => upd(i, 'img', u)} />
            </div>
            <div className="col-md-4">
              <label className="form-label small">মোবাইলের ব্যানার (৪:৩)</label>
              <ThumbUpload folder="banners" value={b.mobile} maxWidth={1200} height={120} onChange={(u) => upd(i, 'mobile', u)} />
            </div>
            <div className="col-md-7">
              <label className="form-label small">চাপলে কোথায় যাবে (ঐচ্ছিক)</label>
              <input className="form-control form-control-sm" value={b.link} placeholder="/order বা /package/12 বা https://…" onChange={(e) => upd(i, 'link', e.target.value)} />
            </div>
            <div className="col-md-5">
              <label className="form-label small">ছবির বিবরণ (ঐচ্ছিক)</label>
              <input className="form-control form-control-sm" value={b.alt} placeholder="যেমন: বইমেলা অফার" onChange={(e) => upd(i, 'alt', e.target.value)} />
            </div>
          </div>
        </div>
      ))}
      {value.length < 6 && (
        <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => onChange([...value, { img: '', mobile: '', link: '', alt: '' }])}>
          ＋ ব্যানার যোগ করুন
        </button>
      )}
    </div>
  );
}
