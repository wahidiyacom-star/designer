export default function Loading() {
  return (
    <div className="doc" style={{ minHeight: 420 }}>
      <div className="doc-band" />
      <div className="d-flex align-items-center gap-2 justify-content-center muted" style={{ minHeight: 400 }}>
        <span className="spinner-border spinner-border-sm" style={{ color: 'var(--accent)' }} />
        ডকুমেন্ট তৈরি হচ্ছে…
      </div>
    </div>
  );
}
