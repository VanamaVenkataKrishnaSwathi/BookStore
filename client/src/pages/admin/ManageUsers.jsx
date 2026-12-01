import { useState, useEffect, useCallback } from 'react';
import { Search, Shield, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import { adminAPI } from '../../api';
import { useConfirmDialog } from '../../components/common/useConfirmDialog';
import { notify as toast } from '../../components/common/notifications';

const ROLE_COLORS = {
  admin: 'bg-purple-100 text-purple-800',
  seller: 'bg-blue-100 text-blue-800',
  customer: 'bg-green-100 text-green-800',
  delivery_boy: 'bg-orange-100 text-orange-800',
};

export default function ManageUsers() {
  const confirm = useConfirmDialog();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const params = { page, limit: 15 };
      if (search) params.search = search;
      if (roleFilter) params.role = roleFilter;
      if (statusFilter) params.isActive = statusFilter;
      const { data } = await adminAPI.getUsers(params);
      setUsers(data.users || []);
      setTotalPages(data.pages || 1);
      setTotal(data.total || 0);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not load accounts');
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter, statusFilter]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const handleRoleChange = async (userId, newRole) => {
    try {
      const { data } = await adminAPI.updateUser(userId, { role: newRole });
      toast.success(data.message || 'Account role updated');
      await fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update role');
    }
  };

  const handleActiveToggle = async (user) => {
    try {
      const { data } = await adminAPI.updateUser(user._id, { isActive: !user.isActive });
      const accountName = user.role === 'seller' ? 'Seller' : user.role === 'delivery_boy' ? 'Delivery personnel' : 'User';
      toast.success(data.user.isActive ? `${accountName} account activated` : (data.message || `${accountName} account deactivated`));
      await fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update account status');
    }
  };

  const handleRemove = async (user) => {
    const accountType = user.role === 'seller'
      ? 'seller'
      : user.role === 'delivery_boy'
        ? 'delivery personnel'
        : 'user';
    const accountTitle = accountType === 'delivery personnel'
      ? 'Delivery Personnel'
      : accountType.charAt(0).toUpperCase() + accountType.slice(1);
    const confirmed = await confirm(
      `Are you sure you want to remove this ${accountType}? Account: ${user.name} (${user.email}). Account history will be preserved.`,
      { title: `Remove ${accountTitle} Account?`, confirmLabel: 'Remove', danger: true }
    );
    if (!confirmed) return;

    try {
      await adminAPI.removeUser(user._id);
      toast.success({
        customer: 'User account removed successfully!',
        seller: 'Seller account removed successfully!',
        delivery_boy: 'Delivery personnel removed successfully!',
      }[user.role]);
      if (users.length === 1 && page > 1) {
        setPage((currentPage) => currentPage - 1);
      } else {
        await fetchUsers();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove user');
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-stone-900" style={{ fontFamily: 'Playfair Display, serif' }}>Manage Users</h1>
        <p className="text-stone-500 text-sm">{total} registered users</p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm mb-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
          <input
            type="text"
            placeholder="Search by name, email or phone..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-amber-500 text-sm"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}
          className="px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-amber-500 text-sm"
        >
          <option value="">All Roles</option>
          <option value="customer">Customer</option>
          <option value="seller">Seller</option>
          <option value="delivery_boy">Delivery Boy</option>
          <option value="admin">Admin</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-amber-500 text-sm"
          aria-label="Filter by account status"
        >
          <option value="">All statuses</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-stone-400">Loading...</div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center text-stone-400">No users found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-stone-500 uppercase">User</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-stone-500 uppercase hidden md:table-cell">Joined</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-stone-500 uppercase">Role</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-stone-500 uppercase hidden sm:table-cell">Status</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {users.map((user) => (
                  <tr key={user._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-gradient-to-br from-amber-700 to-amber-500 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0">
                          {user.name?.charAt(0)?.toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-stone-900 truncate">{user.name}</p>
                          <p className="text-xs text-stone-500 truncate max-w-[180px]">{user.email}</p>
                          {user.phone && <p className="text-xs text-stone-400 truncate">{user.phone}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 hidden md:table-cell">
                      <span className="text-xs text-stone-500">
                        {new Date(user.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <select
                        value={user.role}
                        onChange={(e) => handleRoleChange(user._id, e.target.value)}
                        className={`text-xs font-semibold px-2.5 py-1 rounded-full border-0 cursor-pointer focus:outline-none ${ROLE_COLORS[user.role]}`}
                      >
                        <option value="customer">Customer</option>
                        <option value="seller">Seller</option>
                        <option value="delivery_boy">Delivery Boy</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className="px-5 py-3 hidden sm:table-cell">
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${user.isActive !== false ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {user.isActive !== false ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                      {user.role !== 'admin' && <button
                        onClick={() => handleActiveToggle(user)}
                        className={`flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg transition-colors ${
                          user.isActive !== false
                            ? 'text-red-600 hover:bg-red-50 border border-red-100'
                            : 'text-green-600 hover:bg-green-50 border border-green-100'
                        }`}
                      >
                        <Shield className="w-3 h-3" />
                        {user.isActive !== false ? 'Deactivate' : 'Activate'}
                      </button>}
                      {user.role !== 'admin' && (
                        <button
                          onClick={() => handleRemove(user)}
                          className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg text-red-700 hover:bg-red-50 border border-red-100 transition-colors"
                          aria-label={`Remove ${user.name}`}
                        >
                          <Trash2 className="w-3 h-3" />
                          Remove
                        </button>
                      )}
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
