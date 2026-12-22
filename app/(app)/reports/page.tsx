import Link from 'next/link';
import DateInput from '@/components/DateInput';
import PrintButton from '@/components/PrintButton';
import { Empty } from '@/components/ui';
import { requireAuth } from '@/lib/auth';
import { formatDate, formatMoney, formatQty, isISODate, round2, todayISO } from '@/lib/format';
import { normalizeMobile } from '@/lib/phone';
import { clientOptions, listServices, reportLines, usedCategories, type ReportLine } from '@/lib/queries';
import { getSettings } from '@/lib/settings';

export const metadata = { title: 'কাজের রিপোর্ট' };

const MODES = [
  { key: 'category', label: 'কাজের ধরন অনুযায়ী' },
  { key: 'client', label: 'ক্লায়েন্ট অনুযায়ী' },
  { key: 'day', label: 'দিন অনুযায়ী' },
  { key: 'month', label: 'মাস অনুযায়ী' },
  { key: 'detail', label: 'বিস্তারিত (প্রতিটি কাজ)' },
] as const;
type Mode = (typeof MODES)[number]['key'];

const BN_MONTH = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
const NONE = '__none';

type Group = { key: string; label: string; sub?: string; invoices: Set<number>; qty: number; gross: number; net: number; drill: Record<string, string> };

function group(lines: ReportLine[], mode: Exclude<Mode, 'detail'>): Group[] {
  const map = new Map<string, Group>();
  for (const l of lines) {
    let key: string, label: string, sub: string | undefined, drill: Record<string, string>;
    if (mode === 'category') {
      key = l.category.trim().toLowerCase() || NONE;
      label = l.category || '(ধরন দেওয়া নেই)';
      drill = { cat: l.category || NONE };
    } else if (mode === 'client') {
      key = l.mobile;
      label = l.customerName || l.mobile;
      sub = l.company || l.mobile;
      drill = { client: l.mobile };
    } else if (mode === 'day') {
      key = l.date;
      label = formatDate(l.date);
      drill = { from: l.date, to: l.date };
    } else {
      key = l.date.slice(0, 7);
      label = `${BN_MONTH[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}`;
      const [y, m] = key.split('-').map(Number);
      const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
      drill = { from: `${key}-01`, to: `${key}-${String(last).padStart(2, '0')}` };
    }
    const g = map.get(key) ?? { key, label, sub, invoices: new Set<number>(), qty: 0, gross: 0, net: 0, drill };
    g.invoices.add(l.voucherNo);
    g.qty += l.qty;
    g.gross += l.gross;
    g.net += l.net;
    map.set(key, g);
  }
  const list = [...map.values()];
  // দিন/মাস: তারিখের ক্রমে; বাকিগুলো: বেশি আয় আগে
  return mode === 'day' || mode === 'month' ? list.sort((a, b) => a.key.localeCompare(b.key)) : list.sort((a, b) => b.net - a.net);
}

type SP = { mode?: string; from?: string; to?: string; cat?: string; client?: string };

