import 'server-only';
import { neon } from '@neondatabase/serverless';

type Sql = ReturnType<typeof neon>;
let client: Sql | null = null;

/** Neon HTTP ক্লায়েন্ট (প্রথম ব্যবহারে তৈরি হয়, যাতে বিল্ডের সময় env না থাকলেও সমস্যা না হয়) */
export function db(): Sql {
  if (!client) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL এনভায়রনমেন্ট ভেরিয়েবল সেট করা নেই।');
    client = neon(url);
  }
  return client;
}

export type Row = Record<string, unknown>;

/** ডাটাবেসের ভুলকে বাংলায় বোঝার মতো করে — কোন কলাম/টেবিল নেই সেটাও বলে দেয় */
export function dbErrorText(e: unknown, fallback = 'সেভ করতে সমস্যা হয়েছে।'): string {
  const err = e as { code?: string; message?: string };
  const msg = String(err?.message ?? '');
  if (err?.code === '42703' || /column .* does not exist/i.test(msg)) {
    const col = /column "?([\w.]+)"? (?:of relation "?\w+"? )?does not exist/i.exec(msg)?.[1] ?? '';
    return `ডাটাবেসে নতুন ঘর${col ? ` (${col})` : ''} এখনো যোগ হয়নি — Neon → SQL Editor-এ সর্বশেষ db/schema.sql পুরোটা চালান।`;
  }
  if (err?.code === '42P01' || /relation .* does not exist/i.test(msg)) return 'ডাটাবেসে টেবিল নেই — Neon-এ db/schema.sql পুরোটা চালান।';
  if (err?.code === '23505') return 'এই নামে আগেই একটি আছে।';
  return msg ? `${fallback} (${msg.slice(0, 160)})` : fallback;
}
