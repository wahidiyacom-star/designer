'use client';

import { useState } from 'react';

/** লিংক শেয়ার: মোবাইলে ফোনের শেয়ার মেনু, কম্পিউটারে লিংক কপি */
export default function ShareButton({ title, className = 'btn btn-light border' }: { title: string; className?: string }) {
  const [done, setDone] = useState(false);
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) return await navigator.share({ title, url });
      await navigator.clipboard.writeText(url);
      setDone(true);
      setTimeout(() => setDone(false), 1800);
    } catch {
      /* ব্যবহারকারী বাতিল করেছেন */
    }
  };
  return (
    <button type="button" className={className} onClick={share}>
      {done ? '✓ লিংক কপি হয়েছে' : '↗ শেয়ার'}
    </button>
  );
}
