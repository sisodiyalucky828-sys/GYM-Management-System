import { useEffect, useState } from 'react';
import { Save, Upload } from 'lucide-react';
import { api, resolveMediaUrl } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';

export default function MemberProfilePage() {
  const { showToast } = useToast();
  const { refreshProfile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [member, setMember] = useState(null);
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    address: '',
    emergencyContact: '',
  });

  useEffect(() => {
    api.memberPortal
      .dashboard()
      .then((res) => {
        setMember(res.member);
        setForm({
          fullName: res.member?.fullName || '',
          phone: res.member?.phone || '',
          address: res.member?.address || '',
          emergencyContact: res.member?.emergencyContact || '',
        });
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await api.memberPortal.updateProfile(form);
      setMember(updated);
      await refreshProfile();
      showToast('Profile updated successfully!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const updated = await api.memberPortal.uploadMyPhoto(file);
      setMember(updated);
      showToast('Profile photo updated!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading your profile..." />;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">My Profile</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Update your contact information, emergency contact, and profile photo.
        </p>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/70 space-y-6">
        <div className="flex items-center gap-4">
          {member?.photoUrl ? (
            <img
              src={resolveMediaUrl(member.photoUrl)}
              alt={member.fullName}
              className="h-16 w-16 rounded-2xl object-cover border border-zinc-200 dark:border-zinc-700"
            />
          ) : (
            <div className="h-16 w-16 rounded-2xl bg-orange-500 text-white text-2xl font-extrabold grid place-items-center">
              {(member?.fullName || 'M').slice(0, 1)}
            </div>
          )}
          <div>
            <p className="font-bold text-lg">{member?.fullName}</p>
            <p className="text-xs text-zinc-500">{member?.email} • Joined {member?.joiningDate}</p>
            <label className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 px-3 py-1.5 text-xs font-semibold cursor-pointer hover:border-orange-500">
              <Upload className="h-3.5 w-3.5 text-orange-500" /> Change Photo
              <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
            </label>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Phone Number</label>
              <input
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Address</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Emergency Contact</label>
              <input
                type="text"
                value={form.emergencyContact}
                onChange={(e) => setForm((p) => ({ ...p, emergencyContact: e.target.value }))}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-50 cursor-pointer"
          >
            <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
}
