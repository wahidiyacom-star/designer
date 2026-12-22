import 'server-only';
import { db, type Row } from './db';

const n = (v: unknown) => (v == null ? 0 : Number(v));
const s = (v: unknown) => (v == null ? '' : String(v));

export type ReviewStatus = 'pending' | 'approved' | 'hidden';
export type Review = {
  id: number;
  serviceId: number;
  serviceName: string;
  name: string;
  mobile: string;
  rating: number;
  comment: string;
  status: ReviewStatus;
  verified: boolean;
  reply: string;
  createdAt: string;
};
export type RatingSummary = { avg: number; count: number; dist: number[] /* ৫★ থেকে ১★ */ };

const map = (r: Row): Review => ({
  id: n(r.id),
  serviceId: n(r.service_id),
  serviceName: s(r.service_name),
  name: s(r.name),
  mobile: s(r.mobile),
  rating: n(r.rating),
  comment: s(r.comment),
  status: s(r.status) as ReviewStatus,
  verified: Boolean(r.verified),
  reply: s(r.reply),
  createdAt: s(r.created_at),
});

/** সব প্যাকেজের গড় রেটিং (টেবিল না থাকলে খালি) */
export async function ratingMap(): Promise<Map<number, { avg: number; count: number }>> {
  try {
    const rows = (await db()`
      select service_id, avg(rating)::float8 as avg, count(*)::int as c
      from reviews where status = 'approved' group by service_id`) as Row[];
    return new Map(rows.map((r) => [n(r.service_id), { avg: n(r.avg), count: n(r.c) }]));
  } catch {
    return new Map();
  }
}

export async function ratingSummary(serviceId: number): Promise<RatingSummary> {
  const rows = (await db()`
    select rating, count(*)::int as c from reviews
    where service_id = ${serviceId} and status = 'approved' group by rating`) as Row[];
  const dist = [0, 0, 0, 0, 0];
  let sum = 0;
  let count = 0;
  for (const r of rows) {
    const k = n(r.rating);
    dist[5 - k] = n(r.c);
    sum += k * n(r.c);
    count += n(r.c);
  }
  return { avg: count ? sum / count : 0, count, dist };
}

export async function approvedReviews(serviceId: number, limit = 30): Promise<Review[]> {
  const rows = (await db()`
    select r.id, r.service_id, r.name, r.mobile, r.rating, r.comment, r.status, r.verified, r.reply, to_char(r.created_at at time zone 'Asia/Dhaka', 'YYYY-MM-DD') as created_at
    from reviews r where r.service_id = ${serviceId} and r.status = 'approved'
    order by r.created_at desc limit ${limit}`) as Row[];
  return rows.map(map);
}

/** পাবলিক রিভিউ জমা — একই নম্বর থেকে একই প্যাকেজে ২৪ ঘণ্টায় একবার */
export async function createReview(r: { serviceId: number; name: string; mobile: string; rating: number; comment: string; verifiedHint: boolean }): Promise<'ok' | 'dupe' | 'no_service'> {
  const sql = db();
  const sv = (await sql`select id from services where id = ${r.serviceId} and public and active`) as Row[];
  if (!sv.length) return 'no_service';
  const dupe = (await sql`
    select 1 from reviews where service_id = ${r.serviceId} and mobile = ${r.mobile}
      and created_at > now() - interval '24 hours' limit 1`) as Row[];
  if (dupe.length) return 'dupe';
  await sql`
    insert into reviews (service_id, name, mobile, rating, comment, verified)
    values (${r.serviceId}, ${r.name}, ${r.mobile}, ${r.rating}, ${r.comment},
            ${r.verifiedHint}::boolean or exists (select 1 from customers c join vouchers v on v.customer_id = c.id where c.mobile = ${r.mobile}))`;
  return 'ok';
}

export async function listReviews(status: ReviewStatus | null): Promise<Review[]> {
  const rows = (await db()`
    select r.id, r.service_id, r.name, r.mobile, r.rating, r.comment, r.status, r.verified, r.reply, sv.name as service_name, to_char(r.created_at at time zone 'Asia/Dhaka', 'YYYY-MM-DD') as created_at
    from reviews r join services sv on sv.id = r.service_id
    where (${status}::text is null or r.status = ${status})
    order by r.created_at desc limit 300`) as Row[];
  return rows.map(map);
}

export async function reviewCounts(): Promise<Record<ReviewStatus, number>> {
  const out: Record<ReviewStatus, number> = { pending: 0, approved: 0, hidden: 0 };
  try {
    const rows = (await db()`select status, count(*)::int as c from reviews group by status`) as Row[];
    for (const r of rows) out[s(r.status) as ReviewStatus] = n(r.c);
  } catch {
    /* টেবিল না থাকলে শূন্য */
  }
  return out;
}

export async function setReviewStatus(id: number, status: ReviewStatus) {
  const rows = (await db()`update reviews set status = ${status} where id = ${id} returning service_id`) as Row[];
  return rows[0] ? n(rows[0].service_id) : null;
}

export async function setReviewReply(id: number, reply: string) {
  const rows = (await db()`update reviews set reply = ${reply} where id = ${id} returning service_id`) as Row[];
  return rows[0] ? n(rows[0].service_id) : null;
}

export async function deleteReview(id: number) {
  const rows = (await db()`delete from reviews where id = ${id} returning service_id`) as Row[];
  return rows[0] ? n(rows[0].service_id) : null;
}
