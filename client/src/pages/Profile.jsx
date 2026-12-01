import { useState } from 'react';
import { User, Lock, Save, Package } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usersAPI } from '../api';
import { Link } from 'react-router-dom';
import { notify as toast } from '../components/common/notifications';

export default function Profile() {
  const { user, updateUser } = useAuth();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    street: user?.address?.street || '',
    city: user?.address?.city || '',
    state: user?.address?.state || '',
    zipCode: user?.address?.zipCode || '',
    country: user?.address?.country || 'India',
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const handleProfileChange = (e) => {
    setProfileForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  };

  const handlePasswordChange = (e) => {
    setPasswordForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    try {
      setSavingProfile(true);
      const payload = {
        name: profileForm.name,
        phone: profileForm.phone,
        address: {
          street: profileForm.street,
          city: profileForm.city,
          state: profileForm.state,
          zipCode: profileForm.zipCode,
          country: profileForm.country,
        },
      };
      const { data } = await usersAPI.updateProfile(payload);
      updateUser(data.user);
      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    try {
      setSavingPassword(true);
      await usersAPI.updatePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      toast.success('Password changed successfully!');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-stone-900" style={{ fontFamily: 'Playfair Display, serif' }}>My Profile</h1>
        <p className="text-stone-500 text-sm mt-1">Manage your account information and preferences</p>
      </div>

      {/* Avatar Card */}
      <div className="bg-white rounded-2xl border border-amber-100 p-6 shadow-sm mb-6 flex items-center gap-5">
        <div className="w-16 h-16 bg-gradient-to-br from-amber-700 to-amber-500 rounded-full flex items-center justify-center text-white text-2xl font-bold shadow-md shrink-0">
          {user?.name?.charAt(0)?.toUpperCase() || 'U'}
        </div>
        <div>
          <h2 className="text-lg font-bold text-stone-900">{user?.name}</h2>
          <p className="text-stone-500 text-sm">{user?.email}</p>
          <span className="inline-block mt-1 text-xs font-semibold capitalize px-3 py-0.5 rounded-full bg-amber-100 text-amber-800">
            {user?.role}
          </span>
        </div>
        <Link
          to="/orders"
          className="ml-auto flex items-center gap-2 text-sm text-amber-700 border border-amber-200 px-4 py-2 rounded-full hover:bg-amber-50 transition-colors"
        >
          <Package className="w-4 h-4" /> My Orders
        </Link>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Profile Form */}
        <form onSubmit={handleProfileSubmit} className="bg-white rounded-2xl border border-amber-100 p-6 shadow-sm">
          <h2 className="text-base font-bold text-stone-900 mb-5 flex items-center gap-2">
            <User className="w-4 h-4 text-amber-600" /> Personal Information
          </h2>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Full Name</label>
              <input
                type="text"
                name="name"
                value={profileForm.name}
                onChange={handleProfileChange}
                required
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100 text-sm transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Phone Number</label>
              <input
                type="tel"
                name="phone"
                value={profileForm.phone}
                onChange={handleProfileChange}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100 text-sm transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Street Address</label>
              <input
                type="text"
                name="street"
                value={profileForm.street}
                onChange={handleProfileChange}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100 text-sm transition-all"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">City</label>
                <input
                  type="text"
                  name="city"
                  value={profileForm.city}
                  onChange={handleProfileChange}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:border-amber-500 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">State</label>
                <input
                  type="text"
                  name="state"
                  value={profileForm.state}
                  onChange={handleProfileChange}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:border-amber-500 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">ZIP Code</label>
                <input
                  type="text"
                  name="zipCode"
                  value={profileForm.zipCode}
                  onChange={handleProfileChange}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:border-amber-500 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">Country</label>
                <input
                  type="text"
                  name="country"
                  value={profileForm.country}
                  onChange={handleProfileChange}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:border-amber-500 text-sm"
                />
              </div>
            </div>
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="mt-5 w-full flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-700 text-white font-semibold py-2.5 rounded-xl transition-all shadow-md hover:shadow-lg disabled:opacity-70"
          >
            {savingProfile ? (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {savingProfile ? 'Saving...' : 'Save Changes'}
          </button>
        </form>

        {/* Password Form */}
        <form onSubmit={handlePasswordSubmit} className="bg-white rounded-2xl border border-amber-100 p-6 shadow-sm">
          <h2 className="text-base font-bold text-stone-900 mb-5 flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-600" /> Change Password
          </h2>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Current Password</label>
              <input
                type="password"
                name="currentPassword"
                value={passwordForm.currentPassword}
                onChange={handlePasswordChange}
                required
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100 text-sm transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">New Password</label>
              <input
                type="password"
                name="newPassword"
                value={passwordForm.newPassword}
                onChange={handlePasswordChange}
                required
                minLength={6}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100 text-sm transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Confirm New Password</label>
              <input
                type="password"
                name="confirmPassword"
                value={passwordForm.confirmPassword}
                onChange={handlePasswordChange}
                required
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100 text-sm transition-all"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={savingPassword}
            className="mt-5 w-full flex items-center justify-center gap-2 bg-stone-800 hover:bg-stone-900 text-white font-semibold py-2.5 rounded-xl transition-all shadow-md hover:shadow-lg disabled:opacity-70"
          >
            {savingPassword ? (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Lock className="w-4 h-4" />
            )}
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
