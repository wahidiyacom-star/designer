import 'server-only';
import { db, type Row } from './db';
import { ratingMap } from './reviews';

const n = (v: unknown) => (v == null ? 0 : Number(v));
const s = (v: unknown) => (v == null ? '' : String(v));

// ---------------------------------------------------------------------
// প্যাকেজ (সেবা যেগুলো ওয়েবসাইটে দেখানো হবে)
// ---------------------------------------------------------------------
export type PublicService = {
  id: number; name: string; unit: string; rate: number; description: string; imageUrl: string;
  compareRate: number; delivery: string; details: string; gallery: string[]; specs: string; tags: string; views: number; mockup: string;
  rating: number; reviewCount: number;
};
/** অনুমোদিত রিভিউয়ের গড় যোগ করে */
async function withRatings(list: PublicService[]): Promise<PublicService[]> {
  if (!list.length) return list;
  const m = await ratingMap();
  return list.map((x) => ({ ...x, rating: m.get(x.id)?.avg ?? 0, reviewCount: m.get(x.id)?.count ?? 0 }));
}
const toPublic = (r: Row): PublicService => ({
  id: n(r.id), name: s(r.name), unit: s(r.unit), rate: n(r.rate), description: s(r.description), imageUrl: s(r.image_url),
  compareRate: n(r.compare_rate), delivery: s(r.delivery), details: s(r.details),
  gallery: Array.isArray(r.gallery) ? (r.gallery as unknown[]).map(String) : [],
  specs: s(r.specs), tags: s(r.tags), views: n(r.views), mockup: s(r.mockup) || 'auto', rating: 0, reviewCount: 0,
});

export async function publicServices(): Promise<PublicService[]> {
  const rows = (await db()`
    select id, name, unit, rate::float8 as rate, description, image_url, compare_rate::float8 as compare_rate, delivery, details, gallery, specs, tags, views, mockup
    from services where public and active order by sort, name`) as Row[];
  return withRatings(rows.map(toPublic));
}

/** ওয়েবসাইটের একটি প্যাকেজ (বিস্তারিত পেজের জন্য) */
export async function publicService(id: number): Promise<PublicService | null> {
  const rows = (await db()`
    select id, name, unit, rate::float8 as rate, description, image_url, compare_rate::float8 as compare_rate, delivery, details, gallery, specs, tags, views, mockup
    from services where id = ${id} and public and active`) as Row[];
  return rows[0] ? (await withRatings([toPublic(rows[0])]))[0] : null;
}

