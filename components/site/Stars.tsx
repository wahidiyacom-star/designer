/** তারকা (আংশিকসহ) — সার্ভার ও ক্লায়েন্ট দুই জায়গাতেই চলে */
export default function Stars({ value, size = 15 }: { value: number; size?: number }) {
  const pct = Math.max(0, Math.min(100, (value / 5) * 100));
  return (
    <span className="stars" style={{ fontSize: size }} aria-label={`৫-এর মধ্যে ${value.toFixed(1)}`}>
      <span className="stars-bg">★★★★★</span>
      <span className="stars-fg" style={{ width: `${pct}%` }}>★★★★★</span>
    </span>
  );
}

export const bn = (v: number, d = 0) => v.toLocaleString('bn-BD', { minimumFractionDigits: d, maximumFractionDigits: d });
