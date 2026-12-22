'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

/** ওয়েবসাইটের হেডারে: লগইন ▾ → ক্লায়েন্ট / অ্যাডমিন */
export default function LoginMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  return (
    <div className="login-menu" ref={ref}>
      <button type="button" className="btn btn-light border" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        লগইন ▾
      </button>
      {open && (
        <div className="menu" role="menu">
          <Link href="/login?as=client" role="menuitem" onClick={() => setOpen(false)}>
            <span className="ico">👤</span>
            <span>ক্লায়েন্ট লগইন<small>নিজের ইনভয়েস ও হিসাব দেখুন</small></span>
          </Link>
          <Link href="/login?as=admin" role="menuitem" onClick={() => setOpen(false)}>
            <span className="ico">🔐</span>
            <span>অ্যাডমিন লগইন<small>প্রতিষ্ঠানের হিসাব পরিচালনা</small></span>
          </Link>
        </div>
      )}
    </div>
  );
}
