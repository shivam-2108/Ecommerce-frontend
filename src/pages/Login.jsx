import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  KeyRound,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import API, { getErrorMessage } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { useLanguage } from "../hooks/useLanguage";
import { useToast } from "../hooks/useToast";
import Modal from "../components/Modal";

export default function Login() {
  const { login, sendOtp, verifyOtpLogin } = useAuth();
  const { t } = useLanguage();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || "/";

  const [activeTab, setActiveTab] = useState("email"); // "email" | "otp"

  // Email & Password state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Email & OTP state
  const [otpEmail, setOtpEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  // Forgot Password Modal
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetStep, setResetStep] = useState(1); // 1: send code, 2: verify & reset
  const [resetLoading, setResetLoading] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Please provide both email and password.");
      return;
    }

    try {
      setLoading(true);
      await login(email.trim(), password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Invalid email or password."));
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e) => {
    e?.preventDefault();
    setError("");
    if (!otpEmail.trim()) {
      setError("Please enter your registered email address.");
      return;
    }

    try {
      setLoading(true);
      const data = await sendOtp(otpEmail.trim());
      setOtpSent(true);
      setCooldown(data.resendCooldownSeconds || 60);
    } catch (err) {
      const retry = err?.response?.data?.retryAfterSeconds;
      if (retry) {
        setCooldown(retry);
        if (retry <= 60) {
          setOtpSent(true);
        }
      }
      setError(getErrorMessage(err, "Failed to send OTP."));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError("");
    if (!otp.trim() || otp.trim().length !== 6) {
      setError("Please enter the 6-digit OTP.");
      return;
    }

    try {
      setLoading(true);
      await verifyOtpLogin(otpEmail.trim(), otp.trim());
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Invalid or expired OTP."));
    } finally {
      setLoading(false);
    }
  };

  const handleSendResetCode = async (e) => {
    e.preventDefault();
    try {
      setResetLoading(true);
      const { data } = await API.post("/users/forgot-password", {
        email: forgotEmail.trim(),
      });
      toast.success(data.message || "Reset code sent to your email.");
      setResetStep(2);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not send reset email."));
    } finally {
      setResetLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    try {
      setResetLoading(true);
      const { data } = await API.post("/users/reset-password", {
        email: forgotEmail.trim(),
        code: resetCode.trim(),
        newPassword,
      });
      toast.success(data.message || "Password reset successfully.");
      setForgotOpen(false);
      setResetStep(1);
      setResetCode("");
      setNewPassword("");
    } catch (err) {
      toast.error(getErrorMessage(err, "Password reset failed."));
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-3xl border border-stone-200/80 shadow-xl shadow-slate-900/5 p-7 sm:p-10 space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {t("auth.welcomeBack")}
          </h1>
          <p className="text-sm text-slate-500">{t("auth.loginSubtitle")}</p>
        </div>

        {/* Two Login Tabs */}
        <div className="grid grid-cols-2 p-1 rounded-2xl bg-stone-100 border border-stone-200/60">
          <button
            type="button"
            onClick={() => {
              setActiveTab("email");
              setError("");
            }}
            className={`py-2.5 px-3 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === "email"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            {t("auth.emailTab")}
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("otp");
              setError("");
            }}
            className={`py-2.5 px-3 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === "otp"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            {t("auth.otpTab")}
          </button>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {error}
          </div>
        )}

        {activeTab === "email" ? (
          <form onSubmit={handleEmailLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {t("auth.emailLabel")}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  {t("auth.passwordLabel")}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotEmail(email);
                    setResetStep(1);
                    setForgotOpen(true);
                  }}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                >
                  {t("auth.forgotPassword")}
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full pl-10 pr-10 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white font-semibold text-sm disabled:opacity-50 transition cursor-pointer"
            >
              {loading ? t("auth.signingIn") : t("auth.signIn")}
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>
        ) : (
          <form
            onSubmit={otpSent ? handleVerifyOtp : handleSendOtp}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {t("auth.otpEmailLabel")}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={otpEmail}
                  onChange={(e) => setOtpEmail(e.target.value)}
                  placeholder="you@example.com"
                  disabled={otpSent}
                  required
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 disabled:opacity-70"
                />
              </div>
              {otpSent && (
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500">
                    {t("auth.otpSentHint", { email: otpEmail.trim() })}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(false);
                      setOtp("");
                      setCooldown(0);
                      setError("");
                    }}
                    className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 shrink-0 cursor-pointer"
                  >
                    {t("auth.changeEmail")}
                  </button>
                </div>
              )}
            </div>

            {otpSent && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    {t("auth.otpLabel")}
                  </label>
                  <button
                    type="button"
                    disabled={cooldown > 0 || loading}
                    onClick={handleSendOtp}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 disabled:text-slate-400 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    {cooldown > 0
                      ? t("auth.resendIn", { seconds: cooldown })
                      : t("auth.resendOtp")}
                  </button>
                </div>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otp}
                    onChange={(e) =>
                      setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="••••••"
                    required
                    className="w-full pl-10 pr-4 py-2.5 text-sm tracking-[0.25em] font-bold bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white font-semibold text-sm disabled:opacity-50 transition cursor-pointer"
            >
              {loading
                ? t("common.processing")
                : otpSent
                  ? t("auth.verifyOtp")
                  : t("auth.sendOtp")}
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>
        )}

        <p className="text-center text-sm text-slate-500">
          {t("auth.noAccount")}{" "}
          <Link
            to="/register"
            state={{ from: redirectTo }}
            className="font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
          >
            {t("auth.createAccount")}
          </Link>
        </p>
      </div>

      {/* Forgot Password Modal */}
      <Modal
        isOpen={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title={t("auth.forgotPassword")}
      >
        {resetStep === 1 ? (
          <form onSubmit={handleSendResetCode} className="space-y-4">
            <p className="text-xs text-slate-600">
              Enter your registered email address and we will send a 6-digit verification code to reset your password.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t("auth.emailLabel")}
              </label>
              <input
                type="email"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl"
              />
            </div>
            <button
              type="submit"
              disabled={resetLoading}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
            >
              {resetLoading ? t("common.processing") : "Send Reset Code"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                6-Digit Reset Code
              </label>
              <input
                type="text"
                maxLength={6}
                value={resetCode}
                onChange={(e) => setResetCode(e.target.value.replace(/\D/g, ""))}
                required
                className="w-full px-3.5 py-2.5 text-sm tracking-widest font-bold bg-stone-50 border border-stone-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                New Password (min 8 chars)
              </label>
              <input
                type="password"
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl"
              />
            </div>
            <button
              type="submit"
              disabled={resetLoading}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
            >
              {resetLoading ? t("common.processing") : "Reset Password"}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
