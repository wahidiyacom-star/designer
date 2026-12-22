import { NextResponse } from 'next/server';
import { behanceProjectId, imageSrc, openLink } from '@/lib/drive';
import { searchPortfolio, searchServices } from '@/lib/site';

/** হেডারের সার্চ বক্সের তাৎক্ষণিক সাজেশন */
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get('q') ?? '').trim().slice(0, 80);
  if (q.length < 1) return NextResponse.json({ services: [], works: [] });
  const [sv, pf] = await Promise.all([searchServices(q, 5).catch(() => []), searchPortfolio(q, 4).catch(() => [])]);
  return NextResponse.json(
    {
      services: sv.map((x) => ({ id: x.id, name: x.name, rate: x.rate, unit: x.unit, img: imageSrc(x.imageUrl || x.gallery.find((u) => !behanceProjectId(u)) || '', 160) })),
      works: pf.map((x) => ({ id: x.id, title: x.title, category: x.category, img: imageSrc(x.imageUrl, 160), href: openLink(x.linkUrl || x.imageUrl) })),
    },
    { headers: { 'Cache-Control': 'public, max-age=30, s-maxage=60' } },
  );
}
