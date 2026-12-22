'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { addStarterServices, deleteService, toggleService, toggleServicePublic } from '@/actions/services';
import { behanceProjectId, imageSrc } from '@/lib/drive';
import { formatMoney } from '@/lib/format';
import type { Service } from '@/lib/queries';

export default function ServiceList({ services, empty }: { services: Service[]; empty: boolean }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      setError('');
      const r = await fn();
      if (!r.ok) return setError(r.error ?? 'সমস্যা হয়েছে।');
      router.refresh();
    });

  if (empty) {
    return (
      <div className="panel text-center py-5">
        <p className="muted mb-3">এখনো কোনো সেবা যোগ করা হয়নি।</p>
        <div className="d-flex gap-2 justify-content-center flex-wrap">
          <Link href="/services/new" className="btn btn-primary">＋ নতুন সেবা</Link>
          <button className="btn btn-outline-primary" disabled={pending} onClick={() => run(addStarterServices)}>সাধারণ ডিজাইন সেবাগুলো যোগ করুন</button>
        </div>
        <div className="small-muted mt-2">(দর ০ থাকবে — পরে নিজের দর বসিয়ে নেবেন)</div>
      </div>
    );
  }

  return (
    <div className="panel">
      {error && <div className="alert alert-danger m-3 mb-0 py-2">{error}</div>}
      {services.length === 0 ? (
        <div className="text-center muted py-5">এই ফিল্টারে কোনো সেবা নেই।</div>
      ) : (
        <div className="table-responsive">
          <table className="table table-clean align-middle">
            <thead>
              <tr>
                <th>সেবা</th>
                <th>একক</th>
                <th className="num">দর</th>
                <th className="num">দেখা</th>
                <th style={{ width: 80 }}>চালু</th>
                <th style={{ width: 100 }}>ওয়েবসাইটে</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {services.map((s) => {
                const img = imageSrc(s.imageUrl || s.gallery.find((u) => !behanceProjectId(u)) || '', 160);
                return (
                  <tr key={s.id} className={s.active ? '' : 'svc-off'}>
                    <td>
                      <Link href={`/services/${s.id}/edit`} className="svc-cell text-decoration-none">
                        <span className="svc-thumb">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          {img ? <img src={img} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span>{s.name.charAt(0)}</span>}
                        </span>
                        <span className="min-w-0">
                          <b className="d-block text-body">{s.name}</b>
                          <small className="muted">
                            {[
                              s.gallery.length ? `${s.gallery.length}টি ছবি` : '',
                              s.delivery,
                              s.tags.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 3).join(', '),
                            ].filter(Boolean).join(' · ') || (s.active ? 'চালু' : 'বন্ধ')}
                          </small>
                        </span>
                      </Link>
                    </td>
                    <td>{s.unit || '—'}</td>
                    <td className="num">
                      {s.rate === 0 ? <span className="text-danger">দর নেই</span> : <b>{formatMoney(s.rate)} ৳</b>}
                      {s.compareRate > s.rate && s.rate > 0 && <div><del className="small muted">{formatMoney(s.compareRate)} ৳</del></div>}
                    </td>
                    <td className="num muted">{s.views ? s.views.toLocaleString('bn-BD') : '—'}</td>
                    <td>
                      <div className="form-check form-switch m-0" title="ইনভয়েসে সাজেশনে আসবে">
                        <input className="form-check-input" type="checkbox" role="switch" checked={s.active} disabled={pending}
                          onChange={(e) => run(() => toggleService(s.id, e.target.checked))} aria-label={`${s.name} চালু/বন্ধ`} />
                      </div>
                    </td>
                    <td>
                      <div className="form-check form-switch m-0" title="ওয়েবসাইটে প্যাকেজ হিসেবে দেখাবে">
                        <input className="form-check-input" type="checkbox" role="switch" checked={s.isPublic} disabled={pending}
                          onChange={(e) => run(() => toggleServicePublic(s.id, e.target.checked))} aria-label={`${s.name} ওয়েবসাইটে`} />
                      </div>
                    </td>
                    <td className="text-end text-nowrap">
                      <Link className="btn btn-sm btn-light" href={`/services/${s.id}/edit`}>এডিট</Link>{' '}
                      {s.isPublic && s.active && <a className="btn btn-sm btn-light" href={`/package/${s.id}`} target="_blank" rel="noreferrer" title="ওয়েবসাইটে দেখুন">↗</a>}{' '}
                      <button className="btn btn-sm btn-light text-danger" disabled={pending}
                        onClick={() => confirm(`"${s.name}" সেবাটি মুছবেন? আগের ইনভয়েসে কোনো প্রভাব পড়বে না।`) && run(() => deleteService(s.id))}>মুছুন</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