export default async function ReportsPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAuth();
  const sp = await searchParams;
  const today = todayISO();
  const mode: Mode = (MODES.some((m) => m.key === sp.mode) ? sp.mode : 'category') as Mode;
  const touched = sp.from !== undefined || sp.to !== undefined;
  const from = isISODate(sp.from) ? sp.from : touched ? null : today.slice(0, 8) + '01';
  const to = isISODate(sp.to) ? sp.to : touched ? null : today;
  const cat = (sp.cat ?? '').trim();
  const clientRaw = (sp.client ?? '').trim();
  const mobile = clientRaw ? normalizeMobile(clientRaw) : null;

  const [lines, s, services, cats, clients] = await Promise.all([
    reportLines({ from, to, category: cat, mobile }),
    getSettings(),
    listServices(false),
    usedCategories(),
    clientOptions(),
  ]);
  const catOptions = [...new Set([...services.map((x) => x.name), ...cats])];
  const clientLabel = mobile ? clients.find((c) => c.mobile === mobile)?.label : undefined;

  const total = {
    invoices: new Set(lines.map((l) => l.voucherNo)).size,
    qty: round2(lines.reduce((x, l) => x + l.qty, 0)),
    gross: round2(lines.reduce((x, l) => x + l.gross, 0)),
    net: round2(lines.reduce((x, l) => x + l.net, 0)),
  };
  const discount = round2(total.gross - total.net);
  const groups = mode === 'detail' ? [] : group(lines, mode);

  const baseQs = { ...(from ? { from } : {}), ...(to ? { to } : {}), ...(cat ? { cat } : {}), ...(mobile ? { client: mobile } : {}) };
  const drillHref = (d: Record<string, string>) => `/reports?${new URLSearchParams({ ...baseQs, ...d, mode: 'detail' })}`;

  const range = `${from ? formatDate(from) : 'শুরু'} — ${to ? formatDate(to) : 'আজ'}`;
  const filterText = [cat ? `কাজের ধরন: ${cat === NONE ? '(ধরন দেওয়া নেই)' : cat}` : '', mobile ? `ক্লায়েন্ট: ${clientLabel || mobile}` : ''].filter(Boolean).join(' · ');

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">কাজের রিপোর্ট</h1>
          <p className="page-sub">{MODES.find((m) => m.key === mode)!.label} · {range}{filterText ? ` · ${filterText}` : ''}</p>
        </div>
        <PrintButton />
      </div>

      <form className="panel panel-body mb-3 no-print" method="get">
        <div className="row g-2 align-items-end">
          <div className="col-md-6 col-lg-3">
            <label className="form-label">সাজানো হবে</label>
            <select name="mode" defaultValue={mode} className="form-select">
              {MODES.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}
            </select>
          </div>
          <div className="col-6 col-lg-2">
            <label className="form-label">শুরুর তারিখ</label>
            <DateInput key={`f${from}`} name="from" defaultValue={from ?? ''} />
          </div>
          <div className="col-6 col-lg-2">
            <label className="form-label">শেষ তারিখ</label>
            <DateInput key={`t${to}`} name="to" defaultValue={to ?? ''} />
          </div>
          <div className="col-md-6 col-lg-2">
            <label className="form-label">কাজের ধরন</label>
            <input name="cat" list="rep-cats" defaultValue={cat === NONE ? '' : cat} className="form-control" placeholder="সব ধরন" />
            <datalist id="rep-cats">{catOptions.map((c) => <option key={c} value={c} />)}</datalist>
          </div>
          <div className="col-md-6 col-lg-2">
            <label className="form-label">ক্লায়েন্ট</label>
            <input name="client" list="rep-clients" defaultValue={mobile ?? ''} className="form-control" placeholder="সব ক্লায়েন্ট" />
            <datalist id="rep-clients">{clients.map((c) => <option key={c.mobile} value={c.mobile}>{c.label}</option>)}</datalist>
          </div>
          <div className="col-lg-1"><button className="btn btn-primary w-100">দেখুন</button></div>
        </div>
        {(cat || mobile || touched) && (
          <div className="mt-2"><Link href={`/reports?mode=${mode}`} className="small">✕ ফিল্টার মুছুন</Link></div>
        )}
      </form>

      <div className="row g-2 mb-3">
        {[
          { label: 'মোট আয় (ছাড়ের পর)', value: `${formatMoney(total.net)} ৳`, edge: 'var(--accent)', color: 'var(--accent)' },
          { label: 'ইনভয়েস', value: String(total.invoices), edge: '#64748b' },
          { label: 'মোট কাজ (পরিমাণ)', value: formatQty(total.qty), edge: '#64748b' },
          { label: 'ছাড় দেওয়া হয়েছে', value: `${formatMoney(discount)} ৳`, edge: '#d97706' },
        ].map((c) => (
          <div className="col-6 col-lg-3" key={c.label}>
            <div className="panel stat stat-edge h-100" style={{ '--edge': c.edge } as React.CSSProperties}>
              <div className="label">{c.label}</div>
              <div className="value fs-4" style={c.color ? { color: c.color } : undefined}>{c.value}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="panel">
        <div className="d-none d-print-block p-2">
          <div className="fs-5 fw-bold">{s.businessName} — কাজের রিপোর্ট</div>
          <div className="small">{MODES.find((m) => m.key === mode)!.label} · {range}{filterText ? ` · ${filterText}` : ''}</div>
        </div>

        {lines.length === 0 ? (
          <Empty>এই ফিল্টারে কোনো কাজ পাওয়া যায়নি।</Empty>
        ) : mode === 'detail' ? (
          <div className="table-responsive">
            <table className="table table-clean" style={{ minWidth: 900 }}>
              <thead>
                <tr>
                  <th>তারিখ</th><th>ইনভয়েস</th><th>ক্লায়েন্ট</th><th>বইয়ের নাম / বিবরণ</th><th>কাজের ধরন</th>
                  <th className="num">পরিমাণ</th><th className="num">দর</th><th className="num">মোট</th><th className="num">ছাড়ের পর</th>
                </tr>
              </thead>
              <tbody>
                {lines.map((l, i) => (
                  <tr key={i}>
                    <td className="text-nowrap">{formatDate(l.date)}</td>
                    <td><Link href={`/print/invoice/${l.voucherNo}`} className="fw-semibold">{s.invoicePrefix}{l.voucherNo}</Link></td>
                    <td>{l.customerName}<div className="small-muted">{l.company || l.mobile}</div></td>
                    <td>{l.description || <span className="muted">—</span>}</td>
                    <td>{l.category || <span className="muted">—</span>}</td>
                    <td className="num">{formatQty(l.qty)}{l.unit ? ` ${l.unit}` : ''}</td>
                    <td className="num">{formatMoney(l.rate)}</td>
                    <td className="num">{formatMoney(l.gross)}</td>
                    <td className="num fw-semibold">{formatMoney(l.net)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="fw-bold">
                  <td colSpan={5}>মোট ({lines.length}টি কাজ, {total.invoices}টি ইনভয়েস)</td>
                  <td className="num">{formatQty(total.qty)}</td><td></td>
                  <td className="num">{formatMoney(total.gross)}</td><td className="num">{formatMoney(total.net)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-clean" style={{ minWidth: 720 }}>
              <thead>
                <tr>
                  <th style={{ width: 40 }}>#</th>
                  <th>{MODES.find((m) => m.key === mode)!.label.replace(' অনুযায়ী', '')}</th>
                  <th className="num">ইনভয়েস</th>
                  <th className="num">পরিমাণ</th>
                  <th className="num">মোট</th>
                  <th className="num">ছাড়ের পর</th>
                  <th className="num">%</th>
                  <th className="no-print"></th>
                </tr>
              </thead>
              <tbody>
                {groups.map((g, i) => (
                  <tr key={g.key}>
                    <td className="muted">{i + 1}</td>
                    <td className="fw-medium">{g.label}{g.sub && <div className="small-muted fw-normal">{g.sub}</div>}</td>
                    <td className="num">{g.invoices.size}</td>
                    <td className="num">{formatQty(round2(g.qty))}</td>
                    <td className="num">{formatMoney(g.gross)}</td>
                    <td className="num fw-semibold">{formatMoney(g.net)}</td>
                    <td className="num muted">{total.net > 0 ? ((g.net / total.net) * 100).toFixed(1) : '—'}</td>
                    <td className="no-print text-end"><Link href={drillHref(g.drill)} title="বিস্তারিত দেখুন" className="btn btn-sm btn-light">🔍</Link></td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="fw-bold">
                  <td colSpan={2}>মোট</td>
                  <td className="num">{total.invoices}</td>
                  <td className="num">{formatQty(total.qty)}</td>
                  <td className="num">{formatMoney(total.gross)}</td>
                  <td className="num">{formatMoney(total.net)}</td>
                  <td className="num">100</td>
                  <td className="no-print"></td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
      <p className="small-muted mt-2 no-print">
        “ছাড়ের পর” = ইনভয়েসের ছাড় প্রতিটি কাজে আনুপাতিক হারে ভাগ করে। 🔍 চাপলে ওই সারির প্রতিটি কাজ দেখাবে। পুরনো ইনভয়েসে কাজের ধরন না থাকলে “(ধরন দেওয়া নেই)” দেখায়।
      </p>
    </>
  );
}
