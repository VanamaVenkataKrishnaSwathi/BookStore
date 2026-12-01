import { Link } from 'react-router-dom';
import { ShoppingCart, Heart } from 'lucide-react';
import StarRating from '../common/StarRating';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { notify as toast } from '../common/notifications';

export default function BookCard({ book }) {
  const { addToCart } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleAddToCart = (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.error('Please login to add items to cart');
      navigate('/login');
      return;
    }
    addToCart(book._id, 1);
  };

  const discount = book.discountedPrice
    ? Math.round(((book.price - book.discountedPrice) / book.price) * 100)
    : 0;

  const displayPrice = book.discountedPrice || book.price;

  return (
    <Link to={`/books/${book._id}`} className="block book-card">
      <div className="bg-white rounded-2xl overflow-hidden border border-amber-100 shadow-sm h-full flex flex-col">
        {/* Cover Image */}
        <div className="relative aspect-[3/4] bg-amber-50 overflow-hidden">
          <img
            src={book.coverImage}
            alt={book.title}
            className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
            onError={(e) => {
              e.target.src = `https://via.placeholder.com/300x400/F0EBE3/8B4513?text=${encodeURIComponent(book.title.charAt(0))}`;
            }}
          />
          {discount > 0 && (
            <div className="absolute top-2 left-2 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
              -{discount}%
            </div>
          )}
          {book.isFeatured && (
            <div className="absolute top-2 right-2 bg-amber-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
              ★ Featured
            </div>
          )}
          {book.stock === 0 && (
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
              <span className="bg-red-600 text-white text-sm font-bold px-3 py-1 rounded-full">Out of Stock</span>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-4 flex-1 flex flex-col">
          <div className="flex-1">
            {book.category?.name && (
              <p className="text-[11px] text-stone-400 mb-1">{book.category.name}</p>
            )}
            <p className="text-xs text-amber-600 font-medium mb-1 uppercase tracking-wide">{book.genre}</p>
            <h3 className="font-semibold text-gray-900 text-sm leading-tight line-clamp-2 mb-1">{book.title}</h3>
            <p className="text-xs text-gray-500 mb-2">{book.author}</p>
            <div className="flex items-center gap-1 mb-3">
              <StarRating rating={book.rating} size="sm" />
              <span className="text-xs text-gray-400">({book.numReviews || 0})</span>
            </div>
          </div>

          {/* Price + CTA */}
          <div className="flex items-center justify-between mt-auto pt-3 border-t border-gray-100">
            <div>
              <span className="text-lg font-bold text-amber-800">₹{displayPrice}</span>
              {book.discountedPrice && (
                <span className="text-xs text-gray-400 line-through ml-1.5">₹{book.price}</span>
              )}
            </div>
            <button
              onClick={handleAddToCart}
              disabled={book.stock === 0}
              className="flex items-center gap-1.5 bg-amber-600 hover:bg-amber-700 disabled:bg-gray-300 text-white text-xs font-medium px-3 py-1.5 rounded-full transition-all shadow-sm hover:shadow-md btn-primary"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              Add
            </button>
          </div>
        </div>
      </div>
    </Link>
  );
}
