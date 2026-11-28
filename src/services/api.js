import axios from "axios";

export const FREE_DELIVERY_THRESHOLD = 200;
export const STANDARD_DELIVERY_CHARGE = 30;

const API = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    "https://ecommerce-backend-o6fe.onrender.com/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 20000,
});

API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const hasToken = Boolean(localStorage.getItem("token"));
      const requestUrl = error.config?.url || "";
      const isAuthEndpoint =
        requestUrl.includes("/users/login") ||
        requestUrl.includes("/users/register") ||
        requestUrl.includes("/users/otp");

      if (hasToken && !isAuthEndpoint) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.dispatchEvent(new Event("auth:expired"));
      }
    }
    return Promise.reject(error);
  }
);

export const formatCurrency = (amount) => {
  const num = Number(amount || 0);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(num);
};

export const calculateDeliveryCharge = (subtotal) => {
  const value = Number(subtotal || 0);
  if (value <= 0) return 0;
  return value >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_CHARGE;
};

export const getProductPricing = (product) => {
  if (!product) {
    return {
      sellingPrice: 0,
      originalPrice: 0,
      discountPercentage: 0,
      hasDiscount: false,
      savings: 0,
    };
  }
  const sellingPrice = Number(product.discountedPrice ?? product.price ?? 0);
  const originalPrice = Number(product.originalPrice ?? sellingPrice);
  const hasDiscount = originalPrice > sellingPrice && sellingPrice > 0;
  const discountPercentage = hasDiscount
    ? Number(
        product.discountPercentage ||
          Math.round(((originalPrice - sellingPrice) / originalPrice) * 100)
      )
    : 0;
  const savings = hasDiscount ? originalPrice - sellingPrice : 0;

  return {
    sellingPrice,
    originalPrice,
    discountPercentage,
    hasDiscount,
    savings,
  };
};

export const getProductImage = (product) => {
  if (!product) return "";
  return product.image || product.images?.[0]?.url || "";
};

export const getProductImages = (product) => {
  if (!product) return [];
  const urls = [];
  if (product.image) urls.push(product.image);
  if (Array.isArray(product.images)) {
    for (const img of product.images) {
      const url = typeof img === "string" ? img : img?.url;
      if (url && !urls.includes(url)) {
        urls.push(url);
      }
    }
  }
  return urls;
};

export const getErrorMessage = (error, fallback = "Something went wrong") => {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallback
  );
};

export default API;
