import { useCallback, useEffect, useState } from "react";
import API, { getErrorMessage } from "../services/api";
import { AuthContext } from "./contexts";
import { useToast } from "../hooks/useToast";

const normalizeUser = (u) => {
  if (!u) return null;
  return {
    ...u,
    id: u.id || u._id,
    _id: u._id || u.id,
  };
};

export function AuthProvider({ children }) {
  const { toast } = useToast();
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("user");
      return saved ? normalizeUser(JSON.parse(saved)) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem("token")));

  const persistAuth = useCallback((nextToken, nextUser) => {
    const normalized = normalizeUser(nextUser);
    if (nextToken) {
      localStorage.setItem("token", nextToken);
    }
    if (normalized) {
      localStorage.setItem("user", JSON.stringify(normalized));
    }
    setToken(nextToken);
    setUser(normalized);
  }, []);

  const logout = useCallback(
    (showMessage = true) => {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      setToken(null);
      setUser(null);
      if (showMessage) {
        toast.info("You have been logged out.");
      }
    },
    [toast]
  );

  const fetchProfile = useCallback(async () => {
    const storedToken = localStorage.getItem("token");
    if (!storedToken) {
      setLoading(false);
      return null;
    }
    try {
      const { data } = await API.get("/users/profile");
      const profile = normalizeUser(data.user);
      localStorage.setItem("user", JSON.stringify(profile));
      setUser(profile);
      return profile;
    } catch {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      setToken(null);
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  useEffect(() => {
    const handleExpired = () => {
      setToken(null);
      setUser(null);
      toast.warning("Your session expired. Please sign in again.");
    };
    window.addEventListener("auth:expired", handleExpired);
    return () => window.removeEventListener("auth:expired", handleExpired);
  }, [toast]);

  const login = async (email, password) => {
    const { data } = await API.post("/users/login", { email, password });
    persistAuth(data.token, data.user);
    toast.success(`Welcome back, ${data.user?.name || "shopper"}!`);
    return data;
  };

  const sendOtp = async (email) => {
    const { data } = await API.post("/users/otp/send", { email });
    toast.success(data.message || "OTP sent to your registered email address");
    return data;
  };

  const verifyOtpLogin = async (email, otp) => {
    const { data } = await API.post("/users/otp/verify", { email, otp });
    persistAuth(data.token, data.user);
    toast.success(`Welcome back, ${data.user?.name || "shopper"}!`);
    return data;
  };

  const register = async (name, email, phone, password) => {
    const { data } = await API.post("/users/register", {
      name,
      email,
      phone,
      password,
    });
    try {
      const loginRes = await API.post("/users/login", { email, password });
      persistAuth(loginRes.data.token, loginRes.data.user);
      toast.success("Account created! Welcome to ShopEase.");
      return { ...data, autoLoggedIn: true };
    } catch (err) {
      toast.success(
        data.message || "Account created! Please sign in to continue."
      );
      return { ...data, autoLoggedIn: false, loginError: getErrorMessage(err) };
    }
  };

  const updateProfile = async (payload) => {
    const { data } = await API.put("/users/profile", payload);
    const updated = normalizeUser(data.user);
    localStorage.setItem("user", JSON.stringify(updated));
    setUser(updated);
    toast.success(data.message || "Profile updated successfully");
    return updated;
  };

  const changePassword = async (currentPassword, newPassword) => {
    const { data } = await API.patch("/users/change-password", {
      currentPassword,
      newPassword,
    });
    toast.success(data.message || "Password changed successfully");
    return data;
  };

  const value = {
    user,
    token,
    loading,
    isAuthenticated: Boolean(token && user),
    isAdmin: user?.role === "admin",
    login,
    sendOtp,
    verifyOtpLogin,
    register,
    logout,
    fetchProfile,
    updateProfile,
    changePassword,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
