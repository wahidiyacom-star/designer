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
