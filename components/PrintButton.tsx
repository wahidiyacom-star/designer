'use client';

export default function PrintButton({ label = '🖨 প্রিন্ট' }: { label?: string }) {
  return (
    <button type="button" className="btn btn-light border no-print" onClick={() => window.print()}>
      {label}
    </button>
  );
}
