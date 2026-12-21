import 'server-only';

/** যেসব Environment Variable বসানো নেই তাদের তালিকা */
export function missingEnv(): string[] {
  const missing: string[] = [];
  if (!process.env.DATABASE_URL) missing.push('DATABASE_URL');
  if (!process.env.ADMIN_PASSWORD) missing.push('ADMIN_PASSWORD');
  if (!process.env.SESSION_SECRET) missing.push('SESSION_SECRET');
  else if (process.env.SESSION_SECRET.length < 32) missing.push('SESSION_SECRET (কমপক্ষে ৩২ অক্ষর হতে হবে)');
  return missing;
}
