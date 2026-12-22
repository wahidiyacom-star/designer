'use client';

import { useRouter } from 'next/navigation';

/**
 * প্রিন্ট পেজের উপরের বাটন (প্রিন্টে দেখাবে না)।
 * "বন্ধ করুন" আগের পেজে ফেরত নেয়; সদ্য সেভ করার পর বা সরাসরি লিংকে খুললে closeHref-এ যায়।
 */
export default function PrintToolbar({ closeHref, message, extra, afterSave }: { closeHref: string; message?: string; extra?: React.ReactNode; afterSave?: boolean }) {
  const router = useRouter();

  function close() {
    if (!afterSave && window.history.length > 1) router.back();
    else router.push(closeHref);
  }

  return (
    <div className="print-toolbar no-print">
      {message && <div className="alert alert-success py-2 mb-2">✓ {message}</div>}
      <div className="d-flex flex-wrap gap-2 align-items-center">
        <button className="btn btn-primary" onClick={() => window.print()}>🖨️ প্রিন্ট / PDF</button>
        {extra}
        <button className="btn btn-light border ms-auto" onClick={close}>✕ বন্ধ করুন</button>
      </div>
    </div>
  );
}
