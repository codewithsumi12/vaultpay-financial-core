import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import Header from '../components/Header';
import { apiRequest, downloadInvoicePdf } from '../lib/api';

export default function PaymentSuccess() {
  const [searchParams] = useSearchParams();
  const invoiceId = searchParams.get('invoice');
  const [invoice, setInvoice] = useState(null);
  const [checking, setChecking] = useState(Boolean(invoiceId));
  const [downloading, setDownloading] = useState(false);

  useEffect(
    function () {
      if (!invoiceId) {
        return undefined;
      }

      let attempts = 0;
      let stopped = false;
      let timer;

      async function checkStatus() {
        attempts += 1;
        try {
          const data = await apiRequest('/api/invoices/' + invoiceId);
          if (stopped) return;
          setInvoice(data);

          // Stripe's webhook is the source of truth. This page only
          // reads the invoice status until the backend confirms payment.
          if (data.status === 'Paid' || attempts >= 15) {
            setChecking(false);
            return;
          }
        } catch (error) {
          if (!stopped && attempts >= 15) {
            toast.error(error.message);
            setChecking(false);
            return;
          }
        }
        timer = setTimeout(checkStatus, 2000);
      }

      checkStatus();
      return function () {
        stopped = true;
        clearTimeout(timer);
      };
    },
    [invoiceId]
  );

  async function handleDownload() {
    setDownloading(true);
    try {
      await downloadInvoicePdf(invoice);
      toast.success('Receipt download started');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setDownloading(false);
    }
  }

  const isPaid = invoice && invoice.status === 'Paid';

  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto flex max-w-3xl px-4 py-14 sm:px-6">
        <section className="w-full rounded-3xl bg-white p-10 text-center shadow-sm ring-1 ring-slate-200">
          <div
            className={
              'mx-auto flex h-16 w-16 items-center justify-center rounded-full text-3xl font-black ' +
              (isPaid
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-blue-100 text-blue-700')
            }
          >
            {isPaid ? '✓' : '…'}
          </div>
          <h1 className="mt-5 text-3xl font-black text-slate-900">
            {isPaid
              ? 'Payment confirmed'
              : checking
                ? 'Confirming your payment'
                : 'Payment is being processed'}
          </h1>
          <p className="mx-auto mt-3 max-w-xl leading-7 text-slate-600">
            {isPaid
              ? 'Invoice ' +
                invoice.invoiceNumber +
                ' is marked Paid. Your PDF receipt has been generated and emailed to you.'
              : 'Stripe has returned you to VaultPay. We are waiting for the secure payment confirmation from Stripe before marking the invoice as Paid.'}
          </p>

          {checking ? (
            <p className="mt-5 text-sm font-semibold text-blue-700">
              Checking payment status...
            </p>
          ) : null}

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {isPaid ? (
              <button
                type="button"
                disabled={downloading}
                onClick={handleDownload}
                className="rounded-xl bg-[#0f2748] px-5 py-3 font-bold text-white transition hover:bg-[#173a68] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {downloading ? 'Preparing PDF...' : 'Download Receipt'}
              </button>
            ) : null}
            <Link
              to="/dashboard"
              className="rounded-xl bg-slate-100 px-5 py-3 font-bold text-slate-800 transition hover:bg-slate-200"
            >
              Back to dashboard
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
