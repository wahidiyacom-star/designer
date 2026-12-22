'use client';

/**
 * WhatsApp-এ পাঠানো — ছবি (ইনভয়েস/রিসিট/স্টেটমেন্ট হুবহু প্রিন্টের মতো) + মেসেজ।
 * mypos-এর wa-share কম্পোনেন্ট থেকে নেওয়া, Tailwind-এর বদলে Bootstrap স্টাইলে।
 *
 * বক্স খুললেই ছবি তৈরি শুরু হয় (প্রিভিউ দেখা যায়), তারপর এক ক্লিকে পাঠানো:
 *  • ফোনে: শেয়ার-শিট → WhatsApp → চ্যাট (ছবি + মেসেজ একসাথে)
 *  • কম্পিউটারে: ছবি ক্লিপবোর্ডে কপি + ওই নম্বরের WhatsApp Web চ্যাট → Ctrl+V
 *  • সাথে: শুধু মেসেজ, মেসেজ কপি, ছবি ডাউনলোড, ছবি কপি
 *
 *  images: [{ label, selector }] এই পাতার অংশ, অথবা [{ label, url }] অন্য প্রিন্ট পাতা (লুকানো iframe-এ খুলে)
 *  variant: "button" | "icon" (তালিকার সারির ছোট আইকন) | "solid" (সবুজ পুরো বোতাম)
 */

import { useEffect, useRef, useState } from 'react';
import { canCopyImage, canShareFiles, captureImage, copyImage, downloadBlob, isTouch } from '@/lib/capture';
import { chatUrl, waNumber, type ShareImage, type SharePhone } from '@/lib/wa';

