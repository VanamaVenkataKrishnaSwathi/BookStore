import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Package, ChevronRight, Clock } from 'lucide-react';
import { ordersAPI } from '../api';
import Loader from '../components/common/Loader';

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

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0 });

  useEffect(() => {
    ordersAPI.getMyOrders()
      .then(({ data }) => {
        setOrders(data.orders || []);
        setPagination({ total: data.total });
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader text="Loading orders..." />;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-stone-900 mb-2" style={{ fontFamily: 'Playfair Display, serif' }}>My Orders</h1>
      <p className="text-stone-500 text-sm mb-8">{pagination.total} orders</p>

      {orders.length === 0 ? (
        <div className="text-center py-16">
          <Package className="w-16 h-16 text-amber-200 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-stone-700 mb-2">No orders yet</h2>
          <p className="text-stone-500 mb-6">Start shopping to see your orders here</p>
          <Link to="/books" className="bg-amber-600 text-white px-8 py-3 rounded-full font-semibold hover:bg-amber-700 transition-colors">
            Browse Books
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Link
              key={order._id}
              to={`/orders/${order._id}`}
              className="block bg-white rounded-2xl border border-amber-100 p-5 shadow-sm hover:shadow-md hover:border-amber-300 transition-all"
            >
              {(() => {
                const status = getDeliveryStatus(order);
                return (
                  <>
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <div>
                        <p className="text-xs text-stone-500 mb-0.5">ORDER #{order._id.slice(-8).toUpperCase()}</p>
                        <div className="flex items-center gap-2 text-sm text-stone-600">
                          <Clock className="w-3.5 h-3.5" />
                          {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`text-xs font-semibold px-3 py-1 rounded-full capitalize ${STATUS_COLORS[status] || 'bg-gray-100 text-gray-700'}`}>
                          {status.replaceAll('_', ' ')}
                        </span>
                        <ChevronRight className="w-4 h-4 text-stone-400" />
                      </div>
                    </div>

                    <div className="flex gap-2 mb-3 overflow-hidden">
                      {order.items.slice(0, 4).map((item, i) => (
                        <img
                          key={i}
                          src={item.coverImage}
                          alt={item.title}
                          className="w-12 h-16 object-cover rounded-lg shadow-sm"
                          onError={(e) => { e.target.src = 'https://via.placeholder.com/48x64/F0EBE3/8B4513?text=Book'; }}
                        />
                      ))}
                      {order.items.length > 4 && (
                        <div className="w-12 h-16 bg-amber-100 rounded-lg flex items-center justify-center text-xs text-amber-700 font-bold">
                          +{order.items.length - 4}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-sm text-stone-500">{order.items.length} item{order.items.length !== 1 ? 's' : ''}</span>
                      <span className="font-bold text-amber-800">₹{order.totalPrice.toLocaleString()}</span>
                    </div>
                  </>
                );
              })()}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
