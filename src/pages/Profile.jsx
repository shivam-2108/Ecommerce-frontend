import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { User, Lock, Package, Heart, ShieldCheck, Phone } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useLanguage } from "../hooks/useLanguage";
import { getErrorMessage } from "../services/api";

export default function Profile() {
  const { user, isAdmin, updateProfile, changePassword } = useAuth();
  const { t } = useLanguage();

  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setEmail(user.email || "");
      setPhone(user.phone || "");
    }
  }, [user]);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileError("");
    try {
      setSavingProfile(true);
      await updateProfile({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
      });
    } catch (err) {
      setProfileError(getErrorMessage(err, "Failed to update profile."));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordError("");
    if (newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters.");
      return;
    }
    try {
      setSavingPassword(true);
      await changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      setPasswordError(getErrorMessage(err, "Failed to change password."));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-slate-900 text-white text-xl font-bold flex items-center justify-center uppercase">
            {user?.name?.charAt(0) || "U"}
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              {user?.name}
            </h1>
            <div className="flex flex-wrap items-center gap-2 mt-0.5">
              <p className="text-sm text-slate-500">{user?.email}</p>
              {user?.phone && (
                <span className="text-xs text-slate-500">• {user.phone}</span>
              )}
              {isAdmin && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {t("nav.admin")}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/orders"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-stone-200 bg-white text-sm font-semibold text-slate-700 hover:bg-stone-50 cursor-pointer"
          >
            <Package className="w-4 h-4" />
            {t("nav.myOrders")}
          </Link>
          <Link
            to="/wishlist"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-stone-200 bg-white text-sm font-semibold text-slate-700 hover:bg-stone-50 cursor-pointer"
          >
            <Heart className="w-4 h-4" />
            {t("nav.wishlist")}
          </Link>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Profile Form */}
        <form
          onSubmit={handleProfileSubmit}
          className="bg-white rounded-2xl border border-stone-200/80 p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-slate-900 font-bold">
            <User className="w-4 h-4 text-indigo-600" />
            <h2>Account Information</h2>
          </div>

          {profileError && (
            <p className="text-xs text-rose-600 bg-rose-50 p-3 rounded-xl">
              {profileError}
            </p>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t("auth.fullName")}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t("auth.emailLabel")}
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Mobile Number (for Order Updates)
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 9876543210"
                className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-sm font-semibold disabled:opacity-50 transition cursor-pointer"
          >
            {savingProfile ? t("common.processing") : "Update Profile"}
          </button>
        </form>

        {/* Password Form */}
        <form
          onSubmit={handlePasswordSubmit}
          className="bg-white rounded-2xl border border-stone-200/80 p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-slate-900 font-bold">
            <Lock className="w-4 h-4 text-indigo-600" />
            <h2>Change Password</h2>
          </div>

          {passwordError && (
            <p className="text-xs text-rose-600 bg-rose-50 p-3 rounded-xl">
              {passwordError}
            </p>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Current Password
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              New Password (min 8 characters)
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={8}
              required
              className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <button
            type="submit"
            disabled={savingPassword}
            className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-sm font-semibold disabled:opacity-50 transition cursor-pointer"
          >
            {savingPassword ? t("common.processing") : "Change Password"}
          </button>
        </form>
      </div>
    </div>
  );
}
