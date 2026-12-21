'use client';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="container py-5" style={{ maxWidth: 560 }}>
      <div className="card p-4">
        <h1 className="h5 fw-bold mb-2">পেজটি লোড করা যায়নি</h1>
        <p className="text-secondary mb-2">সার্ভারে একটা সমস্যা হয়েছে। সাধারণত এর কারণ:</p>
        <ul className="text-secondary">
          <li>ডাটাবেসের লিংক (<code>DATABASE_URL</code>) ভুল, বা Neon-এ <code>schema.sql</code> চালানো হয়নি</li>
          <li>ইন্টারনেট সংযোগের সমস্যা</li>
        </ul>
        {error.digest && <p className="small text-secondary">এরর কোড: <code>{error.digest}</code></p>}
        <div className="d-flex gap-2">
          <button className="btn btn-primary" onClick={() => reset()}>আবার চেষ্টা করুন</button>
          <a className="btn btn-outline-secondary" href="/login">লগইন পেজ</a>
        </div>
      </div>
    </div>
  );
}
