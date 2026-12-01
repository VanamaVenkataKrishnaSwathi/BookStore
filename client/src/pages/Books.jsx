import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { booksAPI, categoriesAPI } from '../api';
import BookCard from '../components/book/BookCard';
import Loader from '../components/common/Loader';
import { notify as toast } from '../components/common/notifications';

const sortOptions = [
  { value: 'newest', label: 'Newest First' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Top Rated' },
  { value: 'title', label: 'Title A-Z' },
];

export default function Books() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, pages: 1, currentPage: 1 });
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const sort = searchParams.get('sort') || 'newest';
  const featured = searchParams.get('featured') || '';
  const page = parseInt(searchParams.get('page')) || 1;
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const minRating = searchParams.get('rating') || '';

  useEffect(() => {
    categoriesAPI.getAll()
      .then(({ data }) => setCategories(data.categories || []))
      .catch((err) => {
        toast.error(err.response?.data?.message || 'Could not load book categories');
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const fetchBooks = async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const params = { page, limit: 12, sort };
        if (search) params.search = search;
        if (category) params.category = category;
        if (featured) params.featured = featured;
        if (minPrice) params.minPrice = minPrice;
        if (maxPrice) params.maxPrice = maxPrice;
        if (minRating) params.rating = minRating;

        const { data } = await booksAPI.getAll(params, { signal: controller.signal });
        if (!controller.signal.aborted) {
          setBooks(data.books || []);
          setPagination({ total: data.total, pages: data.pages, currentPage: data.currentPage });
        }
      } catch (err) {
        if (!controller.signal.aborted && !silent) toast.error(err.response?.data?.message || 'Could not load books');
      } finally {
        if (!controller.signal.aborted && !silent) setLoading(false);
      }
    };
    fetchBooks();
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') fetchBooks(true);
    }, 30000);
    return () => {
      controller.abort();
      window.clearInterval(intervalId);
    };
  }, [page, search, category, sort, featured, minPrice, maxPrice, minRating]);

  const updateParam = (key, value) => {
    const newParams = new URLSearchParams(searchParams);
    if (value) newParams.set(key, value);
    else newParams.delete(key);
    newParams.set('page', '1');
    setSearchParams(newParams);
  };

  const changePage = (newPage) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set('page', String(newPage));
    setSearchParams(newParams);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const clearFilters = () => {
    const newParams = new URLSearchParams();
    if (search) newParams.set('search', search);
    setSearchParams(newParams);
  };

  const hasActiveFilters = category || featured || minPrice || maxPrice || minRating;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-stone-900 mb-1" style={{ fontFamily: 'Playfair Display, serif' }}>
          {search ? `Results for "${search}"` : category ? categories.find(c => c.slug === category)?.name || 'Books' : featured ? 'Featured Books' : 'All Books'}
        </h1>
        <p className="text-stone-500 text-sm">{pagination.total} books found</p>
      </div>

      <div className="flex gap-6">
        {/* Sidebar Filters */}
        <aside className={`${showFilters ? 'block' : 'hidden'} md:block w-64 shrink-0`}>
          <div className="bg-white rounded-2xl border border-amber-100 p-5 sticky top-24 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-stone-800">Filters</h3>
              {hasActiveFilters && (
                <button onClick={clearFilters} className="text-xs text-red-500 hover:text-red-700 flex items-center gap-1">
                  <X className="w-3 h-3" /> Clear all
                </button>
              )}
            </div>

            {/* Category Filter */}
            <div className="mb-5">
              <h4 className="text-sm font-medium text-stone-700 mb-2">Category</h4>
              <div className="space-y-1">
                <button
                  onClick={() => updateParam('category', '')}
                  className={`w-full text-left text-sm px-3 py-1.5 rounded-lg transition-colors ${!category ? 'bg-amber-100 text-amber-800 font-medium' : 'text-stone-600 hover:bg-amber-50'}`}
                >
                  All Categories
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat._id}
                    onClick={() => updateParam('category', cat.slug)}
                    className={`w-full text-left text-sm px-3 py-1.5 rounded-lg transition-colors ${category === cat.slug ? 'bg-amber-100 text-amber-800 font-medium' : 'text-stone-600 hover:bg-amber-50'}`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Price Range */}
            <div className="mb-5">
              <h4 className="text-sm font-medium text-stone-700 mb-2">Price Range (₹)</h4>
              <div className="flex gap-2">
                <input
                  type="number"
                  placeholder="Min"
                  value={minPrice}
                  onChange={(e) => updateParam('minPrice', e.target.value)}
                  className="w-full px-2 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-amber-400"
                />
                <input
                  type="number"
                  placeholder="Max"
                  value={maxPrice}
                  onChange={(e) => updateParam('maxPrice', e.target.value)}
                  className="w-full px-2 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            {/* Rating Filter */}
            <div className="mb-5">
              <h4 className="text-sm font-medium text-stone-700 mb-2">Minimum Rating</h4>
              {[4, 3, 2, 1].map((r) => (
                <button
                  key={r}
                  onClick={() => updateParam('rating', minRating == r ? '' : String(r))}
                  className={`w-full text-left text-sm px-3 py-1.5 rounded-lg transition-colors flex items-center gap-2 ${minRating == r ? 'bg-amber-100 text-amber-800 font-medium' : 'text-stone-600 hover:bg-amber-50'}`}
                >
                  <span>{'★'.repeat(r)}{'☆'.repeat(5 - r)}</span> {r}+ stars
                </button>
              ))}
            </div>

            {/* Featured */}
            <div>
              <h4 className="text-sm font-medium text-stone-700 mb-2">Collections</h4>
              <button
                onClick={() => updateParam('featured', featured ? '' : 'true')}
                className={`w-full text-left text-sm px-3 py-1.5 rounded-lg transition-colors ${featured ? 'bg-amber-100 text-amber-800 font-medium' : 'text-stone-600 hover:bg-amber-50'}`}
              >
                ★ Featured Books
              </button>
            </div>
          </div>
        </aside>

        {/* Books Grid */}
        <div className="flex-1 min-w-0">
          {/* Toolbar */}
          <div className="flex items-center justify-between gap-4 mb-5">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="md:hidden flex items-center gap-2 px-3 py-2 bg-white border border-amber-200 rounded-xl text-sm font-medium text-stone-700"
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filters {hasActiveFilters && <span className="w-2 h-2 bg-amber-500 rounded-full" />}
            </button>
            <div className="ml-auto">
              <select
                value={sort}
                onChange={(e) => updateParam('sort', e.target.value)}
                className="px-3 py-2 bg-white border border-amber-200 rounded-xl text-sm text-stone-700 focus:outline-none focus:border-amber-400"
              >
                {sortOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <Loader text="Loading books..." />
          ) : books.length === 0 ? (
            <div className="text-center py-20">
              <div className="text-6xl mb-4">📭</div>
              <h3 className="text-xl font-semibold text-stone-700 mb-2">No books found</h3>
              <p className="text-stone-500 mb-4">Try adjusting your filters or search term</p>
              <button onClick={clearFilters} className="px-6 py-2 bg-amber-600 text-white rounded-full text-sm hover:bg-amber-700 transition-colors">
                Clear Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {books.map((book) => (
                  <BookCard key={book._id} book={book} />
                ))}
              </div>

              {/* Pagination */}
              {pagination.pages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-10">
                  <button
                    disabled={page === 1}
                    onClick={() => changePage(page - 1)}
                    className="p-2 rounded-xl border border-amber-200 disabled:opacity-40 hover:bg-amber-50 transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  {Array.from({ length: Math.min(pagination.pages, 7) }, (_, i) => {
                    const p = i + 1;
                    return (
                      <button
                        key={p}
                        onClick={() => changePage(p)}
                        className={`w-9 h-9 rounded-xl text-sm font-medium transition-colors ${page === p ? 'bg-amber-600 text-white' : 'border border-amber-200 hover:bg-amber-50 text-stone-700'}`}
                      >
                        {p}
                      </button>
                    );
                  })}
                  <button
                    disabled={page === pagination.pages}
                    onClick={() => changePage(page + 1)}
                    className="p-2 rounded-xl border border-amber-200 disabled:opacity-40 hover:bg-amber-50 transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
