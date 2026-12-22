'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { waNumber } from '@/lib/whatsapp';

type Props = {
  mobile: string;
  text: string;
  label?: string;
  size?: 'sm' | 'md';
  /** প্রিন্ট পেজে: এই পেজের ডকুমেন্টের (.doc) ছবি তোলা যাবে */
  imageHere?: boolean;
  /** তালিকা থেকে: ছবি পাঠাতে এই প্রিন্ট পেজে যাবে (সেখানে পপআপ নিজে খুলবে) */
  imageHref?: string;
  /** ছবির ফাইলের নাম, যেমন INV-10009 */
  fileName?: string;
  /** পেজ খুলেই পপআপ দেখাবে (?share=1) */
  autoOpen?: boolean;
};

const isMobileUA = () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);

function chatUrl(phone: string, text: string) {
  const q = `phone=${waNumber(phone)}&text=${encodeURIComponent(text)}`;
  return isMobileUA() ? `https://api.whatsapp.com/send?${q}` : `https://web.whatsapp.com/send?${q}`;
}

export default function WhatsAppButton({ mobile, text, label, size = 'sm', imageHere, imageHref, fileName = 'document', autoOpen }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState(mobile);
  const [msg, setMsg] = useState(text);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (autoOpen) setOpen(true);
  }, [autoOpen]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  function show() {
    setPhone(mobile);
    setMsg(text);
    setNote(null);
    setOpen(true);
  }

  function sendText() {
    const url = chatUrl(phone, msg);
    const w = window.open(url, 'whatsapp');
    if (!w) window.location.href = url;
    setOpen(false);
  }

  async function sendImage() {
    if (!imageHere) {
      if (imageHref) router.push(`${imageHref}${imageHref.includes('?') ? '&' : '?'}share=1`);
      return;
    }
    setBusy(true);
    setNote(null);
    // কম্পিউটারে: ক্লিকের সাথে সাথেই ট্যাব খুলে রাখি (পরে খুললে ব্রাউজার ব্লক করে)
    const mobileDevice = isMobileUA();
    const tab = mobileDevice ? null : window.open('', 'whatsapp');
    try {
      const node = document.querySelector('.doc') as HTMLElement | null;
      if (!node) throw new Error('ডকুমেন্ট পাওয়া যায়নি');
      const { toBlob } = await import('html-to-image');
      await document.fonts?.ready;
      const blob = await toBlob(node, { pixelRatio: 2, backgroundColor: '#ffffff', cacheBust: true });
      if (!blob) throw new Error('ছবি তৈরি করা যায়নি');
      const file = new File([blob], `${fileName}.png`, { type: 'image/png' });

      // মোবাইলে: শেয়ার মেনু খুলবে → WhatsApp বাছলে ছবি ও লেখা একসাথে যাবে
      if (mobileDevice && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: msg });
        setOpen(false);
        return;
      }

      // কম্পিউটারে: ছবি ক্লিপবোর্ডে কপি + ডাউনলোড, তারপর WhatsApp Web চ্যাট
      let copied = false;
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        copied = true;
      } catch {
        /* কিছু ব্রাউজারে ছবি কপি হয় না — ডাউনলোড তো থাকছেই */
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000);

      const url = chatUrl(phone, msg);
      if (tab) tab.location.href = url;
      else window.open(url, 'whatsapp');
      setNote({
        ok: true,
        text: copied
          ? 'ছবি কপি ও ডাউনলোড হয়েছে। WhatsApp চ্যাট খুললে Ctrl+V চাপুন — ছবি বসে যাবে, তারপর Send।'
          : `ছবি ডাউনলোড হয়েছে (${file.name})। WhatsApp চ্যাটে 📎 চেপে ছবিটি দিন, তারপর Send।`,
      });
    } catch (e) {
      tab?.close();
      if ((e as Error)?.name === 'AbortError') return; // ব্যবহারকারী শেয়ার বাতিল করেছেন
      setNote({ ok: false, text: `ছবি পাঠানো যায়নি: ${(e as Error).message || 'অজানা সমস্যা'}। লেখা হিসেবে পাঠাতে পারেন।` });
    } finally {
      setBusy(false);
    }
  }

  const canImage = imageHere || !!imageHref;

  return (
    <>
      <button type="button" onClick={show} title="WhatsApp-এ পাঠান" className={`btn ${size === 'sm' ? 'btn-sm' : ''} btn-wa`}>
        <WaIcon size={size === 'sm' ? 15 : 18} />
        {label && <span className="ms-1">{label}</span>}
      </button>

      {open && (
        <div className="wa-overlay no-print" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="wa-dialog" role="dialog" aria-modal="true" aria-label="WhatsApp-এ পাঠান">
            <div className="d-flex align-items-center gap-2 mb-3">
              <span className="wa-dot"><WaIcon size={18} /></span>
              <div className="fw-bold fs-5 me-auto">WhatsApp-এ পাঠান</div>
              <button type="button" className="btn-close" aria-label="বন্ধ" onClick={() => setOpen(false)} />
            </div>

            <label className="form-label">যে নম্বরে যাবে</label>
            <input className="form-control mb-3" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />

            <label className="form-label">বার্তা (চাইলে বদলাতে পারেন)</label>
            <textarea className="form-control mb-3" rows={9} value={msg} onChange={(e) => setMsg(e.target.value)} style={{ fontSize: 13.5 }} />

            {note && <div className={`alert py-2 small ${note.ok ? 'alert-success' : 'alert-warning'}`}>{note.text}</div>}

            <div className="d-grid gap-2">
              {canImage && (
                <button type="button" className="btn btn-success" disabled={busy || !phone.trim()} onClick={sendImage}>
                  {busy ? <><span className="spinner-border spinner-border-sm me-2" />ছবি তৈরি হচ্ছে…</> : '🖼️ ছবি সহ পাঠান (A4)'}
                </button>
              )}
              <button type="button" className={`btn ${canImage ? 'btn-outline-success' : 'btn-success'}`} disabled={busy || !phone.trim()} onClick={sendText}>
                📝 শুধু লেখা পাঠান
              </button>
            </div>
            <div className="small-muted mt-2">WhatsApp খুলবে — Send আপনি চাপলে তবেই যাবে।</div>
          </div>
        </div>
      )}
    </>
  );
}

function WaIcon({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden style={{ verticalAlign: '-0.2em' }}>
      <path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4a.4.4 0 0 0 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.1.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.2c0-.1-.2-.2-.4-.3Z" />
    </svg>
  );
}
