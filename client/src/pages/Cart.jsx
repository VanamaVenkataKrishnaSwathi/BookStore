import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import Loader from '../components/common/Loader';
import { useConfirmDialog } from '../components/common/useConfirmDialog';

export default function Cart() {
  const { cart, loading, fetchCart, updateQuantity, removeFromCart } = useCart();
  const confirm = useConfirmDialog();
  const navigate = useNavigate();

  const confirmRemove = async (item) => {
    const confirmed = await confirm(
      `Remove "${item.book?.title || 'this book'}" from your shopping cart?`,
      { title: 'Remove from cart', confirmLabel: 'Remove', danger: true }
    );
    if (confirmed) await removeFromCart(item._id);
  };

  useEffect(() => {
    fetchCart();
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') fetchCart();
    }, 30000);
    return () => window.clearInterval(intervalId);
  }, [fetchCart]);

  if (loading) return <Loader text="Loading cart..." />;

  const items = cart?.items || [];
  const total = cart?.totalPrice || 0;
  const hasUnavailableItems = items.some((item) => {
    const book = item.book;
    return !book ||
      !book.isActive ||
      (book.approvalStatus != null && book.approvalStatus !== 'approved') ||
      (book.collectionStatus != null && book.collectionStatus !== 'received_at_admin') ||
      book.stock < item.quantity;
  });
  const shippingPrice = total > 500 ? 0 : 49;
  const tax = Math.round(total * 0.05);
  const grandTotal = total + shippingPrice + tax;

  if (items.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <div className="text-7xl mb-4">🛒</div>
        <h2 className="text-2xl font-bold text-stone-800 mb-2">Your cart is empty</h2>
        <p className="text-stone-500 mb-6">Add some books to get started!</p>
        <Link to="/books" className="inline-flex items-center gap-2 bg-amber-600 text-white px-8 py-3 rounded-full font-semibold hover:bg-amber-700 transition-colors">
          <ShoppingBag className="w-5 h-5" /> Browse Books
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-stone-900 mb-8" style={{ fontFamily: 'Playfair Display, serif' }}>Shopping Cart</h1>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Cart Items */}
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => {
            const book = item.book;
            if (!book) {
              return (
                <div key={item._id} className="flex items-center justify-between rounded-2xl border border-red-200 bg-red-50 p-4">
                  <p className="text-sm text-red-700">This book is no longer available.</p>
                  <button onClick={() => confirmRemove(item)} className="text-sm font-semibold text-red-700 hover:underline">Remove</button>
                </div>
              );
            }
            const unavailable = !book.isActive ||
              (book.approvalStatus != null && book.approvalStatus !== 'approved') ||
              (book.collectionStatus != null && book.collectionStatus !== 'received_at_admin') ||
              book.stock < item.quantity;
            return (
              <div key={item._id} className="bg-white rounded-2xl border border-amber-100 p-4 flex gap-4 shadow-sm">
                <Link to={`/books/${book._id}`}>
                  <img
                    src={book.coverImage}
                    alt={book.title}
                    className="w-20 h-28 object-cover rounded-xl shadow-md"
                    onError={(e) => { e.target.src = 'https://via.placeholder.com/80x112/F0EBE3/8B4513?text=Book'; }}
                  />
                </Link>
                <div className="flex-1 min-w-0">
                  <Link to={`/books/${book._id}`} className="font-semibold text-stone-900 hover:text-amber-700 transition-colors line-clamp-2">
                    {book.title}
                  </Link>
                  <p className="text-sm text-stone-500 mb-2">{book.author}</p>
                  <p className="text-lg font-bold text-amber-800">₹{item.price}</p>
                  {unavailable && (
                    <p className="mt-1 text-xs font-medium text-red-600">
                      {!book.isActive || (book.approvalStatus != null && book.approvalStatus !== 'approved') ||
                        (book.collectionStatus != null && book.collectionStatus !== 'received_at_admin')
                        ? 'Unavailable for purchase. Remove it to continue.'
                        : `Only ${book.stock} copies are available. Update quantity to continue.`}
                    </p>
                  )}
                  {book.stock <= 5 && book.stock > 0 && (
                    <p className="text-xs text-orange-500 mt-1">Only {book.stock} left!</p>
                  )}
                </div>
                <div className="flex flex-col items-end justify-between">
                  <button
                    onClick={() => confirmRemove(item)}
                    aria-label={`Remove ${book.title} from cart`}
                    className="text-red-400 hover:text-red-600 p-1 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <div className="flex items-center border border-amber-200 rounded-xl overflow-hidden">
                    <button
                      onClick={() => item.quantity > 1 ? updateQuantity(item._id, item.quantity - 1) : confirmRemove(item)}
                      className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-stone-700 transition-colors"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="px-3 py-1 text-sm font-semibold text-stone-800">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item._id, item.quantity + 1)}
                      disabled={item.quantity >= book.stock}
                      className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-stone-700 transition-colors disabled:opacity-40"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <p className="text-sm font-bold text-stone-800">₹{(item.price * item.quantity).toLocaleString()}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Order Summary */}
        <div>
          <div className="bg-white rounded-2xl border border-amber-100 p-6 shadow-sm sticky top-24">
            <h2 className="text-lg font-bold text-stone-900 mb-5">Order Summary</h2>
            <div className="space-y-3 text-sm mb-5">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal ({items.reduce((s, i) => s + i.quantity, 0)} items)</span>
                <span>₹{total.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Shipping</span>
                <span className={shippingPrice === 0 ? 'text-green-600 font-medium' : ''}>
                  {shippingPrice === 0 ? 'FREE' : `₹${shippingPrice}`}
                </span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Tax (5%)</span>
                <span>₹{tax}</span>
              </div>
              {total < 500 && (
                <p className="text-xs text-amber-600 bg-amber-50 rounded-lg px-3 py-2">
                  Add ₹{500 - total} more for free shipping!
                </p>
              )}
              <div className="border-t border-gray-100 pt-3 flex justify-between font-bold text-stone-900 text-base">
                <span>Total</span>
                <span>₹{grandTotal.toLocaleString()}</span>
              </div>
            </div>
            <button
              onClick={() => navigate('/checkout')}
              disabled={hasUnavailableItems}
              className="w-full bg-amber-600 hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50 text-white font-semibold py-3 rounded-xl transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 btn-primary"
            >
              Proceed to Checkout <ArrowRight className="w-4 h-4" />
            </button>
            {hasUnavailableItems && (
              <p className="mt-2 text-center text-xs text-red-600">
                Remove unavailable items or adjust quantities before checkout.
              </p>
            )}
            <Link to="/books" className="block text-center text-sm text-amber-700 mt-3 hover:text-amber-800 transition-colors">
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
