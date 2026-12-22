// পেজ বদলানোর সাথে সাথে এটা দেখায় (মেনু থাকে), ডাটা এলেই আসল পেজ
export default function Loading() {
  return (
    <div className="d-flex align-items-center gap-2 muted py-5 justify-content-center">
      <span className="spinner-border spinner-border-sm" style={{ color: 'var(--accent)' }} />
      লোড হচ্ছে…
    </div>
  );
}
