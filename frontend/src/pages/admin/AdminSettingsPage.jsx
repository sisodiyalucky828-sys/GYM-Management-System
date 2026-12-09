import { useEffect, useState } from 'react';
import { Save, Shield, Phone, Mail, Lock, Building2, MapPin, Clock } from 'lucide-react';
import { api } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';

export default function AdminSettingsPage() {
  const { showToast } = useToast();
  const { updateSession } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    currentPassword: '',
    newPassword: '',
    clubName: '',
    clubEmail: '',
    clubPhone: '',
    clubAddress: '',
    clubHours: '',
  });

  useEffect(() => {
    api.settings
      .get()
      .then((res) => {
        setForm({
          fullName: res.fullName || '',
          email: res.email || '',
          phone: res.phone || '',
          currentPassword: '',
          newPassword: '',
          clubName: res.clubName || '',
          clubEmail: res.clubEmail || '',
          clubPhone: res.clubPhone || '',
          clubAddress: res.clubAddress || '',
          clubHours: res.clubHours || '',
        });
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.settings.update(form);
      if (res?.user && res?.token) {
        updateSession(res.user, res.token);
      }
      setForm((prev) => ({
        ...prev,
        currentPassword: '',
        newPassword: '',
      }));
      showToast('Admin profile, Gmail, phone & club settings saved!', 'success', 'Settings Updated');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading Admin & Club Settings..." />;

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Admin Account &amp; Gym Contact Settings</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Update your Admin login Gmail/email, phone number, password, and public club contact info shown on the website.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Admin Credentials & Profile */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/70 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <Shield className="h-5 w-5 text-orange-500" />
            <div>
              <h2 className="text-base font-bold">Admin Login &amp; Personal Details</h2>
              <p className="text-xs text-zinc-500">Changing your Gmail immediately updates your Admin login email.</p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Owner Full Name *</label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm dark:border-zinc-800 dark:bg-zinc-950 focus:border-orange-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Admin Phone Number</label>
              <div className="relative">
                <Phone className="h-4 w-4 text-zinc-400 absolute left-3.5 top-3" />
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="+91 98765 43210"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 pl-10 pr-3.5 py-2.5 text-sm dark:border-zinc-800 dark:bg-zinc-950 focus:border-orange-500 outline-none"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">
                Admin Login Email / Gmail *
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-zinc-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder="yourname@gmail.com"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 pl-10 pr-3.5 py-2.5 text-sm dark:border-zinc-800 dark:bg-zinc-950 focus:border-orange-500 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">
                Current Password (only to change password)
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-zinc-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  value={form.currentPassword}
                  onChange={(e) => setForm((p) => ({ ...p, currentPassword: e.target.value }))}
                  placeholder="Enter current password"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 pl-10 pr-3.5 py-2.5 text-sm dark:border-zinc-800 dark:bg-zinc-950 focus:border-orange-500 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">
                New Admin Password (min 6 chars)
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-zinc-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  minLength={6}
                  value={form.newPassword}
                  onChange={(e) => setForm((p) => ({ ...p, newPassword: e.target.value }))}
                  placeholder="Leave blank to keep current"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 pl-10 pr-3.5 py-2.5 text-sm dark:border-zinc-800 dark:bg-zinc-950 focus:border-orange-500 outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Public Club Contact Settings */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/70 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <Building2 className="h-5 w-5 text-orange-500" />
            <div>
              <h2 className="text-base font-bold">Public Gym Contact Info (Home Page &amp; Alerts)</h2>
              <p className="text-xs text-zinc-500">Shown in the Home Page Contact section and used for owner alerts.</p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Front Desk Phone</label>
              <div className="relative">
                <Phone className="h-4 w-4 text-zinc-400 absolute left-3.5 top-3" />
                <input
                  type="tel"
                  value={form.clubPhone}
                  onChange={(e) => setForm((p) => ({ ...p, clubPhone: e.target.value }))}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 pl-10 pr-3.5 py-2.5 text-sm dark:border-zinc-800 dark:bg-zinc-950 focus:border-orange-500 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Support &amp; Owner Gmail</label>
              <div className="relative">
                <Mail className="h-4 w-4 text-zinc-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  value={form.clubEmail}
                  onChange={(e) => setForm((p) => ({ ...p, clubEmail: e.target.value }))}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 pl-10 pr-3.5 py-2.5 text-sm dark:border-zinc-800 dark:bg-zinc-950 focus:border-orange-500 outline-none"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Gym Address</label>
              <div className="relative">
                <MapPin className="h-4 w-4 text-zinc-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={form.clubAddress}
                  onChange={(e) => setForm((p) => ({ ...p, clubAddress: e.target.value }))}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 pl-10 pr-3.5 py-2.5 text-sm dark:border-zinc-800 dark:bg-zinc-950 focus:border-orange-500 outline-none"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Opening Hours</label>
              <div className="relative">
                <Clock className="h-4 w-4 text-zinc-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={form.clubHours}
                  onChange={(e) => setForm((p) => ({ ...p, clubHours: e.target.value }))}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 pl-10 pr-3.5 py-2.5 text-sm dark:border-zinc-800 dark:bg-zinc-950 focus:border-orange-500 outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-orange-500/25 hover:bg-orange-600 disabled:opacity-50 transition-colors cursor-pointer"
        >
          <Save className="h-4 w-4" /> {saving ? 'Saving Changes...' : 'Save Settings'}
        </button>
      </form>
    </div>
  );
}
