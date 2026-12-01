import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, X, Tag } from 'lucide-react';
import { categoriesAPI } from '../../api';
import { useConfirmDialog } from '../../components/common/useConfirmDialog';
import { notify as toast } from '../../components/common/notifications';

const CATEGORY_ICONS = {
  fiction: '📚', 'non-fiction': '🔍', 'science-technology': '🔬',
  romance: '💝', 'childrens-books': '🌟', 'self-help': '💡',
};

function CategoryModal({ category, onClose, onSave }) {
  const [form, setForm] = useState({
    name: category?.name || '',
    description: category?.description || '',
    image: category?.image || '',
  });
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      if (category) {
        const { data } = await categoriesAPI.update(category._id, form);
        onSave(data.category, 'update');
        toast.success('Category updated!');
      } else {
        const { data } = await categoriesAPI.create(form);
        onSave(data.category, 'create');
        toast.success('Category created!');
      }
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save category');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl">
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="text-lg font-bold text-stone-900">{category ? 'Edit Category' : 'Add Category'}</h2>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg"><X className="w-5 h-5 text-stone-500" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Name *</label>
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-amber-500 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Description</label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={3}
              className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-amber-500 text-sm resize-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Image URL</label>
            <input
              type="url"
              name="image"
              value={form.image}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-amber-500 text-sm"
              placeholder="https://..."
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 border border-gray-200 rounded-xl text-stone-700 text-sm font-medium hover:bg-gray-50">Cancel</button>
            <button type="submit" disabled={saving} className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-sm font-semibold disabled:opacity-70">
              {saving ? 'Saving...' : category ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function ManageCategories() {
  const confirm = useConfirmDialog();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(undefined); // undefined = closed, null = new, object = edit

  useEffect(() => {
    categoriesAPI.getAll()
      .then(({ data }) => setCategories(data.categories || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id) => {
    if (!(await confirm('Delete this category?', {
      title: 'Delete category',
      confirmLabel: 'Delete category',
      danger: true,
    }))) return;
    try {
      await categoriesAPI.delete(id);
      setCategories((prev) => prev.filter((c) => c._id !== id));
      toast.success('Category deleted');
    } catch {
      toast.error('Failed to delete category');
    }
  };

  const handleSave = (saved, type) => {
    if (type === 'create') {
      setCategories((prev) => [...prev, saved]);
    } else {
      setCategories((prev) => prev.map((c) => c._id === saved._id ? saved : c));
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-stone-900" style={{ fontFamily: 'Playfair Display, serif' }}>Manage Categories</h1>
          <p className="text-stone-500 text-sm">{categories.length} categories</p>
        </div>
        <button
          onClick={() => setModal(null)}
          className="flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-md transition-all"
        >
          <Plus className="w-4 h-4" /> Add Category
        </button>
      </div>

      {loading ? (
        <div className="text-center py-16 text-stone-400">Loading...</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => (
            <div key={cat._id} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-shadow flex items-start gap-4">
              <div className="text-4xl">{CATEGORY_ICONS[cat.slug] || '📖'}</div>
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-stone-900 truncate">{cat.name}</h3>
                <p className="text-xs text-stone-500 mt-0.5 truncate">{cat.description || 'No description'}</p>
                <div className="flex items-center gap-2 mt-1">
                  <Tag className="w-3 h-3 text-amber-500" />
                  <span className="text-xs text-amber-600 font-mono">{cat.slug}</span>
                </div>
              </div>
              <div className="flex flex-col gap-1 shrink-0">
                <button
                  onClick={() => setModal(cat)}
                  className="p-1.5 text-stone-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(cat._id)}
                  className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modal !== undefined && (
        <CategoryModal
          category={modal}
          onClose={() => setModal(undefined)}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
