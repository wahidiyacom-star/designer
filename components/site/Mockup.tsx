'use client';

import { useState } from 'react';

/**
 * সমতল ডিজাইনের ছবিকে CSS দিয়ে মকআপের মতো সাজিয়ে দেখায় — আলাদা মকআপ বানাতে হয় না।
 * kind = 'auto' হলে ছবির মাপ দেখে নিজে বেছে নেয়:
 *   খাড়া (২:৩-এর কাছাকাছি) → বই, একটু কম খাড়া → পোস্টার, বর্গ → সোশ্যাল পোস্ট,
 *   ভিজিটিং কার্ডের মাপ → কার্ড, অনেক চওড়া → ব্যানার।
 * 'fill' = নিজের বানানো মকআপ, ঘর ভরে দেখাবে। 'none' = শুধু ছবি, পুরোটা।
 */
export type MockupKind = 'auto' | 'book' | 'poster' | 'card' | 'banner' | 'social' | 'fill' | 'none';

export const MOCKUP_OPTIONS: { value: MockupKind; label: string }[] = [
  { value: 'auto', label: 'স্বয়ংক্রিয় (ছবির মাপ দেখে)' },
  { value: 'book', label: 'বই / প্রচ্ছদ' },
  { value: 'poster', label: 'পোস্টার / লিফলেট' },
  { value: 'card', label: 'ভিজিটিং কার্ড' },
  { value: 'banner', label: 'ব্যানার / ফেস্টুন' },
  { value: 'social', label: 'সোশ্যাল মিডিয়া পোস্ট' },
  { value: 'fill', label: 'নিজের মকআপ (ঘর ভরে দেখাবে)' },
  { value: 'none', label: 'মকআপ ছাড়া (শুধু ছবি)' },
];

function pick(ratio: number): Exclude<MockupKind, 'auto'> {
  if (ratio < 0.72) return 'book';
  if (ratio < 0.92) return 'poster';
  if (ratio < 1.15) return 'social';
  if (ratio < 2.1) return 'card';
  return 'banner';
}

export default function Mockup({ src, kind = 'auto', alt = '' }: { src: string; kind?: MockupKind | string; alt?: string }) {
  const [ratio, setRatio] = useState<number | null>(null);
  const k = (kind === 'auto' || !MOCKUP_OPTIONS.some((o) => o.value === kind) ? (ratio ? pick(ratio) : null) : kind) as Exclude<MockupKind, 'auto'> | null;

  const img = (cls: string, a = alt) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={cls}
      src={src}
      alt={a}
      loading="lazy"
      referrerPolicy="no-referrer"
      onLoad={(e) => {
        const t = e.currentTarget;
        if (!ratio && t.naturalWidth) setRatio(t.naturalWidth / t.naturalHeight);
      }}
    />
  );

  // মাপ জানার আগে (স্বয়ংক্রিয়) — আগের মতো পুরো ছবি, ঝাপসা পেছন
  if (!k || k === 'none') {
    return (
      <span className="mk mk-none">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="mk-blur" src={src} alt="" aria-hidden referrerPolicy="no-referrer" />
        {img('mk-plain')}
      </span>
    );
  }

  if (k === 'fill') return <span className="mk mk-fill">{img('mk-cover')}</span>;

  if (k === 'book') {
    return (
      <span className="mk mk-book">
        <span className="mk-book-3d">
          {img('mk-book-front')}
          <span className="mk-book-spine" />
          <span className="mk-book-pages" />
        </span>
        <span className="mk-floor" />
      </span>
    );
  }

  if (k === 'poster') {
    return (
      <span className="mk mk-poster">
        <span className="mk-poster-frame">{img('mk-poster-img')}</span>
        <span className="mk-floor" />
      </span>
    );
  }

  if (k === 'card') {
    return (
      <span className="mk mk-card">
        <span className="mk-card-back">{img('mk-card-img', '')}</span>
        <span className="mk-card-front">{img('mk-card-img')}</span>
      </span>
    );
  }

  if (k === 'banner') {
    return (
      <span className="mk mk-banner">
        <span className="mk-banner-rope l" />
        <span className="mk-banner-rope r" />
        <span className="mk-banner-cloth">{img('mk-banner-img')}</span>
      </span>
    );
  }

  // social
  return (
    <span className="mk mk-social">
      <span className="mk-phone">
        <span className="mk-phone-bar">
          <i />
          <b />
        </span>
        {img('mk-social-img')}
        <span className="mk-phone-acts">♡ ◯ ➤</span>
      </span>
    </span>
  );
}
