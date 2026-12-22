'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

type Sug = {
  services: { id: number; name: string; rate: number; unit: string; img: string }[];
  works: { id: number; title: string; category: string; img: string; href: string }[];
};
type Item = { key: string; label: string; sub: string; img: string; go: () => void };

const money = (n: number) => n.toLocaleString('en-IN');

/** হেডারের সার্চ বক্স — টাইপ করলেই প্যাকেজ ও কাজের সাজেশন, Enter চাপলে পুরো ফলাফল */
export default function SearchBox({ className = '' }: { className?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(pathname === '/search' ? params.get('q') ?? '' : '');
  const [sug, setSug] = useState<Sug | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const cache = useRef(new Map<string, Sug>());

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const term = q.trim();
    setActive(-1);
    if (!term) return setSug(null);
    const hit = cache.current.get(term);
    if (hit) return setSug(hit);
    setLoading(true);
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctl.signal })
        .then((r) => r.json())
        .then((d: Sug) => {
          cache.current.set(term, d);
          setSug(d);
        })
        .catch(() => undefined)
        .finally(() => setLoading(false));
    }, 200);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [q]);

  useEffect(() => {
    const close = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const items: Item[] = [
    ...(sug?.services ?? []).map((s) => ({
      key: `s${s.id}`,
      label: s.name,
      sub: s.rate > 0 ? `${money(s.rate)} ৳${s.unit ? ' / ' + s.unit : ''}` : 'প্যাকেজ',
      img: s.img,
      go: () => router.push(`/package/${s.id}`),
    })),
    ...(sug?.works ?? []).map((w) => ({
      key: `w${w.id}`,
      label: w.title,
      sub: w.category || 'পোর্টফোলিও',
      img: w.img,
      go: () => window.open(w.href, '_blank', 'noopener'),
    })),
  ];
  const nServices = sug?.services.length ?? 0;

  const submit = () => {
    const term = q.trim();
    if (!term) return;
    setOpen(false);
    router.push(`/search?q=${encodeURIComponent(term)}`);
  };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' && items.length) {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (a + 1) % items.length);
    } else if (e.key === 'ArrowUp' && items.length) {
      e.preventDefault();
      setActive((a) => (a - 1 + items.length) % items.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (active >= 0 && items[active]) {
        setOpen(false);
        items[active].go();
      } else submit();
    } else if (e.key === 'Escape') setOpen(false);
  };

  const showBox = open && q.trim().length > 0;

  return (
    <div className={`site-search ${className}`} ref={box}>
      <form role="search" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <svg className="ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <input
          type="search"
          value={q}
          placeholder="সেবা, প্যাকেজ বা কাজ খুঁজুন…"
          aria-label="খুঁজুন"
          autoComplete="off"
          enterKeyHint="search"
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
        />
        {q && <button type="button" className="clr" onClick={() => { setQ(''); setSug(null); }} aria-label="মুছুন">✕</button>}
      </form>

      {showBox && (
        <div className="ss-box" role="listbox">
          {items.length === 0 ? (
            <div className="ss-empty">{loading ? 'খোঁজা হচ্ছে…' : `“${q.trim()}” — কিছু পাওয়া যায়নি`}</div>
          ) : (
            items.map((it, i) => (
              <div key={it.key}>
                {i === 0 && nServices > 0 && <div className="ss-head">সেবা ও প্যাকেজ</div>}
                {i === nServices && <div className="ss-head">আমাদের কাজ</div>}
                <button type="button" className={`ss-item ${i === active ? 'on' : ''}`} onMouseEnter={() => setActive(i)} onClick={() => { setOpen(false); it.go(); }}>
                  <span className="ss-img">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {it.img ? <img src={it.img} alt="" referrerPolicy="no-referrer" /> : <span>{it.label.charAt(0)}</span>}
                  </span>
                  <span className="ss-txt">
                    <b>{it.label}</b>
                    <small>{it.sub}</small>
                  </span>
                </button>
              </div>
            ))
          )}
          <button type="button" className="ss-all" onClick={submit}>“{q.trim()}” — সব ফলাফল দেখুন →</button>
        </div>
      )}
    </div>
  );
}
