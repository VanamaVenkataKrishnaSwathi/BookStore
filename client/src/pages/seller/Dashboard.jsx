import { useEffect, useState } from 'react';
import { ArrowUpRight, BookOpen, CircleDollarSign, Package, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { sellerAPI } from '../../api';
import Loader from '../../components/common/Loader';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;

function Metric({ icon: Icon, label, value, note, href, tone }) {
  return (
    <Link to={href} className="seller-metric group rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg">
      <div className="flex items-start justify-between">
        <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${tone}`}><Icon className="h-5 w-5" /></span>
        <ArrowUpRight className="h-4 w-4 text-stone-300 transition-colors group-hover:text-amber-600" />
      </div>
      <p className="mt-5 text-sm font-medium text-stone-500">{label}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight text-stone-900">{value}</p>
      <p className="mt-1 text-xs text-stone-400">{note}</p>
    </Link>
  );
}

export default function SellerDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    sellerAPI.getStats()
      .then(({ data: result }) => setData(result))
      .catch((err) => setError(err.response?.data?.message || 'Could not load seller dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader text="Preparing your seller overview..." />;
  if (error) return <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">{error}</div>;

  const chartData = data.monthlySales.map((sale) => ({
    month: MONTHS[sale.month - 1],
    revenue: sale.revenue,
    orders: sale.orders,
  }));
  const { stats, lowStockBooks } = data;

  return (
    <div className="animate-fade-in mx-auto max-w-7xl">
      <div className="seller-welcome mb-7 flex flex-col justify-between gap-5 rounded-3xl p-6 text-white sm:flex-row sm:items-end sm:p-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-200">Seller workspace</p>
          <h1 className="mt-2 font-serif text-3xl font-semibold sm:text-4xl">Your books, in motion.</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-white/70">A clear view of your inventory, orders and sales. Add a title or check what needs your attention today.</p>
        </div>
        <Link to="/seller/books" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-300 px-5 py-3 text-sm font-bold text-stone-950 transition hover:bg-amber-200">
          <BookOpen className="h-4 w-4" /> Manage inventory
        </Link>
      </div>

      <div className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric icon={BookOpen} label="All books" value={stats.totalBooks} note={`${stats.activeBooks} currently listed`} href="/seller/books" tone="bg-amber-100 text-amber-800" />
        <Metric icon={Package} label="Orders with your books" value={stats.totalOrders} note="Across all order statuses" href="/seller/orders" tone="bg-blue-100 text-blue-800" />
        <Metric icon={CircleDollarSign} label="Book sales" value={money(stats.totalRevenue)} note="Excludes cancelled orders" href="/seller/orders" tone="bg-emerald-100 text-emerald-800" />
        <Metric icon={TriangleAlert} label="Low stock" value={data.lowStockCount} note="Books with 5 or fewer copies" href="/seller/books" tone="bg-rose-100 text-rose-800" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(280px,0.8fr)]">
        <section className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="font-serif text-xl font-semibold text-stone-900">Sales over time</h2>
              <p className="mt-1 text-sm text-stone-500">Monthly revenue from your books</p>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">Live totals</span>
          </div>
          {chartData.length ? (
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="sellerRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#d97706" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#d97706" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#f1eee8" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#78716c' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#78716c' }} tickFormatter={(value) => `₹${value}`} />
                <Tooltip formatter={(value) => [money(value), 'Revenue']} />
                <Area type="monotone" dataKey="revenue" stroke="#b45309" strokeWidth={3} fill="url(#sellerRevenue)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-64 flex-col items-center justify-center rounded-xl bg-stone-50 text-center">
              <CircleDollarSign className="h-8 w-8 text-stone-300" />
              <p className="mt-3 text-sm font-medium text-stone-600">Your sales will show up here</p>
              <p className="mt-1 text-xs text-stone-400">Add books to your inventory to get started.</p>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="font-serif text-xl font-semibold text-stone-900">Stock watch</h2>
              <p className="mt-1 text-sm text-stone-500">Restock before you run out</p>
            </div>
            <Link to="/seller/books" className="text-xs font-semibold text-amber-700 hover:text-amber-900">Inventory</Link>
          </div>
          {lowStockBooks.length ? (
            <div className="space-y-3">
              {lowStockBooks.map((book) => (
                <div key={book._id} className="flex items-center gap-3 rounded-xl border border-stone-100 p-3">
                  <img src={book.coverImage} alt="" className="h-14 w-10 rounded-md object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-stone-800">{book.title}</p>
                    <p className="truncate text-xs text-stone-500">{book.author}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${book.stock === 0 ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'}`}>
                    {book.stock} left
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl bg-emerald-50 p-5 text-sm text-emerald-800">Everything is stocked up. Nice work!</div>
          )}
        </section>
      </div>
    </div>
  );
}
