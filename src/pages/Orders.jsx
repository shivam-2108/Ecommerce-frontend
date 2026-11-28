import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Package,
  ChevronRight,
  RefreshCw,
  ShoppingBag,
  RotateCw,
  CreditCard,
  Truck,
} from "lucide-react";
import API, {
  formatCurrency,
  getErrorMessage,
  getProductImage,
} from "../services/api";
import { initiateRazorpayPayment } from "../services/razorpay";
import { useAuth } from "../hooks/useAuth";
import { useCart } from "../hooks/useCart";
import { useLanguage } from "../hooks/useLanguage";
import { useToast } from "../hooks/useToast";
import StatusBadge from "../components/StatusBadge";
import { PageSpinner } from "../components/SkeletonLoader";

export default function Orders() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { fetchCart } = useCart();
  const { t } = useLanguage();
  const { toast } = useToast();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyOrderId, setBusyOrderId] = useState(null);

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const { data } = await API.get("/orders/my-orders");
      setOrders(data.orders || []);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load your orders."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleBuyAgain = async (orderId) => {
    try {
      setBusyOrderId(orderId);
      const { data } = await API.post(`/orders/${orderId}/buy-again`);
      await fetchCart();
      if (data.addedItems?.length > 0) {
        const skipped = data.unavailableItems?.length || 0;
        toast.success(
          skipped > 0
            ? `${data.addedItems.length} item(s) added to cart (${skipped} unavailable).`
            : data.message || "Items added to cart!"
        );
        navigate("/cart");
      } else {
        toast.warning(
          data.message || "None of the items from this order are available."
        );
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to reorder items."));
    } finally {
      setBusyOrderId(null);
    }
  };

  const handlePayNow = async (order) => {
    setBusyOrderId(order._id);
    await initiateRazorpayPayment({
      orderId: order._id,
      customer: {
        name: order.shippingAddress?.fullName || user?.name,
        email: user?.email,
        phone: order.shippingAddress?.phone || user?.phone,
      },
      onSuccess: async () => {
        toast.success("Payment verified successfully!");
        await fetchOrders();
        setBusyOrderId(null);
      },
      onFailure: (msg) => {
        toast.error(msg);
        setBusyOrderId(null);
      },
      onDismiss: () => {
        setBusyOrderId(null);
      },
    });
  };

  if (loading) {
    return <PageSpinner label={t("common.loading")} />;
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="pb-6 border-b border-stone-200 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            {t("orders.title")}
          </h1>
          <p className="text-sm text-slate-500 mt-1">{t("orders.subtitle")}</p>
        </div>
        <Link
          to="/products"
          className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
        >
          {t("orders.shopMore")}
        </Link>
      </div>

      {error ? (
        <div className="bg-white rounded-2xl border border-rose-200 p-10 text-center space-y-4">
          <p className="text-sm text-rose-600 font-medium">{error}</p>
          <button
            type="button"
            onClick={fetchOrders}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            {t("common.retry")}
          </button>
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-3xl border border-stone-200 p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-stone-100 text-slate-400 flex items-center justify-center mx-auto">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            {t("orders.noOrders")}
          </h2>
          <p className="text-sm text-slate-500">{t("orders.noOrdersDesc")}</p>
          <Link
            to="/products"
            className="inline-block px-6 py-3 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-indigo-600 transition cursor-pointer"
          >
            {t("orders.startShopping")}
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const canPayOnline =
              order.paymentMethod === "Online" &&
              !["Paid", "Refunded"].includes(order.paymentStatus) &&
              order.orderStatus !== "Cancelled";
            const hasDeliveryPartner = Boolean(
              order.deliveryAssignment?.partnerName
            );
            const hasRefund =
              order.refund?.status && order.refund.status !== "None";
            const isBusy = busyOrderId === order._id;

            return (
              <div
                key={order._id}
                className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 hover:shadow-lg hover:border-indigo-200 transition"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-stone-100">
                  <div className="space-y-0.5">
                    <Link
                      to={`/orders/${order._id}`}
                      className="text-xs font-bold text-slate-600 hover:text-indigo-600 uppercase tracking-wider cursor-pointer"
                    >
                      Order #{order._id.slice(-8).toUpperCase()}
                    </Link>
                    <p className="text-xs text-slate-500">
                      Placed on{" "}
                      {new Date(order.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                      {order.estimatedDeliveryDate &&
                        !["Cancelled", "Delivered", "Refunded"].includes(
                          order.orderStatus
                        ) && (
                          <span className="ml-2 text-emerald-700 font-semibold">
                            • ETA{" "}
                            {new Date(
                              order.estimatedDeliveryDate
                            ).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                            })}
                          </span>
                        )}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={order.orderStatus} type="order" />
                    <StatusBadge status={order.paymentStatus} type="payment" />
                    {hasRefund && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                        Refund:
                        <StatusBadge status={order.refund.status} type="refund" />
                      </span>
                    )}
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-stone-100 text-slate-700">
                      {order.paymentMethod}
                    </span>
                  </div>
                </div>

                <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-3 overflow-x-auto">
                      {order.items?.slice(0, 4).map((item, idx) => {
                        const img = getProductImage(item.product);
                        return (
                          <div
                            key={item._id || idx}
                            className="w-12 h-12 rounded-xl bg-stone-100 overflow-hidden shrink-0 flex items-center justify-center border border-stone-200/60"
                          >
                            {img ? (
                              <img
                                src={img}
                                alt={item.product?.name || "Item"}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Package className="w-5 h-5 text-stone-400" />
                            )}
                          </div>
                        );
                      })}
                      <span className="text-xs font-medium text-slate-600 shrink-0">
                        {order.items?.length || 0}{" "}
                        {order.items?.length === 1 ? "item" : "items"}
                      </span>
                    </div>

                    {hasDeliveryPartner && (
                      <div className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                        <Truck className="w-3.5 h-3.5 text-indigo-600" />
                        <span>
                          {t("orders.deliveryPartner")}:{" "}
                          <strong className="text-slate-800">
                            {order.deliveryAssignment.partnerName}
                          </strong>
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3">
                    <div className="text-left sm:text-right mr-2">
                      <p className="text-xs text-slate-500">Total</p>
                      <p className="text-lg font-extrabold text-slate-900">
                        {formatCurrency(order.finalAmount)}
                      </p>
                    </div>

                    {canPayOnline && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handlePayNow(order)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-50 transition cursor-pointer"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        {t("orders.payNow")}
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleBuyAgain(order._id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-slate-700 text-xs font-semibold disabled:opacity-50 transition cursor-pointer"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      {t("orders.buyAgain")}
                    </button>

                    <Link
                      to={`/orders/${order._id}`}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-semibold transition cursor-pointer"
                    >
                      {t("orders.trackOrder")}
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
