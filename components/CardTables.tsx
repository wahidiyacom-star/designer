'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

/**
 * মোবাইলে টেবিলকে কার্ডে রূপ দেওয়ার সহায়ক।
 * যেসব .table-clean টেবিলে শিরোনাম (thead) আছে, সেগুলোর প্রতিটি ঘরে
 * কলামের নাম data-label হিসেবে বসিয়ে দেয় এবং টেবিলে `m-cards` ক্লাস যোগ করে।
 * কার্ডের চেহারা পুরোটাই CSS-এ (শুধু ছোট পর্দায় কাজ করে); ডেস্কটপে কিছুই বদলায় না।
 */
function label(root: ParentNode) {
  root.querySelectorAll<HTMLTableElement>('table.table-clean').forEach((t) => {
    const heads = t.tHead?.rows[0]?.cells;
    if (!heads || heads.length === 0) return;
    const names = Array.from(heads).map((h) => h.textContent?.trim() ?? '');
    t.classList.add('m-cards');
    const rows = [...Array.from(t.tBodies).flatMap((b) => Array.from(b.rows)), ...(t.tFoot ? Array.from(t.tFoot.rows) : [])];
    rows.forEach((r) => {
      let col = 0;
      Array.from(r.cells).forEach((c) => {
        const n = c.colSpan > 1 ? '' : names[col] ?? '';
        if (c.dataset.label !== n) c.dataset.label = n;
        const txt = c.textContent?.trim() ?? '';
        if ((!txt || txt === '—') && !c.querySelector('input,select,button,a,img')) c.classList.add('m-empty');
        else c.classList.remove('m-empty');
        col += c.colSpan || 1;
      });
    });
  });
}

export default function CardTables() {
  const pathname = usePathname();
  useEffect(() => {
    label(document);
    let raf = 0;
    const obs = new MutationObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => label(document));
    });
    obs.observe(document.body, { childList: true, subtree: true });
    return () => {
      obs.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [pathname]);
  return null;
}
