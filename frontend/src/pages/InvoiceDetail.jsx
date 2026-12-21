import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import Header from '../components/Header';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { apiRequest, downloadInvoicePdf, startCheckout } from '../lib/api';
import { formatDate, formatMoney } from '../lib/format';

export default function InvoiceDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const backPath = user.role === 'admin' ? '/admin' : '/dashboard';

  useEffect(
    function () {
      async function loadInvoice() {
        try {
          const data = await apiRequest('/api/invoices/' + id);
          setInvoice(data);
        } catch (error) {
          toast.error(error.message);
        } finally {
          setLoading(false);
        }
      }
      loadInvoice();
    },
    [id]
  );

  async function handlePay() {
    if (paying) return;
    setPaying(true);
    try {
      await startCheckout(invoice.id);
    } catch (error) {
      toast.error(error.message);
      setPaying(false);
    }
  }

  async function handleDownload() {
    setDownloading(true);
    try {
      await downloadInvoicePdf(invoice);
      toast.success('PDF download started');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <Link
          to={backPath}
          className="font-semibold text-blue-700 hover:text-blue-900"
        >
          ← Back to dashboard
        </Link>

        {loading ? (
          <p className="mt-6 rounded-3xl bg-white p-8 text-slate-500 shadow-sm">
            Loading invoice...
          </p>
        ) : !invoice ? (
          <p className="mt-6 rounded-3xl bg-white p-8 text-slate-500 shadow-sm">
            Invoice could not be loaded.
          </p>
        ) : (
          <section className="mt-6 overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200">
            <div className="flex flex-wrap items-start justify-between gap-4 bg-[#0f2748] px-6 py-6 text-white">
              <div>
                <p className="text-sm text-slate-300">Nexus Corporate Services</p>
                <h1 className="mt-1 text-3xl font-black">
                  {invoice.invoiceNumber}
                </h1>
                <p className="mt-1 text-sm text-slate-300">
                  Issued {formatDate(invoice.createdAt)} · Due{' '}
                  {formatDate(invoice.dueDate)}
                </p>
              </div>
              <StatusBadge status={invoice.status} />
            </div>

            <div className="p-6">
              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Billed to
                  </p>
                  <p className="mt-2 text-lg font-bold text-slate-900">
                    {invoice.client ? invoice.client.company : '-'}
                  </p>
                  <p className="text-slate-600">
                    {invoice.client ? invoice.client.name : ''}
                  </p>
                  <p className="text-slate-500">
                    {invoice.client ? invoice.client.email : ''}
                  </p>
                </div>
                <div className="md:text-right">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Amount due
                  </p>
                  <p className="mt-2 text-4xl font-black text-[#0f2748]">
                    {formatMoney(invoice.total)}
                  </p>
                  {invoice.paidAt ? (
                    <p className="mt-1 text-sm font-semibold text-emerald-700">
                      Paid on {formatDate(invoice.paidAt)}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="mt-8 overflow-x-auto rounded-2xl ring-1 ring-slate-200">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-bold">Description</th>
                      <th className="px-4 py-3 text-right font-bold">Qty</th>
                      <th className="px-4 py-3 text-right font-bold">Rate</th>
                      <th className="px-4 py-3 text-right font-bold">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {invoice.items.map(function (item, index) {
                      return (
                        <tr key={index}>
                          <td className="px-4 py-3 font-medium">
                            {item.description}
                          </td>
                          <td className="px-4 py-3 text-right">{item.quantity}</td>
                          <td className="px-4 py-3 text-right">
                            {formatMoney(item.rate)}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold">
                            {formatMoney(item.amount)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="ml-auto mt-6 max-w-xs space-y-2 text-sm">
                <p className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>{formatMoney(invoice.subtotal)}</span>
                </p>
                <p className="flex justify-between text-slate-600">
                  <span>Tax (10%)</span>
                  <span>{formatMoney(invoice.tax)}</span>
                </p>
                <p className="flex justify-between border-t border-slate-200 pt-3 text-lg font-black text-[#0f2748]">
                  <span>Total</span>
                  <span>{formatMoney(invoice.total)}</span>
                </p>
              </div>

              {invoice.notes ? (
                <div className="mt-7 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Notes
                  </p>
                  <p className="mt-2 text-slate-700">{invoice.notes}</p>
                </div>
              ) : null}

              <div className="mt-8 flex flex-wrap gap-3">
                {user.role === 'client' && invoice.status !== 'Paid' ? (
                  <button
                    type="button"
                    disabled={paying}
                    onClick={handlePay}
                    className="rounded-xl bg-[#0f2748] px-5 py-3 font-bold text-white transition hover:bg-[#173a68] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {paying ? 'Processing...' : 'Pay Invoice'}
                  </button>
                ) : null}
                <button
                  type="button"
                  disabled={downloading}
                  onClick={handleDownload}
                  className="rounded-xl bg-slate-100 px-5 py-3 font-bold text-slate-800 transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {downloading
                    ? 'Preparing PDF...'
                    : invoice.status === 'Paid'
                      ? 'Download Receipt PDF'
                      : 'Download Invoice PDF'}
                </button>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
