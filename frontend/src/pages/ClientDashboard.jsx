import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import Header from '../components/Header';
import StatCard from '../components/StatCard';
import InvoiceTable from '../components/InvoiceTable';
import { useAuth } from '../context/AuthContext';
import { apiRequest, startCheckout } from '../lib/api';
import { formatMoney } from '../lib/format';

export default function ClientDashboard() {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [payingId, setPayingId] = useState('');

  useEffect(function () {
    async function loadInvoices() {
      try {
        const data = await apiRequest('/api/invoices');
        setInvoices(data);
      } catch (error) {
        toast.error(error.message);
      } finally {
        setLoading(false);
      }
    }
    loadInvoices();
  }, []);

  const outstanding = invoices
    .filter(function (invoice) {
      return invoice.status !== 'Paid';
    })
    .reduce(function (sum, invoice) {
      return sum + invoice.total;
    }, 0);
  const paidCount = invoices.filter(function (invoice) {
    return invoice.status === 'Paid';
  }).length;

  async function handlePay(invoice) {
    if (payingId) return;
    setPayingId(invoice.id);
    try {
      await startCheckout(invoice.id);
    } catch (error) {
      toast.error(error.message);
      setPayingId('');
    }
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-7">
          <p className="text-sm font-bold uppercase tracking-wider text-blue-700">
            Client dashboard
          </p>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-900">
            {user.company || 'Your billing'}
          </h1>
          <p className="mt-2 text-slate-600">
            Review your Nexus invoices and pay securely through Stripe.
          </p>
        </div>

        {loading ? (
          <p className="rounded-3xl bg-white p-8 text-slate-500 shadow-sm">
            Loading your invoices...
          </p>
        ) : (
          <>
            <section className="grid gap-4 sm:grid-cols-3">
              <StatCard
                label="Outstanding balance"
                value={formatMoney(outstanding)}
                note="Amount waiting for payment"
              />
              <StatCard
                label="Total invoices"
                value={invoices.length}
                note="Invoices issued to your company"
              />
              <StatCard
                label="Paid invoices"
                value={paidCount}
                note="Receipts available to download"
              />
            </section>

            <section className="mt-8">
              <h2 className="mb-4 text-xl font-black text-slate-900">
                Your invoices
              </h2>
              <InvoiceTable
                invoices={invoices}
                onPay={handlePay}
                payingId={payingId}
              />
            </section>
          </>
        )}
      </main>
    </div>
  );
}
