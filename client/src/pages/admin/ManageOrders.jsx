import { useState, useEffect, useCallback } from 'react';
import { Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { adminAPI } from '../../api';
import { notify as toast } from '../../components/common/notifications';

const DELIVERY_STAGES = [
  'order_placed',
  'order_confirmed',
  'ready_for_delivery',
  'delivery_boy_assigned',
  'out_for_delivery',
  'delivered',
  'delivery_failed',
  'returned',
  'cancelled',
];

const NEXT_STAGES = {
  order_placed: ['order_confirmed'],
  order_confirmed: ['ready_for_delivery'],
  ready_for_delivery: ['delivery_boy_assigned'],
  delivery_boy_assigned: ['delivery_boy_assigned', 'ready_for_delivery'],
  delivery_failed: ['ready_for_delivery'],
  delivered: ['returned'],
};

const STATUS_COLORS = {
  order_placed: 'bg-yellow-100 text-yellow-800',
  order_confirmed: 'bg-blue-100 text-blue-800',
  ready_for_delivery: 'bg-indigo-100 text-indigo-800',
  delivery_boy_assigned: 'bg-violet-100 text-violet-800',
  out_for_delivery: 'bg-amber-100 text-amber-800',
  delivered: 'bg-green-100 text-green-800',
  delivery_failed: 'bg-red-100 text-red-800',
  returned: 'bg-stone-100 text-stone-700',
  cancelled: 'bg-red-100 text-red-800',
};

export default function ManageOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [deliveryBoys, setDeliveryBoys] = useState([]);
  const [assignees, setAssignees] = useState({});
  const [updatingOrderId, setUpdatingOrderId] = useState('');

  const fetchAvailablePersonnel = useCallback(async () => {
    try {
      const { data } = await adminAPI.getAvailableDeliveryPersonnel();
      setDeliveryBoys(data.deliveryPersonnel || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not load available delivery staff');
    }
  }, []);

  useEffect(() => {
    fetchAvailablePersonnel();
    const intervalId = window.setInterval(fetchAvailablePersonnel, 10000);
    return () => window.clearInterval(intervalId);
  }, [fetchAvailablePersonnel]);

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      const params = { page, limit: 15 };
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      const { data } = await adminAPI.getOrders(params);
      setOrders(data.orders || []);
      setAssignees(Object.fromEntries((data.orders || []).map((order) => [order._id, ''])));
      setTotalPages(data.pages || 1);
      setTotal(data.total || 0);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const handleStatusChange = async (order, newStatus) => {
    const deliveryBoy = assignees[order._id] || '';
    if (newStatus === 'delivery_boy_assigned' && !deliveryBoy) {
      toast.error('Select a delivery boy before assigning this order');
      return;
    }
    try {
      setUpdatingOrderId(order._id);
      const { data } = await adminAPI.updateOrder(order._id, {
        deliveryStatus: newStatus,
        ...(newStatus === 'delivery_boy_assigned' ? { deliveryBoy } : {}),
      });
      setOrders((prev) => prev.map((item) => item._id === order._id ? data.order : item));
      setAssignees((current) => ({ ...current, [order._id]: '' }));
      await fetchAvailablePersonnel();
      toast.success('Delivery workflow updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update delivery workflow');
    } finally {
      setUpdatingOrderId('');
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-stone-900" style={{ fontFamily: 'Playfair Display, serif' }}>Manage Orders</h1>
        <p className="text-stone-500 text-sm">{total} total orders</p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm mb-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
          <input
            type="text"
            placeholder="Search by order ID..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-amber-500 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-amber-500 text-sm"
        >
          <option value="">All Statuses</option>
          {DELIVERY_STAGES.map((s) => (
            <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-stone-400">Loading...</div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center text-stone-400">No orders found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-stone-500 uppercase">Order</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-stone-500 uppercase hidden md:table-cell">Customer</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-stone-500 uppercase hidden sm:table-cell">Items</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-stone-500 uppercase">Total</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-stone-500 uppercase">Status</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-stone-500 uppercase">Delivery Boy</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-stone-500 uppercase hidden md:table-cell">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {orders.map((order) => (
                  <tr key={order._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-3">
                      <p className="font-mono text-xs font-semibold text-stone-700">#{order._id.slice(-8).toUpperCase()}</p>
                    </td>
                    <td className="px-5 py-3 hidden md:table-cell">
                      <div>
                        <p className="font-medium text-stone-800 text-xs">{order.user?.name || 'Guest'}</p>
                        <p className="text-xs text-stone-400 truncate max-w-[150px]">{order.user?.email}</p>
                      </div>
                    </td>
                    <td className="px-5 py-3 hidden sm:table-cell">
                      <span className="text-xs text-stone-600">{order.items?.length || 0} item{order.items?.length !== 1 ? 's' : ''}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="font-bold text-amber-800">₹{order.totalPrice?.toLocaleString()}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS_COLORS[order.deliveryStatus || 'order_placed'] || 'bg-gray-100 text-gray-700'}`}>
                        {(order.deliveryStatus || 'order_placed').replaceAll('_', ' ')}
                      </span>
                      {NEXT_STAGES[order.deliveryStatus || 'order_placed']?.length > 0 && (
                        <select
                          value=""
                          disabled={updatingOrderId === order._id}
                          onChange={(e) => handleStatusChange(order, e.target.value)}
                          className="mt-2 block max-w-40 rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs"
                        >
                          <option value="">Update stage…</option>
                          {NEXT_STAGES[order.deliveryStatus || 'order_placed'].map((stage) => (
                            <option key={stage} value={stage}>{stage.replaceAll('_', ' ')}</option>
                          ))}
                        </select>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      {['ready_for_delivery', 'delivery_boy_assigned', 'delivery_failed'].includes(order.deliveryStatus) ? (
                        <div>
                          {order.deliveryBoy && (
                            <p className="mb-1 text-xs text-stone-600">
                              Assigned: {order.deliveryBoy.name}{order.deliveryBoy.phone ? ` · ${order.deliveryBoy.phone}` : ''}
                            </p>
                          )}
                          <select
                            value={assignees[order._id] || ''}
                            disabled={updatingOrderId === order._id}
                            onChange={(e) => setAssignees((current) => ({ ...current, [order._id]: e.target.value }))}
                            className="max-w-40 rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs"
                          >
                            <option value="">Select available person</option>
                            {deliveryBoys.map((boy) => <option key={boy._id} value={boy._id}>{boy.name}</option>)}
                          </select>
                        </div>
                      ) : (
                        <span className="text-xs text-stone-600">
                          {order.deliveryBoy ? `${order.deliveryBoy.name}${order.deliveryBoy.phone ? ` · ${order.deliveryBoy.phone}` : ''}` : '—'}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 hidden md:table-cell">
                      <span className="text-xs text-stone-500">
                        {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100">
            <p className="text-xs text-stone-500">Page {page} of {totalPages}</p>
            <div className="flex gap-2">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="p-1.5 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="p-1.5 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
