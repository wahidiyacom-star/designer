'use client';

import { useRef, useState } from 'react';
import { uploadThumb } from '@/actions/upload';
import { imageSrc } from '@/lib/drive';

/** ছবি বাছাই → ব্রাউজারেই ছোট করে WebP বানানো → Vercel Blob-এ আপলোড। চাইলে লিংকও বসানো যায়। */
export async function shrink(file: File, maxW: number): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, maxW / bmp.width);
  const w = Math.round(bmp.width * scale);
  const h = Math.round(bmp.height * scale);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  c.getContext('2d')!.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  const out = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/webp', 0.82));
  if (out && out.type === 'image/webp') return out;
  return (await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.85)))!;
}

export default function ThumbUpload({
  value,
  onChange,
  folder,
  maxWidth = 1000,
  height = 160,
}: {
  value: string;
  onChange: (url: string) => void;
  folder: 'services' | 'portfolio' | 'banners';
  maxWidth?: number;
  height?: number;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [bad, setBad] = useState(false);
  const [showLink, setShowLink] = useState(false);
  const src = imageSrc(value, 600);

  const pick = async (f: File | undefined) => {
    if (!f) return;
    if (!f.type.startsWith('image/')) return setError('ছবির ফাইল বাছাই করুন।');
    setError('');
    setBusy(true);
    try {
      const small = await shrink(f, maxWidth);
      const fd = new FormData();
      fd.append('file', new File([small], `thumb.${small.type === 'image/webp' ? 'webp' : 'jpg'}`, { type: small.type }));
      fd.append('folder', folder);
      const r = await uploadThumb(fd);
      if (!r.ok) setError(r.error);
      else {
        setBad(false);
        onChange(r.url);
      }
    } catch {
      setError('ছবিটা পড়া গেল না, অন্য ছবি দিন।');
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  return (
    <div>
      <div
        className="thumb-drop"
        style={{ height }}
        onClick={() => !busy && input.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          pick(e.dataTransfer.files[0]);
        }}
      >
        {busy ? (
          <span className="small-muted"><span className="spinner-border spinner-border-sm me-2" />আপলোড হচ্ছে…</span>
        ) : src && !bad ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" referrerPolicy="no-referrer" onError={() => setBad(true)} />
        ) : (
          <span className="small-muted text-center px-3">
            {src && bad ? 'ছবি আসছে না — অন্য ছবি দিন' : <>📷 চাপ দিয়ে ছবি বাছাই করুন<br />বা এখানে টেনে আনুন</>}
          </span>
        )}
      </div>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
      <div className="d-flex gap-2 mt-1 align-items-center">
        <button type="button" className="btn btn-sm btn-light border" disabled={busy} onClick={() => input.current?.click()}>{value ? 'ছবি বদলান' : 'ছবি আপলোড'}</button>
        {value && <button type="button" className="btn btn-sm btn-light text-danger" onClick={() => onChange('')}>সরান</button>}
        <button type="button" className="btn btn-sm btn-link ms-auto px-0" onClick={() => setShowLink((v) => !v)}>লিংক দিয়ে</button>
      </div>
      {showLink && (
        <input className="form-control form-control-sm mt-1" value={value} placeholder="ছবির লিংক (Drive বা অন্য)" onChange={(e) => { setBad(false); onChange(e.target.value.trim()); }} />
      )}
      {error && <div className="small text-danger mt-1">{error}</div>}
    </div>
  );
}
