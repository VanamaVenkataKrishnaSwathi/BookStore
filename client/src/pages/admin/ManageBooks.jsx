import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Edit2, Trash2, X, ChevronLeft, ChevronRight, Eye, EyeOff } from 'lucide-react';
import { adminAPI, booksAPI, categoriesAPI, sellerAPI } from '../../api';
import { useConfirmDialog } from '../../components/common/useConfirmDialog';
import { notify as toast } from '../../components/common/notifications';

const WORKFLOW_LABELS = {
  pending_approval: 'Pending approval',
  approved: 'Approved',
  rejected: 'Rejected',
  not_requested: 'Not requested',
  collection_requested: 'Collection requested',
  collection_approved: 'Collection approved',
  pickup_assigned: 'Pickup assigned',
  picked_up: 'Picked up',
  received_at_admin: 'Received at admin',
  collection_failed: 'Collection failed',
};

const NEXT_COLLECTION_STATUS = {
  collection_requested: 'collection_approved',
  collection_approved: 'pickup_assigned',
  pickup_assigned: 'picked_up',
  picked_up: 'received_at_admin',
  collection_failed: 'collection_requested',
};

const EMPTY_FORM = {
  title: '', author: '', description: '', genre: '',
  price: '', discountedPrice: '', coverImage: '', isbn: '',
  condition: 'good', publisher: '', pages: '', stock: '0',
  isFeatured: false, category: '',
};

