import Link from 'next/link';
import ReviewAdmin from '@/components/ReviewAdmin';
import { Empty, PageHead } from '@/components/ui';
import { requireAuth } from '@/lib/auth';
import { listReviews, reviewCounts, type ReviewStatus } from '@/lib/reviews';

export const metadata = { title: 'রিভিউ' };

const TABS: { key: ReviewStatus | 'all'; label: string }[] = [
  { key: 'pending', label: 'অনুমোদনের অপেক্ষায়' },
  { key: 'approved', label: 'দেখানো হচ্ছে' },
  { key: 'hidden', label: 'লুকানো' },
  { key: 'all', label: 'সব' },
];

export default async function ReviewsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAuth();
  const sp = await searchParams;
  const st = (TABS.some((t) => t.key === sp.status) ? sp.status : 'pending') as ReviewStatus | 'all';
  const [rows, counts] = await Promise.all([listReviews(st === 'all' ? null : st).catch(() => null), reviewCounts()]);
  const total = counts.pending + counts.approved + counts.hidden;

  return (
    <>
      <PageHead title="রিভিউ" sub="ওয়েবসাইটের প্যাকেজে ক্লায়েন্টদের দেওয়া রিভিউ — অনুমোদন দিলে তবেই সাইটে দেখাবে।" />
      <div className="tabs-pill mb-3">
        {TABS.map((t) => (
          <Link key={t.key} href={`/reviews?status=${t.key}`} className={st === t.key ? 'active' : ''}>
            {t.label} ({t.key === 'all' ? total : counts[t.key]})
          </Link>
        ))}
      </div>
      {rows === null ? (
        <div className="alert alert-warning">রিভিউয়ের টেবিল নেই — Neon → SQL Editor-এ সর্বশেষ db/schema.sql চালান।</div>
      ) : rows.length === 0 ? (
        <div className="panel"><Empty>এখানে কোনো রিভিউ নেই।</Empty></div>
      ) : (
        rows.map((r) => <ReviewAdmin key={r.id} r={r} />)
      )}
    </>
  );
}
