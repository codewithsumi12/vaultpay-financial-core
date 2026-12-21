import { Link } from 'react-router-dom';
import Header from '../components/Header';

export default function PaymentCancelled() {
  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto flex max-w-3xl px-4 py-14 sm:px-6">
        <section className="w-full rounded-3xl bg-white p-10 text-center shadow-sm ring-1 ring-slate-200">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-3xl font-black text-amber-700">
            !
          </div>
          <h1 className="mt-5 text-3xl font-black text-slate-900">
            Payment cancelled
          </h1>
          <p className="mx-auto mt-3 max-w-xl leading-7 text-slate-600">
            No payment was completed and your invoice is still open. You can
            return to your dashboard and try again whenever you are ready.
          </p>
          <Link
            to="/dashboard"
            className="mt-8 inline-flex rounded-xl bg-[#0f2748] px-5 py-3 font-bold text-white transition hover:bg-[#173a68]"
          >
            Back to dashboard
          </Link>
        </section>
      </main>
    </div>
  );
}
