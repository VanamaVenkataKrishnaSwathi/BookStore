import { useState, useEffect } from 'react';
import { Users, BookOpen, ShoppingBag, TrendingUp, AlertTriangle, Clock, ClipboardCheck, Truck, PackageCheck } from 'lucide-react';
import { adminAPI } from '../../api';
import { Link } from 'react-router-dom';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar,
} from 'recharts';
import Loader from '../../components/common/Loader';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const STATUS_COLORS = {
  order_placed: 'bg-yellow-100 text-yellow-800',
  order_confirmed: 'bg-blue-100 text-blue-800',
  ready_for_delivery: 'bg-indigo-100 text-indigo-800',
  delivery_boy_assigned: 'bg-violet-100 text-violet-800',
  out_for_delivery: 'bg-amber-100 text-amber-800',
  delivered: 'bg-green-100 text-green-800',
  delivery_failed: 'bg-orange-100 text-orange-800',
  returned: 'bg-stone-100 text-stone-700',
  cancelled: 'bg-red-100 text-red-800',
};

const getDeliveryStatus = (order) => order.deliveryStatus || ({
  pending: 'order_placed',
  processing: 'order_confirmed',
  shipped: 'out_for_delivery',
  delivered: 'delivered',
  cancelled: 'cancelled',
}[order.orderStatus] || 'order_placed');

function StatCard({ icon: Icon, label, value, color, to }) {
  const content = (
    <div className={`bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-shadow flex items-center gap-4`}>
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <p className="text-xs text-stone-500 font-medium">{label}</p>
        <p className="text-2xl font-bold text-stone-900">{value}</p>
      </div>
    </div>
  );
  return to ? <Link to={to}>{content}</Link> : content;
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminAPI.getStats()
      .then(({ data: d }) => setData(d))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader text="Loading dashboard..." />;
  if (!data) return <p className="text-stone-500">Failed to load dashboard data.</p>;

  const { stats, lowStockBooks, recentOrders, monthlySales, ordersByStatus } = data;

  const chartData = monthlySales.map((m) => ({
    month: MONTH_NAMES[m._id.month - 1],
    revenue: m.revenue,
    orders: m.orders,
  }));

  const statusChartData = ordersByStatus.map((s) => ({
    name: s._id,
    count: s.count,
  }));

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-stone-900" style={{ fontFamily: 'Playfair Display, serif' }}>Dashboard</h1>
        <p className="text-stone-500 text-sm">Welcome back! Here's what's happening with your store.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={BookOpen} label="Total Books" value={stats.totalBooks.toLocaleString()} color="bg-amber-100 text-amber-700" to="/admin/books" />
        <StatCard icon={ClipboardCheck} label="Pending Approvals" value={stats.pendingApprovals.toLocaleString()} color="bg-orange-100 text-orange-700" to="/admin/books" />
        <StatCard icon={PackageCheck} label="Collections in Progress" value={stats.collectionQueue.toLocaleString()} color="bg-yellow-100 text-yellow-700" to="/admin/books" />
        <StatCard icon={Users} label="Customers" value={stats.totalUsers.toLocaleString()} color="bg-blue-100 text-blue-700" to="/admin/users" />
        <StatCard icon={Users} label="Sellers" value={stats.totalSellers.toLocaleString()} color="bg-cyan-100 text-cyan-700" to="/admin/users" />
        <StatCard icon={ShoppingBag} label="Total Orders" value={stats.totalOrders.toLocaleString()} color="bg-purple-100 text-purple-700" to="/admin/orders" />
        <StatCard icon={Clock} label="Orders to Confirm" value={stats.ordersToConfirm.toLocaleString()} color="bg-indigo-100 text-indigo-700" to="/admin/orders" />
        <StatCard icon={Truck} label="Awaiting Delivery Assignment" value={stats.ordersAwaitingAssignment.toLocaleString()} color="bg-violet-100 text-violet-700" to="/admin/orders" />
        <StatCard icon={TrendingUp} label="Revenue" value={`₹${stats.totalRevenue.toLocaleString()}`} color="bg-green-100 text-green-700" />
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-3 gap-6 mb-8">
        {/* Revenue Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h2 className="text-base font-bold text-stone-900 mb-5">Monthly Revenue</h2>
          {chartData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-stone-400 text-sm">No sales data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D97706" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#D97706" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `₹${v}`} />
                <Tooltip formatter={(v) => [`₹${v}`, 'Revenue']} />
                <Area type="monotone" dataKey="revenue" stroke="#D97706" strokeWidth={2} fill="url(#revenueGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Orders by Status */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h2 className="text-base font-bold text-stone-900 mb-5">Orders by Status</h2>
          {statusChartData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-stone-400 text-sm">No orders yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={statusChartData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={70} />
                <Tooltip />
                <Bar dataKey="count" fill="#D97706" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Low Stock Books */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-orange-500" />
              Low Stock Alert
            </h2>
            <Link to="/admin/books" className="text-xs text-amber-600 hover:underline">View All</Link>
          </div>
          {lowStockBooks.length === 0 ? (
            <p className="text-stone-400 text-sm py-4 text-center">All books are well-stocked! 🎉</p>
          ) : (
            <div className="space-y-3">
              {lowStockBooks.map((book) => (
                <div key={book._id} className="flex items-center gap-3">
                  <img
                    src={book.coverImage}
                    alt={book.title}
                    className="w-10 h-14 object-cover rounded-lg shadow-sm shrink-0"
                    onError={(e) => { e.target.src = 'https://via.placeholder.com/40x56/F0EBE3/8B4513?text=B'; }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-stone-800 truncate">{book.title}</p>
                    <p className="text-xs text-stone-500">{book.author}</p>
                  </div>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${book.stock === 0 ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'}`}>
                    {book.stock === 0 ? 'Out' : `${book.stock} left`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Orders */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-600" />
              Recent Orders
            </h2>
            <Link to="/admin/orders" className="text-xs text-amber-600 hover:underline">View All</Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="text-stone-400 text-sm py-4 text-center">No orders yet.</p>
          ) : (
            <div className="space-y-3">
              {recentOrders.map((order) => (
                <div key={order._id} className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-amber-100 rounded-full flex items-center justify-center text-amber-700 font-bold text-sm shrink-0">
                    {order.user?.name?.charAt(0)?.toUpperCase() || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-stone-800 truncate">{order.user?.name || 'Guest'}</p>
                    <p className="text-xs text-stone-500">#{order._id.slice(-6).toUpperCase()}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-amber-800">₹{order.totalPrice?.toLocaleString()}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${STATUS_COLORS[getDeliveryStatus(order)] || ''}`}>
                      {getDeliveryStatus(order).replaceAll('_', ' ')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
