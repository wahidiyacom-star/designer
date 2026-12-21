import PrintHeader from '@/components/PrintHeader';
import PrintToolbar from '@/components/PrintToolbar';
import { requireAuth } from '@/lib/auth';
import { formatDate, formatMoney, isISODate } from '@/lib/format';
import { normalizeMobile } from '@/lib/phone';
import { getCustomer, getLedger } from '@/lib/queries';

export const metadata = { title: 'লেজার প্রিন্ট' };

const bal = (b: number) => (b < 0 ? `অগ্রিম ${formatMoney(-b)}` : formatMoney(b));

export default async function PrintLedgerPage({ searchParams }: { searchParams: Promise<{ mobile?: string; from?: string; to?: string }> }) {
  await requireAuth();
  const sp = await searchParams;
  const mobile = normalizeMobile(sp.mobile ?? '');
  const from = isISODate(sp.from) ? sp.from : null;
  const to = isISODate(sp.to) ? sp.to : null;
  const customer = mobile ? await getCustomer(mobile) : null;

  if (!customer) {
    return <div className="container py-5"><div className="alert alert-warning">এই নম্বরে কোনো হিসাব পাওয়া যায়নি।</div></div>;
  }

  const { opening, rows } = await getLedger(customer.id, from, to);
  const totalDebit = rows.reduce((s, r) => s + r.debit, 0);
  const totalCredit = rows.reduce((s, r) => s + r.credit, 0);
  const closing = rows.length ? rows[rows.length - 1].balance : opening;
  const start = from ?? rows[0]?.date;
  const end = to ?? rows[rows.length - 1]?.date;
  const backQs = new URLSearchParams({ mobile: customer.mobile, ...(from ? { from } : {}), ...(to ? { to } : {}) }).toString();

  return (
    <>
      <PrintToolbar links={[{ href: `/ledger?${backQs}`, label: '← লেজারে ফিরুন' }]} />

      <div className="print-sheet">
        <PrintHeader title="গ্রাহক লেজার / স্টেটমেন্ট" />

        <div className="d-flex justify-content-between border-bottom pb-2 mb-3">
          <div>
            <div><b>গ্রাহকের নাম:</b> {customer.name || 'অজানা গ্রাহক'}</div>
            <div><b>মোবাইল:</b> {customer.mobile}</div>
          </div>
          <div className="text-end">
            <div><b>হিসাবের সময়কাল:</b></div>
            <div>{start ? `${formatDate(start)} হতে ${formatDate(end)}` : '—'}</div>
          </div>
        </div>

        <table className="print-table">
          <thead>
            <tr>
              <th style={{ width: 90 }}>তারিখ</th>
              <th>বিবরণ</th>
              <th style={{ width: 100 }}>বিল (Debit)</th>
              <th style={{ width: 100 }}>জমা (Credit)</th>
              <th style={{ width: 120 }}>ব্যালেন্স (বাকি)</th>
            </tr>
          </thead>
          <tbody>
            {from && (
              <tr>
                <td>{formatDate(from)}</td>
                <td><i>প্রারম্ভিক ব্যালেন্স</i></td>
                <td className="num">-</td>
                <td className="num">-</td>
                <td className="num fw-bold">{bal(opening)}</td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={`${r.kind}-${r.refNo}`}>
                <td>{formatDate(r.date)}</td>
                <td>{r.particular}</td>
                <td className="num">{r.debit ? formatMoney(r.debit) : '-'}</td>
                <td className="num">{r.credit ? formatMoney(r.credit) : '-'}</td>
                <td className="num fw-bold">{bal(r.balance)}</td>
              </tr>
            ))}
            <tr>
              <th colSpan={2} className="text-end">মোট:</th>
              <th className="num">{formatMoney(totalDebit)}</th>
              <th className="num">{formatMoney(totalCredit)}</th>
              <th className="num">{bal(closing)}</th>
            </tr>
          </tbody>
        </table>

        <div className="text-end mt-3 fs-5 fw-bold">
          {to ? `${formatDate(to)} পর্যন্ত` : 'সর্বমোট বর্তমান'} {closing < 0 ? 'অগ্রিম' : 'পাওনা/বাকি'}: {formatMoney(Math.abs(closing))} ৳
        </div>

        <div className="sign-row">
          <span>ক্রেতার স্বাক্ষর</span>
          <span>কর্তৃপক্ষের স্বাক্ষর</span>
        </div>
      </div>
    </>
  );
}
