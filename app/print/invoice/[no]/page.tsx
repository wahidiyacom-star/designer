import { notFound } from 'next/navigation';
import PrintToolbar from '@/components/PrintToolbar';
import WhatsAppButton from '@/components/WhatsAppButton';
import RegisterCapture from '@/components/RegisterCapture';
import InvoiceDoc from '@/components/InvoiceDoc';
import { requireAuth } from '@/lib/auth';
import { todayISO } from '@/lib/format';
import { getInvoice } from '@/lib/queries';
import { getSettings, invoiceNo } from '@/lib/settings';
import { invoiceMessage } from '@/lib/whatsapp';

export async function generateMetadata({ params }: { params: Promise<{ no: string }> }) {
  const { no } = await params;
  return { title: `ইনভয়েস ${no}` };
}

export default async function PrintInvoicePage({ params, searchParams }: { params: Promise<{ no: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireAuth();
  const [{ no }, sp] = await Promise.all([params, searchParams]);
  const [v, s] = await Promise.all([getInvoice(Number(no), todayISO()), getSettings()]);
  if (!v) notFound();

  const num = invoiceNo(s, v.voucherNo);

  return (
    <>
      <PrintToolbar
        message={sp.saved === '1' ? `ইনভয়েস ${num} সেভ হয়েছে।` : undefined}
        extra={<WhatsAppButton variant="solid" buttonLabel="WhatsApp-এ পাঠান" phones={[{ label: 'ক্লায়েন্ট', phone: v.mobile }]} text={invoiceMessage(s, v)} images={[{ label: 'ইনভয়েস', selector: '#print-doc' }]} fileName={num} />}
        closeHref="/invoices"
        afterSave={sp.saved === '1'}
      />

      <RegisterCapture />
      <InvoiceDoc v={v} s={s} />
    </>
  );
}