function BookModal({ book, categories, categoriesLoading, categoriesError, onClose, onSave, sellerMode }) {
  const [form, setForm] = useState(book ? {
    title: book.title || '',
    author: book.author || '',
    description: book.description || '',
    genre: book.genre || '',
    price: book.price || '',
    discountedPrice: book.discountedPrice || '',
    coverImage: book.coverImage || '',
    isbn: book.isbn || '',
    condition: book.condition || 'good',
    publisher: book.publisher || '',
    pages: book.pages || '',
    stock: book.stock ?? 0,
    isFeatured: book.isFeatured || false,
    category: book.category?._id || book.category || '',
  } : EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingCover(true);
      const { data } = await booksAPI.uploadCover(file);
      setForm((current) => ({ ...current, coverImage: data.coverImage }));
      toast.success('Cover image uploaded');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not upload cover image');
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const payload = {
        ...form,
        price: parseFloat(form.price),
        discountedPrice: form.discountedPrice ? parseFloat(form.discountedPrice) : undefined,
        pages: form.pages ? parseInt(form.pages) : undefined,
        stock: parseInt(form.stock),
      };
      if (book) {
        const { data } = await booksAPI.update(book._id, payload);
        onSave(data.book, 'update');
      } else {
        const { data } = await booksAPI.create(payload);
        onSave(data.book, 'create');
      }
      toast.success(
        book
          ? 'Book details updated successfully!'
          : 'Book added successfully!'
      );
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save book');
    } finally {
      setSaving(false);
    }
  };

  const fields = [
    { name: 'title', label: 'Title', required: true, col: 2 },
    { name: 'author', label: 'Author', required: true },
    { name: 'genre', label: 'Genre', required: true },
    { name: 'price', label: 'Price (₹)', type: 'number', required: true },
    { name: 'discountedPrice', label: 'Discounted Price (₹)', type: 'number' },
    { name: 'stock', label: 'Stock', type: 'number', required: true },
    { name: 'isbn', label: 'ISBN' },
    { name: 'condition', label: 'Condition', type: 'select' },
    { name: 'publisher', label: 'Publisher' },
    { name: 'pages', label: 'Pages', type: 'number' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="text-lg font-bold text-stone-900">{book ? 'Edit Book' : 'Add New Book'}</h2>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
            <X className="w-5 h-5 text-stone-500" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6">
          <div className="grid grid-cols-2 gap-4">
            {fields.map(({ name, label, type = 'text', required, col }) => (
              <div key={name} className={col === 2 ? 'col-span-2' : ''}>
                <label className="block text-xs font-medium text-stone-600 mb-1">{label}{required && ' *'}</label>
                {type === 'select' ? (
                  <select name={name} value={form[name]} onChange={handleChange} className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-amber-500 text-sm">
                    <option value="new">New</option>
                    <option value="like_new">Like new</option>
                    <option value="good">Good</option>
                    <option value="acceptable">Acceptable</option>
                  </select>
                ) : (
                  <input
                    type={type}
                    name={name}
                    value={form[name]}
                    onChange={handleChange}
                    required={required}
                    step={type === 'number' ? 'any' : undefined}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-amber-500 text-sm"
                  />
                )}
              </div>
            ))}
            <div className="col-span-2">
              <label className="block text-xs font-medium text-stone-600 mb-1">Upload cover image (JPG, PNG, or WebP; max 5 MB)</label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleCoverUpload}
                disabled={uploadingCover}
                className="w-full text-sm text-stone-600 file:mr-3 file:rounded-lg file:border-0 file:bg-amber-100 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-amber-800"
              />
              {uploadingCover && <p className="mt-1 text-xs text-amber-700">Uploading cover image...</p>}
              <label className="mt-3 block text-xs font-medium text-stone-600 mb-1">Cover Image URL</label>
              <input
                type="text"
                name="coverImage"
                value={form.coverImage}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-amber-500 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Category</label>
              <select
                name="category"
                value={form.category}
                onChange={handleChange}
                disabled={categoriesLoading || categories.length === 0}
                required
                className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-amber-500 text-sm"
              >
                <option value="">
                  {categoriesLoading ? 'Loading categories...' : categoriesError ? 'Categories unavailable' : categories.length ? 'Select category' : 'No categories available'}
                </option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
              {categoriesError ? (
                <p role="alert" className="mt-1.5 text-xs text-red-600">{categoriesError}</p>
              ) : !categoriesLoading && categories.length === 0 ? (
                <p className="mt-1.5 text-xs text-stone-500">
                  No categories are set up yet. Ask an administrator to add one, then reopen this form.
                </p>
              ) : null}
            </div>
            {!sellerMode && <div className="flex items-center gap-2 mt-4">
              <input
                type="checkbox"
                id="isFeatured"
                name="isFeatured"
                checked={form.isFeatured}
                onChange={handleChange}
                className="w-4 h-4 accent-amber-600"
              />
              <label htmlFor="isFeatured" className="text-sm text-stone-700">Featured Book</label>
            </div>}
            <div className="col-span-2">
              <label className="block text-xs font-medium text-stone-600 mb-1">Description</label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                required
                rows={4}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-amber-500 text-sm resize-none"
              />
            </div>
          </div>
          <div className="flex gap-3 mt-6">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 border border-gray-200 rounded-xl text-stone-700 text-sm font-medium hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploadingCover}
              className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-sm font-semibold transition-all disabled:opacity-70"
            >
              {uploadingCover ? 'Uploading image...' : saving ? 'Saving...' : book ? 'Update Book' : 'Create Book'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function ManageBooks({ sellerMode = false }) {
  const confirm = useConfirmDialog();
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState('');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [modalBook, setModalBook] = useState(undefined); // undefined = closed, null = new, object = edit
  const [deliveryPersonnel, setDeliveryPersonnel] = useState([]);
  const [collectionAssignees, setCollectionAssignees] = useState({});
  const [updatingCollectionId, setUpdatingCollectionId] = useState('');

  const refreshAvailablePersonnel = useCallback(async () => {
    try {
      const { data } = await adminAPI.getAvailableDeliveryPersonnel();
      setDeliveryPersonnel(data.deliveryPersonnel || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not load available delivery personnel');
    }
  }, []);

  const fetchBooks = useCallback(async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      const params = { page, limit: 10 };
      if (search) params.search = search;
      const { data } = sellerMode
        ? await sellerAPI.getBooks(params)
        : await adminAPI.getBooks(params);
      setBooks(data.books || []);
      setTotalPages(data.pages || 1);
      setTotal(data.total || 0);
    } catch (err) {
      if (!silent) toast.error(err.response?.data?.message || 'Could not load books');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [page, search, sellerMode]);

  useEffect(() => {
    fetchBooks();
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') fetchBooks({ silent: true });
    }, 30000);
    return () => window.clearInterval(intervalId);
  }, [fetchBooks]);
  useEffect(() => {
    if (sellerMode) return undefined;
    refreshAvailablePersonnel();
    const intervalId = window.setInterval(refreshAvailablePersonnel, 10000);
    return () => window.clearInterval(intervalId);
  }, [sellerMode, refreshAvailablePersonnel]);
  useEffect(() => {
    categoriesAPI.getAll()
      .then(({ data }) => {
        setCategories(data.categories || []);
        setCategoriesError('');
      })
      .catch((err) => {
        const message = err.response?.data?.message || 'Could not load categories';
        setCategoriesError(message);
        toast.error(message);
      })
      .finally(() => setCategoriesLoading(false));
  }, []);

  const handleDelete = async (id) => {
    if (!(await confirm('Remove this book from the storefront?', {
      title: 'Remove book',
      confirmLabel: 'Remove book',
      danger: true,
    }))) return;
    try {
      await booksAPI.delete(id);
      toast.success('Book removed from the storefront');
      fetchBooks();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove book');
    }
  };

  const handleVisibilityToggle = async (book) => {
    try {
      await booksAPI.update(book._id, { isActive: !book.isActive });
      toast.success(book.isActive ? 'Book hidden from the storefront' : 'Book is live again');
      fetchBooks();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update book visibility');
    }
  };

  const handleWorkflowUpdate = async (book, update) => {
    try {
      setUpdatingCollectionId(book._id);
      const { data } = await adminAPI.updateBookWorkflow(book._id, update);
      setBooks((current) => current.map((item) => item._id === book._id ? data.book : item));
      setCollectionAssignees((current) => ({ ...current, [book._id]: '' }));
      await refreshAvailablePersonnel();
      toast.success('Book workflow updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update book workflow');
    } finally {
      setUpdatingCollectionId('');
    }
  };

  const handleSave = (savedBook, type) => {
    if (type === 'create') {
      setBooks((current) => [
        savedBook,
        ...current.filter((book) => book._id !== savedBook._id),
      ].slice(0, 10));
      setTotal((current) => current + 1);
      setPage(1);
    } else {
      setBooks((prev) => prev.map((b) => b._id === savedBook._id ? savedBook : b));
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-stone-900" style={{ fontFamily: 'Playfair Display, serif' }}>{sellerMode ? 'My inventory' : 'Manage Books'}</h1>
          <p className="text-stone-500 text-sm">{total} {sellerMode ? 'books in your inventory' : 'books in catalog'}</p>
        </div>
        <button
          onClick={() => setModalBook(null)}
          className="flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-md transition-all"
        >
          <Plus className="w-4 h-4" /> Add Book
        </button>
      </div>

      {/* Search */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm mb-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
          <input
            type="text"
            placeholder="Search books..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-amber-500 text-sm"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-stone-400">Loading...</div>
        ) : books.length === 0 ? (
          <div className="p-12 text-center text-stone-400">No books found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-stone-500 uppercase tracking-wider">Book</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-stone-500 uppercase tracking-wider hidden md:table-cell">Genre</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-stone-500 uppercase tracking-wider">Price</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-stone-500 uppercase tracking-wider hidden sm:table-cell">Stock</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-stone-500 uppercase tracking-wider hidden sm:table-cell">
                    {sellerMode ? 'Collection status' : 'Approval & collection'}
                  </th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {books.map((book) => (
                  <tr key={book._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={book.coverImage}
                          alt={book.title}
                          className="w-10 h-14 object-cover rounded-lg shadow-sm shrink-0"
                          onError={(e) => { e.target.src = 'https://via.placeholder.com/40x56/F0EBE3/8B4513?text=B'; }}
                        />
                        <div className="min-w-0">
                          <p className="font-medium text-stone-900 truncate max-w-[180px]">{book.title}</p>
                          <p className="text-xs text-stone-500">{book.author}</p>
                          {!sellerMode && book.seller && <p className="text-xs text-stone-400">Seller: {book.seller.name}</p>}
                          {sellerMode && <p className="mt-1 text-[11px] text-stone-500">{WORKFLOW_LABELS[book.approvalStatus || 'approved']}</p>}
                          {sellerMode && book.approvalStatus === 'rejected' && book.approvalNotes && <p className="mt-1 text-[11px] text-red-600">{book.approvalNotes}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 hidden md:table-cell">
                      <span className="text-xs bg-amber-50 text-amber-700 px-2.5 py-1 rounded-full">{book.category?.name || 'Uncategorized'}</span>
                      <span className="mt-1 block text-xs text-stone-500">{book.genre}</span>
                    </td>
                    <td className="px-5 py-3">
                      <div>
                        <p className="font-semibold text-stone-900">₹{book.discountedPrice || book.price}</p>
                        {book.discountedPrice && (
                          <p className="text-xs text-stone-400 line-through">₹{book.price}</p>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3 hidden sm:table-cell">
                      <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${book.stock === 0 ? 'bg-red-100 text-red-700' : book.stock <= 5 ? 'bg-orange-100 text-orange-700' : 'bg-green-100 text-green-700'}`}>
                        {book.stock === 0 ? 'Out' : book.stock}
                      </span>
                    </td>
                    <td className="px-5 py-3 hidden sm:table-cell">
                      {sellerMode ? (
                        <div className="space-y-1">
                          <span className="block text-xs font-semibold text-stone-700">{WORKFLOW_LABELS[book.collectionStatus || 'received_at_admin']}</span>
                          {book.collectionStatus === 'received_at_admin' && (
                            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${book.isActive ? 'bg-green-100 text-green-700' : 'bg-stone-100 text-stone-500'}`}>
                              {book.isActive ? 'Live' : 'Hidden'}
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <span className="block text-xs font-semibold text-stone-700">{WORKFLOW_LABELS[book.approvalStatus || 'approved']}</span>
                          <span className="block text-xs text-stone-500">{WORKFLOW_LABELS[book.collectionStatus || 'received_at_admin']}</span>
                          {book.collectionStatus === 'received_at_admin' && (
                            <span className={`inline-block rounded-full px-2.5 py-1 text-[11px] font-semibold ${book.isActive ? 'bg-green-100 text-green-700' : 'bg-stone-100 text-stone-600'}`}>
                              {book.isActive ? 'Live' : 'Hidden'}
                            </span>
                          )}
                          {book.approvalStatus === 'pending_approval' && (
                            <div className="flex gap-2">
                              <button type="button" onClick={() => handleWorkflowUpdate(book, { approvalStatus: 'approved' })} className="text-xs font-semibold text-green-700 hover:underline">Approve</button>
                              <button type="button" onClick={() => handleWorkflowUpdate(book, { approvalStatus: 'rejected' })} className="text-xs font-semibold text-red-600 hover:underline">Reject</button>
                            </div>
                          )}
                          {book.approvalStatus === 'approved' && ['collection_approved', 'pickup_assigned'].includes(book.collectionStatus) && (
                            <div className="space-y-1">
                              <p className="text-[11px] text-stone-600">
                                Assigned: {book.collectionPerson?.name || 'Not assigned'}
                                {book.collectionPerson?.phone ? ` · ${book.collectionPerson.phone}` : ''}
                              </p>
                              <select
                                aria-label={`Assign collection for ${book.title}`}
                                value={collectionAssignees[book._id] || ''}
                                onChange={(e) => setCollectionAssignees((current) => ({ ...current, [book._id]: e.target.value }))}
                                disabled={updatingCollectionId === book._id}
                                className="max-w-40 rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs"
                              >
                                <option value="">Select available person</option>
                                {deliveryPersonnel.map((person) => <option key={person._id} value={person._id}>{person.name}</option>)}
                              </select>
                              {collectionAssignees[book._id] && (
                                <button
                                  type="button"
                                  disabled={updatingCollectionId === book._id}
                                  onClick={() => handleWorkflowUpdate(book, {
                                    collectionStatus: 'pickup_assigned',
                                    deliveryPerson: collectionAssignees[book._id],
                                  })}
                                  className="block text-xs font-semibold text-amber-700 hover:underline disabled:opacity-50"
                                >
                                  {book.collectionPerson ? 'Reassign collection' : 'Assign collection'}
                                </button>
                              )}
                              {book.collectionStatus === 'pickup_assigned' && (
                                <button
                                  type="button"
                                  disabled={updatingCollectionId === book._id}
                                  onClick={() => handleWorkflowUpdate(book, { collectionStatus: 'picked_up' })}
                                  className="block text-xs font-semibold text-green-700 hover:underline disabled:opacity-50"
                                >
                                  Mark picked up
                                </button>
                              )}
                            </div>
                          )}
                          {book.approvalStatus === 'approved' && NEXT_COLLECTION_STATUS[book.collectionStatus] && !['collection_approved', 'pickup_assigned'].includes(book.collectionStatus) && (
                            <button
                              type="button"
                              disabled={updatingCollectionId === book._id}
                              onClick={() => handleWorkflowUpdate(book, { collectionStatus: NEXT_COLLECTION_STATUS[book.collectionStatus] })}
                              className="text-xs font-semibold text-amber-700 hover:underline disabled:opacity-50"
                            >
                              Mark {WORKFLOW_LABELS[NEXT_COLLECTION_STATUS[book.collectionStatus]]}
                            </button>
                          )}
                          {book.approvalStatus === 'approved' && book.collectionStatus === 'received_at_admin' && (
                            <span className="block text-xs text-stone-400">{book.isFeatured ? 'Featured' : ''}</span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2 justify-end">
                        {(sellerMode && (!book.collectionStatus || book.collectionStatus === 'received_at_admin')) ||
                          (!sellerMode && book.collectionStatus === 'received_at_admin') ? (
                          <button
                            onClick={() => handleVisibilityToggle(book)}
                            title={book.isActive ? 'Hide from storefront' : 'Publish to storefront'}
                            aria-label={`${book.isActive ? 'Hide' : 'Publish'} ${book.title} ${sellerMode ? 'from' : 'on'} storefront`}
                            className="p-1.5 text-stone-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                          >
                            {book.isActive ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        ) : null}
                        <button
                          onClick={() => setModalBook(book)}
                          className="p-1.5 text-stone-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(book._id)}
                          className="p-1.5 text-stone-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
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
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1.5 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="p-1.5 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {modalBook !== undefined && (
        <BookModal
          book={modalBook}
          categories={categories}
          categoriesLoading={categoriesLoading}
          categoriesError={categoriesError}
          sellerMode={sellerMode}
          onClose={() => setModalBook(undefined)}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
