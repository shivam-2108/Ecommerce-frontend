import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  CreditCard,
  Truck,
  Tag,
  CheckCircle2,
  X,
  Lock,
  ShoppingBag,
} from "lucide-react";
import API, {
  formatCurrency,
  getErrorMessage,
  getProductImage,
  getProductPricing,
} from "../services/api";
import { initiateRazorpayPayment } from "../services/razorpay";
import { useAuth } from "../hooks/useAuth";
import { useCart } from "../hooks/useCart";
import { useLanguage } from "../hooks/useLanguage";
import { useToast } from "../hooks/useToast";
import { PageSpinner } from "../components/SkeletonLoader";

function generateIdempotencyKey() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `ord_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export default function Checkout() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    items,
    mrpTotal,
    subtotal,
    productDiscountSavings,
    deliveryCharge,
    freeDeliveryRemaining,
    loading,
    clearLocalCart,
    fetchCart,
  } = useCart();
  const { t } = useLanguage();
  const { toast } = useToast();

  const [shippingAddress, setShippingAddress] = useState({
    fullName: user?.name || "",
    phone: user?.phone || "",
    address: "",
    city: "",
    state: "",
    postalCode: "",
    country: "India",
  });

  useEffect(() => {
    setShippingAddress((prev) => ({
      ...prev,
      fullName: prev.fullName || user?.name || "",
      phone: prev.phone || user?.phone || "",
    }));
  }, [user]);

  const [paymentMethod, setPaymentMethod] = useState("Online");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [error, setError] = useState("");
  const [idempotencyKey] = useState(generateIdempotencyKey);

  const handleFieldChange = (field, value) => {
    setShippingAddress((prev) => ({ ...prev, [field]: value }));
  };

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) return;

    try {
      setApplyingCoupon(true);
      const { data } = await API.post("/coupons/apply", {
        code,
        totalAmount: subtotal,
      });
      setAppliedCoupon({
        code: data.couponCode,
        discount: Math.round(data.discount),
        finalAmount: data.finalAmount,
      });
      toast.success(data.message || `Coupon ${data.couponCode} applied!`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Invalid coupon code."));
    } finally {
      setApplyingCoupon(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
  };

  const discountAmount = appliedCoupon ? appliedCoupon.discount : 0;
  const finalTotal = Math.max(0, subtotal - discountAmount) + deliveryCharge;
  const totalSavings = productDiscountSavings + discountAmount;

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError("");

    const required = [
      "fullName",
      "phone",
      "address",
      "city",
      "state",
      "postalCode",
      "country",
    ];
    if (required.some((f) => !shippingAddress[f]?.trim())) {
      setError("Please fill in all shipping address fields.");
      return;
    }

    try {
      setPlacingOrder(true);
      const payload = {
        shippingAddress: {
          fullName: shippingAddress.fullName.trim(),
          phone: shippingAddress.phone.trim(),
          address: shippingAddress.address.trim(),
          city: shippingAddress.city.trim(),
          state: shippingAddress.state.trim(),
          postalCode: shippingAddress.postalCode.trim(),
          country: shippingAddress.country.trim(),
        },
        paymentMethod,
        idempotencyKey,
      };
      if (appliedCoupon?.code) {
        payload.couponCode = appliedCoupon.code;
      }

      const { data } = await API.post("/orders", payload);
      const createdOrder = data.order;
      clearLocalCart();
      await fetchCart();

      if (paymentMethod === "COD") {
        toast.success("Order placed successfully!");
        navigate(`/orders/${createdOrder._id}`, { replace: true });
        return;
      }

      // Online payment via Razorpay
      await initiateRazorpayPayment({
        orderId: createdOrder._id,
        customer: {
          name: shippingAddress.fullName,
          email: user?.email,
          phone: shippingAddress.phone,
        },
        onSuccess: () => {
          toast.success("Payment verified! Your order is confirmed.");
          navigate(`/orders/${createdOrder._id}`, { replace: true });
        },
        onFailure: (msg) => {
          toast.error(
            `${msg} You can retry payment from your order details page.`
          );
          navigate(`/orders/${createdOrder._id}`, { replace: true });
        },
        onDismiss: () => {
          toast.info(
            "Payment window closed. You can complete payment from Order Details."
          );
          navigate(`/orders/${createdOrder._id}`, { replace: true });
        },
      });
    } catch (err) {
      const msg = getErrorMessage(err, "Failed to place order.");
      setError(msg);
      toast.error(msg);
    } finally {
      setPlacingOrder(false);
    }
  };

  if (loading && items.length === 0) {
    return <PageSpinner label={t("common.loading")} />;
  }

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-stone-100 text-slate-400 flex items-center justify-center mx-auto">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          {t("cart.emptyTitle")}
        </h1>
        <p className="text-sm text-slate-500">{t("cart.emptySubtitle")}</p>
        <Link
          to="/products"
          className="inline-block px-6 py-3 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-indigo-600 transition cursor-pointer"
        >
          {t("cart.browseProducts")}
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="pb-6 border-b border-stone-200">
        <h1 className="text-3xl font-extrabold text-slate-900">
          {t("checkout.title")}
        </h1>
        <p className="text-sm text-slate-500 mt-1">{t("checkout.subtitle")}</p>
      </div>

      {error && (
        <div className="mt-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
          {error}
        </div>
      )}

      <form
        onSubmit={handlePlaceOrder}
        className="mt-8 grid lg:grid-cols-12 gap-8 items-start"
      >
        {/* Left: Shipping + Payment */}
        <div className="lg:col-span-7 space-y-6">
          {/* Shipping Address */}
          <div className="bg-white rounded-3xl border border-stone-200/80 p-6 sm:p-8 space-y-5">
            <h2 className="text-lg font-extrabold text-slate-900">
              {t("checkout.shippingAddress")}
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {t("auth.fullName")} *
                </label>
                <input
                  type="text"
                  value={shippingAddress.fullName}
                  onChange={(e) => handleFieldChange("fullName", e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  value={shippingAddress.phone}
                  onChange={(e) => handleFieldChange("phone", e.target.value)}
                  placeholder="+91 9876543210"
                  required
                  className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Street Address *
              </label>
              <input
                type="text"
                value={shippingAddress.address}
                onChange={(e) => handleFieldChange("address", e.target.value)}
                placeholder="House No, Street, Area, Landmark"
                required
                className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  City *
                </label>
                <input
                  type="text"
                  value={shippingAddress.city}
                  onChange={(e) => handleFieldChange("city", e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  State *
                </label>
                <input
                  type="text"
                  value={shippingAddress.state}
                  onChange={(e) => handleFieldChange("state", e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Postal Code *
                </label>
                <input
                  type="text"
                  value={shippingAddress.postalCode}
                  onChange={(e) =>
                    handleFieldChange("postalCode", e.target.value)
                  }
                  required
                  className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Country *
                </label>
                <input
                  type="text"
                  value={shippingAddress.country}
                  onChange={(e) => handleFieldChange("country", e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="bg-white rounded-3xl border border-stone-200/80 p-6 sm:p-8 space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900">
              {t("checkout.paymentMethod")}
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setPaymentMethod("Online")}
                className={`p-4 rounded-2xl border-2 text-left transition flex items-start gap-3 cursor-pointer ${
                  paymentMethod === "Online"
                    ? "border-indigo-600 bg-indigo-50/40"
                    : "border-stone-200 hover:border-stone-300"
                }`}
              >
                <CreditCard
                  className={`w-5 h-5 mt-0.5 shrink-0 ${
                    paymentMethod === "Online"
                      ? "text-indigo-600"
                      : "text-slate-400"
                  }`}
                />
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {t("checkout.onlinePayment")}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t("checkout.onlineDesc")}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod("COD")}
                className={`p-4 rounded-2xl border-2 text-left transition flex items-start gap-3 cursor-pointer ${
                  paymentMethod === "COD"
                    ? "border-indigo-600 bg-indigo-50/40"
                    : "border-stone-200 hover:border-stone-300"
                }`}
              >
                <Truck
                  className={`w-5 h-5 mt-0.5 shrink-0 ${
                    paymentMethod === "COD"
                      ? "text-indigo-600"
                      : "text-slate-400"
                  }`}
                />
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {t("checkout.cod")}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t("checkout.codDesc")}
                  </p>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Order Summary + Coupon */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-stone-200/80 p-6 sm:p-8 space-y-6 sticky top-24">
          <h2 className="text-lg font-extrabold text-slate-900">
            {t("checkout.orderSummary")}
          </h2>

          <div className="divide-y divide-stone-100 max-h-64 overflow-y-auto pr-1">
            {items.map((item) => {
              const pricing = getProductPricing(item.product);
              return (
                <div
                  key={item.product._id}
                  className="py-3 flex items-center gap-3.5"
                >
                  <img
                    src={getProductImage(item.product)}
                    alt={item.product.name}
                    className="w-12 h-12 rounded-xl object-cover bg-stone-100 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {item.product.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      Qty: {item.quantity} × {formatCurrency(pricing.sellingPrice)}
                      {pricing.hasDiscount && (
                        <span className="ml-1.5 text-slate-400 line-through">
                          {formatCurrency(pricing.originalPrice)}
                        </span>
                      )}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-slate-900">
                    {formatCurrency(pricing.sellingPrice * item.quantity)}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Coupon Input */}
          <div className="pt-4 border-t border-stone-100 space-y-2.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              {t("checkout.promoCode")}
            </label>
            {appliedCoupon ? (
              <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="flex items-center gap-2 text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span className="text-xs font-bold">
                    {appliedCoupon.code} (-{formatCurrency(appliedCoupon.discount)})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="text-emerald-700 hover:text-rose-600 cursor-pointer"
                  aria-label="Remove coupon"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder={t("checkout.promoCode")}
                    className="w-full pl-9 pr-3 py-2 text-sm uppercase bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  />
                </div>
                <button
                  type="button"
                  disabled={applyingCoupon || !couponInput.trim()}
                  onClick={handleApplyCoupon}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-semibold disabled:opacity-40 transition cursor-pointer"
                >
                  {applyingCoupon ? "..." : t("checkout.apply")}
                </button>
              </div>
            )}
          </div>

          {/* Totals */}
          <div className="space-y-2.5 pt-4 border-t border-stone-100 text-sm">
            {productDiscountSavings > 0 && (
              <>
                <div className="flex justify-between text-slate-600">
                  <span>{t("cart.mrpTotal")}</span>
                  <span className="font-medium text-slate-700">
                    {formatCurrency(mrpTotal)}
                  </span>
                </div>
                <div className="flex justify-between text-emerald-600 font-semibold">
                  <span>{t("cart.productDiscount")}</span>
                  <span>-{formatCurrency(productDiscountSavings)}</span>
                </div>
              </>
            )}

            <div className="flex justify-between text-slate-600">
              <span>{t("common.subtotal")}</span>
              <span className="font-semibold text-slate-900">
                {formatCurrency(subtotal)}
              </span>
            </div>

            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-600 font-semibold">
                <span>{t("common.couponDiscount")}</span>
                <span>-{formatCurrency(discountAmount)}</span>
              </div>
            )}

            <div className="flex justify-between text-slate-600">
              <span>{t("common.deliveryCharge")}</span>
              {deliveryCharge === 0 ? (
                <span className="font-bold text-emerald-600">
                  {t("common.free")}
                </span>
              ) : (
                <span className="font-semibold text-slate-900">
                  {formatCurrency(deliveryCharge)}
                </span>
              )}
            </div>

            {freeDeliveryRemaining > 0 && (
              <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200/80 rounded-lg px-2.5 py-1.5">
                {t("common.addMoreForFreeDelivery", {
                  amount: formatCurrency(freeDeliveryRemaining),
                })}
              </p>
            )}

            <div className="flex justify-between items-center pt-3 border-t border-stone-100 text-base font-extrabold text-slate-900">
              <span>{t("common.totalPayable")}</span>
              <span className="text-xl">{formatCurrency(finalTotal)}</span>
            </div>

            {totalSavings > 0 && (
              <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/70 rounded-xl px-3 py-2 text-center">
                {t("common.saveAmount", {
                  amount: formatCurrency(totalSavings),
                })}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={placingOrder}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white font-bold text-sm disabled:opacity-50 transition shadow-md cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            {placingOrder
              ? t("common.processing")
              : paymentMethod === "Online"
                ? t("checkout.payWithRazorpay", {
                    amount: formatCurrency(finalTotal),
                  })
                : t("checkout.placeCodOrder", {
                    amount: formatCurrency(finalTotal),
                  })}
          </button>
        </div>
      </form>
    </div>
  );
}
