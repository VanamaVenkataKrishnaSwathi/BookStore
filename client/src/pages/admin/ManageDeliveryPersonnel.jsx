import { useCallback, useEffect, useState } from 'react';
import { Eye, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { notify as toast } from '../../components/common/notifications';
import { adminAPI } from '../../api';
import { useConfirmDialog } from '../../components/common/useConfirmDialog';

const EMPTY_FORM = {
  name: '',
  email: '',
  password: '',
  phone: '',
  address: { street: '', city: '', state: '', zipCode: '', country: '' },
  vehicleDetails: '',
  emergencyContact: '',
};

const assignmentLabel = (assignment) => {
  if (!assignment) return 'No active task';
  if (assignment.taskType === 'collection') {
    return `Collection: ${assignment.book?.title || 'Book'} (${assignment.book?.collectionStatus?.replaceAll('_', ' ') || 'active'})`;
  }
  return `Delivery: Order ${assignment.order?._id?.slice(-8)?.toUpperCase() || ''} (${assignment.order?.deliveryStatus?.replaceAll('_', ' ') || 'active'})`;
};

export default function ManageDeliveryPersonnel() {
  const confirm = useConfirmDialog();
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [details, setDetails] = useState(null);

  const fetchPeople = useCallback(async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      const params = {};
      if (search) params.search = search;
      if (statusFilter) params.isActive = statusFilter;
      const { data } = await adminAPI.getDeliveryPersonnel(params);
      setPeople(data.deliveryPersonnel || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not load delivery personnel');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    fetchPeople();
    const intervalId = window.setInterval(() => fetchPeople({ silent: true }), 15000);
    return () => window.clearInterval(intervalId);
  }, [fetchPeople]);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setModal({ mode: 'create' });
  };

  const openEdit = (person) => {
    setForm({
      name: person.name || '',
      email: person.email || '',
      password: '',
      phone: person.phone || '',
      address: {
        street: person.address?.street || '',
        city: person.address?.city || '',
        state: person.address?.state || '',
        zipCode: person.address?.zipCode || '',
        country: person.address?.country || '',
      },
      vehicleDetails: person.vehicleDetails || '',
      emergencyContact: person.emergencyContact || '',
    });
    setModal({ mode: 'edit', person });
  };

  const updateForm = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const updateAddress = (field, value) => setForm((current) => ({
    ...current,
    address: { ...current.address, [field]: value },
  }));

  const handleSave = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      if (modal.mode === 'create') {
        await adminAPI.createDeliveryPerson(form);
        toast.success('Delivery person added');
      } else {
        const { password: _password, ...editableFields } = form;
        await adminAPI.updateDeliveryPerson(modal.person._id, editableFields);
        toast.success('Delivery person updated');
      }
      setModal(null);
      await fetchPeople();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save delivery person');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (person) => {
    const activate = !person.isActive;
    const confirmed = await confirm(
      `${activate ? 'Activate' : 'Deactivate'} ${person.name}'s delivery account?`,
      {
        title: `${activate ? 'Activate' : 'Deactivate'} delivery account`,
        confirmLabel: activate ? 'Activate' : 'Deactivate',
        variant: activate ? 'confirm' : 'warning',
      }
    );
    if (!confirmed) return;

    try {
      await adminAPI.updateDeliveryPerson(person._id, { isActive: !person.isActive });
      toast.success(person.isActive ? 'Delivery person deactivated' : 'Delivery person activated');
      await fetchPeople();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update delivery person status');
    }
  };

  const viewDetails = async (person) => {
    try {
      const { data } = await adminAPI.getDeliveryPerson(person._id);
      setDetails(data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not load delivery person details');
    }
  };

  const removePerson = async (person) => {
    const confirmed = await confirm(
      `Are you sure you want to remove this delivery personnel? Account: ${person.name} (${person.email}). Assignment history will be preserved.`,
      { title: 'Remove Delivery Personnel Account?', confirmLabel: 'Remove', danger: true }
    );
    if (!confirmed) return;

    try {
      await adminAPI.removeDeliveryPerson(person._id);
      toast.success('Delivery personnel removed successfully!');
      await fetchPeople();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not remove delivery person');
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900" style={{ fontFamily: 'Playfair Display, serif' }}>Delivery Personnel</h1>
          <p className="text-sm text-stone-500">Manage the shared collection and delivery team.</p>
        </div>
        <button type="button" onClick={openCreate} className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700">
          <Plus className="h-4 w-4" /> Add delivery person
        </button>
      </div>

      <div className="mb-4 max-w-sm">
        <label className="relative block">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, email or phone" className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-amber-500" />
        </label>
      </div>
      <div className="mb-4 max-w-sm">
        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          aria-label="Filter delivery personnel by status"
          className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-amber-500"
        >
          <option value="">All statuses</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        {loading ? <div className="p-12 text-center text-stone-400">Loading delivery personnel...</div> : people.length === 0 ? (
          <div className="p-12 text-center text-stone-400">No delivery personnel found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50">
                <tr className="border-b border-gray-100">
                  <th className="px-5 py-3 text-xs font-semibold uppercase text-stone-500">Person</th>
                  <th className="px-5 py-3 text-xs font-semibold uppercase text-stone-500 hidden sm:table-cell">Contact</th>
                  <th className="px-5 py-3 text-xs font-semibold uppercase text-stone-500">Availability</th>
                  <th className="px-5 py-3 text-xs font-semibold uppercase text-stone-500 hidden lg:table-cell">Active task</th>
                  <th className="px-5 py-3 text-xs font-semibold uppercase text-stone-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {people.map((person) => (
                  <tr key={person._id} className="align-top hover:bg-gray-50">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-stone-800">{person.name}</p>
                      <p className="mt-0.5 text-xs text-stone-500">{person.email}</p>
                    </td>
                    <td className="hidden px-5 py-4 text-xs text-stone-600 sm:table-cell">{person.phone || '—'}</td>
                    <td className="px-5 py-4">
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${person.availability === 'available' ? 'bg-green-100 text-green-700' : person.availability === 'busy' ? 'bg-amber-100 text-amber-800' : 'bg-stone-100 text-stone-600'}`}>
                        {person.availability}
                      </span>
                    </td>
                    <td className="hidden max-w-xs px-5 py-4 text-xs capitalize text-stone-600 lg:table-cell">{assignmentLabel(person.activeAssignment)}</td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => viewDetails(person)} title="View details" className="rounded-lg border border-gray-200 p-2 text-stone-600 hover:bg-gray-100"><Eye className="h-4 w-4" /></button>
                        <button type="button" onClick={() => openEdit(person)} title="Edit" className="rounded-lg border border-gray-200 p-2 text-stone-600 hover:bg-gray-100"><Pencil className="h-4 w-4" /></button>
                        <button type="button" onClick={() => toggleActive(person)} disabled={person.availability === 'busy' && person.isActive} className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-stone-600 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40">
                          {person.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => removePerson(person)}
                          title="Remove delivery person"
                          aria-label={`Remove ${person.name}`}
                          className="rounded-lg border border-red-100 p-2 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}>
          <form onSubmit={handleSave} className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold text-stone-900">{modal.mode === 'create' ? 'Add delivery person' : 'Edit delivery person'}</h2>
              <button type="button" onClick={() => setModal(null)} className="rounded-lg p-2 text-stone-500 hover:bg-stone-100"><X className="h-5 w-5" /></button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" required value={form.name} onChange={(value) => updateForm('name', value)} />
              <Field label="Email" type="email" required value={form.email} onChange={(value) => updateForm('email', value)} />
              {modal.mode === 'create' && <Field label="Initial password" type="password" required minLength={6} value={form.password} onChange={(value) => updateForm('password', value)} />}
              <Field label="Phone number" required value={form.phone} onChange={(value) => updateForm('phone', value)} />
              <Field label="Street address" required value={form.address.street} onChange={(value) => updateAddress('street', value)} />
              <Field label="City" required value={form.address.city} onChange={(value) => updateAddress('city', value)} />
              <Field label="State / Province" value={form.address.state} onChange={(value) => updateAddress('state', value)} />
              <Field label="Postal code" value={form.address.zipCode} onChange={(value) => updateAddress('zipCode', value)} />
              <Field label="Country" required value={form.address.country} onChange={(value) => updateAddress('country', value)} />
              <Field label="Vehicle details" value={form.vehicleDetails} onChange={(value) => updateForm('vehicleDetails', value)} />
              <Field label="Emergency contact" value={form.emergencyContact} onChange={(value) => updateForm('emergencyContact', value)} />
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setModal(null)} className="rounded-xl border border-gray-200 px-4 py-2 text-sm text-stone-600">Cancel</button>
              <button type="submit" disabled={saving} className="rounded-xl bg-amber-600 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50">{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </form>
        </div>
      )}

      {details && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setDetails(null); }}>
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <div><h2 className="text-xl font-bold text-stone-900">{details.deliveryPerson.name}</h2><p className="text-sm text-stone-500">{details.deliveryPerson.email}</p></div>
              <button type="button" onClick={() => setDetails(null)} className="rounded-lg p-2 text-stone-500 hover:bg-stone-100"><X className="h-5 w-5" /></button>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <Detail label="Phone" value={details.deliveryPerson.phone} />
              <Detail label="Status" value={`${details.deliveryPerson.isActive ? 'Active' : 'Inactive'} · ${details.deliveryPerson.availability}`} />
              <Detail label="Address" value={Object.values(details.deliveryPerson.address || {}).filter(Boolean).join(', ')} />
              <Detail label="Vehicle" value={details.deliveryPerson.vehicleDetails} />
              <Detail label="Emergency contact" value={details.deliveryPerson.emergencyContact} />
              <Detail label="Current task" value={assignmentLabel(details.deliveryPerson.activeAssignment)} />
            </dl>
            <h3 className="mb-2 mt-6 font-semibold text-stone-800">Assignment history</h3>
            <div className="space-y-2">
              {details.assignments.length ? details.assignments.map((assignment) => (
                <div key={assignment._id || `${assignment.taskType}-${assignment.status}`} className="rounded-xl bg-stone-50 p-3 text-sm">
                  <p className="font-medium capitalize text-stone-800">{assignmentLabel(assignment)}</p>
                  <p className="mt-1 text-xs capitalize text-stone-500">{assignment.status} · {assignment.createdAt ? new Date(assignment.createdAt).toLocaleString() : 'Legacy task'}</p>
                </div>
              )) : <p className="text-sm text-stone-500">No assignments yet.</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Field({ label, value, onChange, type = 'text', required = false, minLength, disabled = false }) {
  return (
    <label className="block text-sm font-medium text-stone-700">
      {label}{required && <span className="text-red-500"> *</span>}
      <input type={type} value={value} required={required} minLength={minLength} disabled={disabled} onChange={(event) => onChange(event.target.value)} className="mt-1.5 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-amber-500 disabled:bg-gray-100" />
    </label>
  );
}

function Detail({ label, value }) {
  return <div className="rounded-xl bg-stone-50 p-3"><dt className="text-xs text-stone-500">{label}</dt><dd className="mt-1 break-words font-medium text-stone-800">{value || '—'}</dd></div>;
}
