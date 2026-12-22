import InvoiceForm from '@/components/InvoiceForm';
import { requireAuth } from '@/lib/auth';
import { addDaysISO, todayISO } from '@/lib/format';
import { normalizeMobile } from '@/lib/phone';
import { clientOptions, getClient, itemSuggestions, listServices } from '@/lib/queries';
import { getSettings } from '@/lib/settings';
import { getOrder } from '@/lib/site';

export const metadata = { title: 'নতুন ইনভয়েস' };

export default async function NewInvoicePage({ searchParams }: { searchParams: Promise<{ mobile?: string; order?: string }> }) {
  await requireAuth();
  const sp = await searchParams;
  // অনলাইন অর্ডার থেকে এলে: ক্লায়েন্ট ও কাজের ধরন আগে থেকে বসানো
  const order = sp.order ? await getOrder(Number(sp.order)).catch(() => null) : null;
  const mobile = order?.mobile ?? (sp.mobile ? normalizeMobile(sp.mobile) ?? '' : '');
  const [settings, services, suggestions, clients, client] = await Promise.all([
    getSettings(),
    listServices(true),
    itemSuggestions(),
    clientOptions(),
    mobile ? getClient(mobile) : null,
  ]);
  const today = todayISO();
  const sv = order?.service ? services.find((x) => x.name.toLowerCase() === order.service.toLowerCase()) : undefined;

  return (
    <InvoiceForm
      prefix={settings.invoicePrefix}
      dueDays={settings.defaultDueDays}
      services={services.map((s) => ({ name: s.name, unit: s.unit, rate: s.rate }))}
      suggestions={suggestions}
      clients={clients}
      initial={{
        voucherNo: null,
        orderId: order && !order.voucherNo ? order.id : null,
        date: today,
        dueDate: settings.defaultDueDays > 0 ? addDaysISO(today, settings.defaultDueDays) : '',
        mobile,
        customerName: client?.name || order?.name || '',
        company: client?.company || order?.company || '',
        note: order ? `অনলাইন অর্ডার নং ${order.orderNo}` : '',
        items: order?.service && order.service !== 'অন্য কাজ' ? [{ description: '', category: order.service, unit: sv?.unit ?? '', qty: 1, rate: sv?.rate ?? 0 }] : [],
        discount: 0,
        cashPaid: 0,
        prevDue: null,
      }}
    />
  );
}