export default function WhatsAppButton({
  text,
  phones,
  variant = 'button',
  title,
  buttonLabel,
  images,
  fileName = 'invoice',
}: {
  text: string;
  phones: SharePhone[];
  variant?: 'button' | 'icon' | 'solid';
  title?: string;
  buttonLabel?: string;
  images?: ShareImage[];
  fileName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState(phones[0]?.phone ?? '');
  const [msg, setMsg] = useState(text);
  const [status, setStatus] = useState<{ tone: 'ok' | 'err' | 'info'; text: string } | null>(null);
  const [imgIdx, setImgIdx] = useState(0);
  const [blobs, setBlobs] = useState<Record<number, Blob>>({});
  const [loading, setLoading] = useState<number | null>(null);
  const [failed, setFailed] = useState<Record<number, boolean>>({});
  const [preview, setPreview] = useState('');
  const [caps, setCaps] = useState({ share: false, copy: false, touch: false });
  const [retry, setRetry] = useState(0);
  const gen = useRef(0);

  const hasImages = Boolean(images && images.length);
  const blob = blobs[imgIdx];

  useEffect(() => {
    if (!open) return;
    setMsg(text);
    setPhone(phones[0]?.phone ?? '');
    setStatus(null);
    setCaps({ share: canShareFiles(), copy: canCopyImage(), touch: Boolean(isTouch()) });
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // বক্স খুললে / ছবির ধরন বদলালে ছবি তৈরি (আগে বানানো থাকলে আবার না)
  useEffect(() => {
    if (!open || !hasImages || blobs[imgIdx] || failed[imgIdx]) return;
    const my = ++gen.current;
    const idx = imgIdx;
    setLoading(idx);
    captureImage(images![idx])
      .then((b) => setBlobs((m) => ({ ...m, [idx]: b })))
      .catch(() => setFailed((m) => ({ ...m, [idx]: true })))
      .finally(() => {
        if (gen.current === my) setLoading(null);
      });
  }, [open, imgIdx, retry]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!blob) return setPreview('');
    const u = URL.createObjectURL(blob);
    setPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);

  const file = () => new File([blob!], `${fileName.replace(/[^\w\-]+/g, '-')}.png`, { type: 'image/png' });
  const openChat = () => {
    const url = chatUrl(phone, msg);
    const w = window.open(url, 'whatsapp'); // একই ট্যাব বারবার ব্যবহার
    if (!w) window.location.href = url;
  };

  /** ফোন: শেয়ার-শিটে ছবি + মেসেজ */
  const shareImage = async () => {
    if (!blob) return;
    try {
      await navigator.share({ files: [file()], text: msg });
      setStatus({ tone: 'ok', text: '✓ পাঠানো হয়েছে' });
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') return;
      setStatus({ tone: 'err', text: 'শেয়ার করা যায়নি — নিচের "ছবি কপি" বা "ডাউনলোড" ব্যবহার করুন।' });
    }
  };

  /** কম্পিউটার: ছবি কপি + নির্দিষ্ট নম্বরের চ্যাট খোলা → Ctrl+V */
  const copyAndOpen = async () => {
    if (!blob) return;
    const ok = await copyImage(blob);
    if (!ok) downloadBlob(blob, file().name);
    openChat();
    setStatus({
      tone: 'info',
      text: ok
        ? '📋 ছবি কপি হয়েছে — WhatsApp-এর চ্যাটে মেসেজ পাঠান, তারপর Ctrl+V চেপে ছবিটা পাঠান।'
        : '⬇ ছবি ডাউনলোড হয়েছে — WhatsApp চ্যাটে 📎 চেপে ছবিটা সংযুক্ত করুন।',
    });
  };

  const textOnly = () => {
    openChat();
    setOpen(false);
  };
  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(msg);
      setStatus({ tone: 'ok', text: '✓ মেসেজ কপি হয়েছে' });
    } catch {
      /* কিছু করার নেই */
    }
  };
  const copyOnlyImage = async () => {
    if (!blob) return;
    const ok = await copyImage(blob);
    setStatus(ok ? { tone: 'ok', text: '✓ ছবি কপি হয়েছে — যেকোনো চ্যাটে Ctrl+V' } : { tone: 'err', text: 'এই ব্রাউজারে ছবি কপি হয় না' });
  };

  const label = title ?? 'WhatsApp-এ পাঠান';
  const icon = (
    <svg viewBox="0 0 24 24" width="1.15em" height="1.15em" aria-hidden="true" style={{ display: 'inline-block', verticalAlign: '-0.2em' }}>
      <path
        fill="currentColor"
        d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4a.4.4 0 0 0 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.1.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.2c0-.1-.2-.2-.4-.3Z"
      />
    </svg>
  );

  const trigger =
    variant === 'icon' ? (
      <button type="button" onClick={() => setOpen(true)} title={label} aria-label={label} className="btn btn-sm btn-wa">
        {icon}
      </button>
    ) : variant === 'solid' ? (
      <button type="button" onClick={() => setOpen(true)} className="btn btn-success">
        {icon} {buttonLabel ?? 'WhatsApp'}
      </button>
    ) : (
      <button type="button" onClick={() => setOpen(true)} className="btn btn-wa">
        {icon} {buttonLabel ?? 'WhatsApp'}
      </button>
    );

  const valid = Boolean(waNumber(phone));
  const busy = loading === imgIdx;
  const imgFailed = failed[imgIdx];
  // ফোনে শেয়ার-শিট প্রধান; কম্পিউটারে "কপি করে চ্যাট খুলুন" প্রধান
  const shareFirst = caps.share && (caps.touch || !caps.copy);
  const tone = { ok: 'alert-success', err: 'alert-danger', info: 'alert-warning' };

  return (
    <>
      {trigger}
      {open && (
        <div className="wa-overlay no-print" onClick={() => setOpen(false)}>
          <div className={`wa-dialog ${hasImages ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()}>
            <div className="d-flex align-items-center gap-2 mb-3">
              <span className="wa-dot">{icon}</span>
              <b className="fs-6">{label}</b>
              <button type="button" onClick={() => setOpen(false)} className="btn-close ms-auto" aria-label="বন্ধ" />
            </div>

            <div className={hasImages ? 'wa-grid' : ''}>
              {/* ছবি */}
              {hasImages && (
                <div>
                  {images!.length > 1 && (
                    <div className="chips mb-2">
                      {images!.map((im, i) => (
                        <a key={i} href="#" onClick={(e) => { e.preventDefault(); setImgIdx(i); }} className={i === imgIdx ? 'active' : ''}>
                          {im.label}
                        </a>
                      ))}
                    </div>
                  )}
                  <div className="wa-preview">
                    {preview && !busy ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={preview} alt={images![imgIdx].label} />
                    ) : imgFailed ? (
                      <div className="text-center small text-danger p-3">
                        ছবি তৈরি করা যায়নি।
                        <button
                          type="button"
                          className="btn btn-link btn-sm d-block w-100"
                          onClick={() => {
                            setFailed((m) => ({ ...m, [imgIdx]: false }));
                            setRetry((x) => x + 1);
                          }}
                        >
                          আবার চেষ্টা
                        </button>
                      </div>
                    ) : (
                      <div className="text-center small-muted">
                        <span className="spinner-border spinner-border-sm text-success d-block mx-auto mb-2" />
                        ছবি তৈরি হচ্ছে…
                      </div>
                    )}
                  </div>
                  <div className="d-flex flex-wrap gap-1 mt-2">
                    <button type="button" disabled={!blob} onClick={() => blob && downloadBlob(blob, file().name)} className="btn btn-sm btn-light border">
                      ⬇ ছবি ডাউনলোড
                    </button>
                    {caps.copy && (
                      <button type="button" disabled={!blob} onClick={copyOnlyImage} className="btn btn-sm btn-light border">
                        📋 ছবি কপি
                      </button>
                    )}
                    {caps.share && !shareFirst && (
                      <button type="button" disabled={!blob} onClick={shareImage} className="btn btn-sm btn-light border">
                        ↗ শেয়ার…
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* নম্বর ও মেসেজ */}
              <div>
                <label className="form-label">কোন নম্বরে</label>
                {phones.length > 1 && (
                  <div className="chips mb-2">
                    {phones.map((p) => (
                      <a key={p.phone} href="#" onClick={(e) => { e.preventDefault(); setPhone(p.phone); }} className={p.phone === phone ? 'active' : ''}>
                        {p.label}: {p.phone}
                      </a>
                    ))}
                  </div>
                )}
                <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="01XXXXXXXXX" className="form-control" />
                {!valid && <div className="small-muted mt-1">নম্বর না দিলে WhatsApp খুলে চ্যাট বেছে নিতে পারবেন।</div>}

                <label className="form-label mt-3">মেসেজ (দরকার হলে বদলান)</label>
                <textarea value={msg} onChange={(e) => setMsg(e.target.value)} rows={hasImages ? 11 : 13} className="form-control" style={{ fontSize: 13, lineHeight: 1.55 }} />
              </div>
            </div>

            {status && <div className={`alert ${tone[status.tone]} py-2 small mt-3 mb-0`}>{status.text}</div>}

            <div className="d-flex flex-wrap align-items-center gap-2 border-top pt-3 mt-3">
              {hasImages && shareFirst && (
                <button type="button" onClick={shareImage} disabled={!blob} className="btn btn-success">
                  {icon} {busy ? 'ছবি তৈরি হচ্ছে…' : 'ছবি + মেসেজ পাঠান'}
                </button>
              )}
              {hasImages && !shareFirst && (
                <button type="button" onClick={copyAndOpen} disabled={!blob} className="btn btn-success">
                  {icon} {busy ? 'ছবি তৈরি হচ্ছে…' : 'ছবি কপি করে চ্যাট খুলুন'}
                </button>
              )}
              <button type="button" onClick={textOnly} className={hasImages ? 'btn btn-light border' : 'btn btn-success'}>
                {hasImages ? '💬' : icon} {hasImages ? 'শুধু মেসেজ' : 'WhatsApp খুলুন'}
              </button>
              <button type="button" onClick={copyText} className="btn btn-light border">
                📋 মেসেজ কপি
              </button>
              {hasImages && !shareFirst && <span className="ms-auto small-muted">চ্যাট খুললে Ctrl+V চাপুন → ছবি চলে যাবে</span>}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
