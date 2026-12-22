'use client';

import { useRef, useState } from 'react';
import { uploadThumb } from '@/actions/upload';
import { behanceProjectId, driveId, imageSrc, isHttpUrl } from '@/lib/drive';
import { shrink } from './ThumbUpload';

/** প্যাকেজের বড় ছবির গ্যালারি: একসাথে কয়েকটা আপলোড (Blob) বা Drive লিংক, ক্রম বদলানো, মোছা */
export default function GalleryUpload({ value, onChange, max = 12 }: { value: string[]; onChange: (v: string[]) => void; max?: number }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState('');
  const [link, setLink] = useState('');

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setError('');
    const list = Array.from(files).filter((f) => f.type.startsWith('image/')).slice(0, max - value.length);
    if (!list.length) return setError(value.length >= max ? `সর্বোচ্চ ${max}টি ছবি।` : 'ছবির ফাইল বাছাই করুন।');
    setBusy(list.length);
    let cur = [...value];
    for (const f of list) {
      try {
        const small = await shrink(f, 1800);
        const fd = new FormData();
        fd.append('file', new File([small], `img.${small.type === 'image/webp' ? 'webp' : 'jpg'}`, { type: small.type }));
        fd.append('folder', 'services');
        const r = await uploadThumb(fd);
        if (r.ok) {
          cur = [...cur, r.url];
          onChange(cur);
        } else setError(r.error);
      } catch {
        setError('একটি ছবি পড়া যায়নি।');
      }
      setBusy((b) => b - 1);
    }
    if (input.current) input.current.value = '';
  };

  const addLink = () => {
    const u = link.trim();
    if (!u) return;
    if (!isHttpUrl(u)) return setError('লিংক সঠিক নয়।');
    if ((u.includes('drive.google') || u.includes('docs.google')) && !driveId(u)) return setError('Drive-এ ছবির ওপর ডান-ক্লিক → Share → Copy link দিন।');
    if (/behance\.net/i.test(u) && !behanceProjectId(u) && !/\.(jpe?g|png|webp|gif)(\?|$)/i.test(u))
      return setError('Behance-এর প্রজেক্ট লিংক (behance.net/gallery/…) অথবা ছবির ওপর ডান-ক্লিক → “Copy image address” দিন।');
    if (value.length >= max) return setError(`সর্বোচ্চ ${max}টি ছবি।`);
    onChange([...value, u]);
    setLink('');
    setError('');
  };

  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const v = [...value];
    [v[i], v[j]] = [v[j], v[i]];
    onChange(v);
  };

  return (
    <div>
      <div className="gal-edit">
        {value.map((u, i) => (
          <div className="gal-item" key={u + i}>
            {behanceProjectId(u) ? (
              <a className="gal-be" href={u} target="_blank" rel="noreferrer" title="Behance প্রজেক্ট — পেজে পুরোটা দেখাবে">
                <b>Bē</b>
                <small>প্রজেক্ট</small>
              </a>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imageSrc(u, 300)} alt="" referrerPolicy="no-referrer" />
            )}
            {i === 0 && <span className="gal-first">প্রথম</span>}
            <div className="gal-tools">
              <button type="button" disabled={i === 0} onClick={() => move(i, -1)} title="আগে">‹</button>
              <button type="button" onClick={() => onChange(value.filter((_, k) => k !== i))} title="মুছুন">✕</button>
              <button type="button" disabled={i === value.length - 1} onClick={() => move(i, 1)} title="পরে">›</button>
            </div>
          </div>
        ))}
        {value.length < max && (
          <button type="button" className="gal-add" disabled={busy > 0} onClick={() => input.current?.click()}>
            {busy > 0 ? <><span className="spinner-border spinner-border-sm" /><small>{busy}টি বাকি</small></> : <><span className="fs-4">＋</span><small>ছবি যোগ</small></>}
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => addFiles(e.target.files)} />
      <div className="input-group input-group-sm mt-2">
        <input className="form-control" value={link} placeholder="অথবা Google Drive / Behance লিংক" onChange={(e) => setLink(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addLink())} />
        <button type="button" className="btn btn-light border" onClick={addLink}>যোগ</button>
      </div>
      {error && <div className="small text-danger mt-1">{error}</div>}
    </div>
  );
}