/** ওয়েবসাইটের সার্চ: প্রতিটি শব্দ নাম/বিবরণ/কীওয়ার্ডের কোথাও থাকতে হবে */
export function searchWords(q: string): string[] {
  return q
    .toLowerCase()
    .replace(/[%_\\]/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter(Boolean)
    .slice(0, 6);
}

export async function searchServices(q: string, limit = 24): Promise<PublicService[]> {
  const words = searchWords(q);
  if (!words.length) return [];
  const rows = (await db()`
    select id, name, unit, rate::float8 as rate, description, image_url, compare_rate::float8 as compare_rate, delivery, details, gallery, specs, tags, views, mockup
    from services
    where public and active and not exists (
      select 1 from unnest(${words}::text[]) w
      where lower(name || ' ' || description || ' ' || tags || ' ' || details || ' ' || specs) not like '%' || w || '%'
    )
    order by (case when lower(name) like '%' || ${words[0]} || '%' then 0 else 1 end), views desc, sort, name
    limit ${limit}`) as Row[];
  return withRatings(rows.map(toPublic));
}

export async function searchPortfolio(q: string, limit = 24): Promise<PortfolioItem[]> {
  const words = searchWords(q);
  if (!words.length) return [];
  const rows = (await db()`
    select * from portfolio_items
    where published and not exists (
      select 1 from unnest(${words}::text[]) w
      where lower(title || ' ' || category || ' ' || client_name || ' ' || description) not like '%' || w || '%'
    )
    order by (case when lower(title) like '%' || ${words[0]} || '%' then 0 else 1 end), sort, id desc
    limit ${limit}`) as Row[];
  return rows.map(mapPortfolio);
}

/** প্যাকেজ পেজ দেখা হলে গণনা বাড়ায় (ব্যর্থ হলেও পেজ চলবে) */
export async function bumpServiceView(id: number) {
  await db()`update services set views = views + 1 where id = ${id}`;
}

/** প্যাকেজের সাথে মেলে এমন পোর্টফোলিও কাজ — ধরন বা কীওয়ার্ড মিললে আগে, না মিললে সাম্প্রতিক কাজ */
export async function relatedPortfolio(words: string[], limit = 8): Promise<PortfolioItem[]> {
  const keys = words.map((w) => w.trim().toLowerCase()).filter((w) => w.length > 1).slice(0, 12);
  const rows = (await db()`
    select * from portfolio_items
    where published
    order by (case when exists (
               select 1 from unnest(${keys}::text[]) k
               where lower(category) like '%' || k || '%' or lower(title) like '%' || k || '%' or k like '%' || lower(category) || '%' and category <> ''
             ) then 0 else 1 end), sort, id desc
    limit ${limit}`) as Row[];
  return rows.map(mapPortfolio);
}

// ---------------------------------------------------------------------
// পোর্টফোলিও
// ---------------------------------------------------------------------
export type PortfolioItem = {
  id: number;
  title: string;
  category: string;
  clientName: string;
  description: string;
  imageUrl: string;
  linkUrl: string;
  published: boolean;
  sort: number;
};

const mapPortfolio = (r: Row): PortfolioItem => ({
  id: n(r.id),
  title: s(r.title),
  category: s(r.category),
  clientName: s(r.client_name),
  description: s(r.description),
  imageUrl: s(r.image_url),
  linkUrl: s(r.link_url),
  published: Boolean(r.published),
  sort: n(r.sort),
});

export async function listPortfolio(opts: { onlyPublished: boolean; category?: string; limit?: number }): Promise<PortfolioItem[]> {
  const cat = (opts.category ?? '').trim();
  const rows = (await db()`
    select * from portfolio_items
    where (${opts.onlyPublished} = false or published)
      and (${cat} = '' or lower(category) = lower(${cat}))
    order by sort, id desc
    limit ${opts.limit ?? 500}`) as Row[];
  return rows.map(mapPortfolio);
}

export async function portfolioCategories(): Promise<string[]> {
  const rows = (await db()`
    select category from portfolio_items where published and category <> ''
    group by category order by count(*) desc`) as Row[];
  return rows.map((r) => s(r.category));
}

export async function savePortfolio(p: Omit<PortfolioItem, 'id' | 'sort'> & { id: number | null }) {
  const sql = db();
  if (p.id) {
    await sql`
      update portfolio_items set title = ${p.title}, category = ${p.category}, client_name = ${p.clientName},
        description = ${p.description}, image_url = ${p.imageUrl}, link_url = ${p.linkUrl}, published = ${p.published}::boolean
      where id = ${p.id}::bigint`;
  } else {
    await sql`
      insert into portfolio_items (title, category, client_name, description, image_url, link_url, published, sort)
      values (${p.title}, ${p.category}, ${p.clientName}, ${p.description}, ${p.imageUrl}, ${p.linkUrl}, ${p.published}::boolean,
              coalesce((select min(sort) - 1 from portfolio_items), 0))`;
  }
}

export async function setPortfolioPublished(id: number, published: boolean) {
  await db()`update portfolio_items set published = ${published}::boolean where id = ${id}::bigint`;
}

export async function deletePortfolio(id: number) {
  await db()`delete from portfolio_items where id = ${id}::bigint`;
}

/** উপরে/নিচে সরানো — পাশের আইটেমের সাথে ক্রম অদলবদল */
export async function movePortfolio(id: number, dir: -1 | 1) {
  const sql = db();
  const rows = (await sql`select id, sort from portfolio_items order by sort, id desc`) as Row[];
  const i = rows.findIndex((r) => n(r.id) === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= rows.length) return;
  const list = rows.map((r) => n(r.id));
  [list[i], list[j]] = [list[j], list[i]];
  await sql`
    update portfolio_items p set sort = x.ord
    from jsonb_to_recordset(${JSON.stringify(list.map((pid, ord) => ({ id: pid, ord })))}::jsonb) as x(id bigint, ord int)
    where p.id = x.id`;
}

// ---------------------------------------------------------------------
// অনলাইন অর্ডার
// ---------------------------------------------------------------------
export type OrderStatus = 'new' | 'contacted' | 'converted' | 'cancelled';
export type Order = {
  id: number;
  orderNo: number;
  name: string;
  mobile: string;
  email: string;
  company: string;
  service: string;
  details: string;
  referenceLink: string;
  budget: string;
  deadline: string | null;
  status: OrderStatus;
  adminNote: string;
  voucherNo: number | null;
  createdAt: string;
};

const mapOrder = (r: Row): Order => ({
  id: n(r.id),
  orderNo: n(r.order_no),
  name: s(r.name),
  mobile: s(r.mobile),
  email: s(r.email),
  company: s(r.company),
  service: s(r.service),
  details: s(r.details),
  referenceLink: s(r.reference_link),
  budget: s(r.budget),
  deadline: r.deadline ? s(r.deadline) : null,
  status: s(r.status) as OrderStatus,
  adminNote: s(r.admin_note),
  voucherNo: r.voucher_no == null ? null : n(r.voucher_no),
  createdAt: s(r.created_at),
});

const ORDER_COLS = `o.*, to_char(o.deadline, 'YYYY-MM-DD') as deadline,
  to_char(o.created_at at time zone 'Asia/Dhaka', 'YYYY-MM-DD HH12:MI AM') as created_at, v.voucher_no`;

export async function createOrder(o: Omit<Order, 'id' | 'orderNo' | 'status' | 'adminNote' | 'voucherNo' | 'createdAt'>): Promise<number | 'too_fast'> {
  const sql = db();
  // একই নম্বর থেকে ১ মিনিটে একাধিক অর্ডার ঠেকানো (ভুলে দুইবার চাপা / স্প্যাম)
  const recent = (await sql`select 1 from orders where mobile = ${o.mobile} and created_at > now() - interval '1 minute'`) as Row[];
  if (recent.length) return 'too_fast';
  const rows = (await sql`
    insert into orders (name, mobile, email, company, service, details, reference_link, budget, deadline)
    values (${o.name}, ${o.mobile}, ${o.email}, ${o.company}, ${o.service}, ${o.details}, ${o.referenceLink}, ${o.budget}, ${o.deadline}::date)
    returning order_no`) as Row[];
  return n(rows[0].order_no);
}

export async function listOrders(status: OrderStatus | null): Promise<Order[]> {
  const rows = (await db().query(
    `select ${ORDER_COLS} from orders o left join vouchers v on v.id = o.voucher_id
     where ($1::text is null or o.status = $1::text) order by o.created_at desc limit 500`,
    [status],
  )) as Row[];
  return rows.map(mapOrder);
}

export async function getOrder(id: number): Promise<Order | null> {
  if (!Number.isInteger(id) || id <= 0) return null;
  const rows = (await db().query(`select ${ORDER_COLS} from orders o left join vouchers v on v.id = o.voucher_id where o.id = $1::bigint`, [id])) as Row[];
  return rows.length ? mapOrder(rows[0]) : null;
}

export async function updateOrder(id: number, status: OrderStatus, adminNote: string) {
  await db()`update orders set status = ${status}, admin_note = ${adminNote} where id = ${id}::bigint`;
}

export async function linkOrderToInvoice(orderId: number, voucherNo: number) {
  await db()`
    update orders set status = 'converted', voucher_id = (select id from vouchers where voucher_no = ${voucherNo}::int)
    where id = ${orderId}::bigint`;
}

export async function orderCounts(): Promise<Record<OrderStatus, number>> {
  const rows = (await db()`select status, count(*)::int as c from orders group by status`) as Row[];
  const out: Record<OrderStatus, number> = { new: 0, contacted: 0, converted: 0, cancelled: 0 };
  for (const r of rows) out[s(r.status) as OrderStatus] = n(r.c);
  return out;
}
