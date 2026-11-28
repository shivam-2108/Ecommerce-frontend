import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Download,
  CreditCard,
  XCircle,
  MapPin,
  Package,
  Truck,
  Phone,
  RotateCcw,
  RotateCw,
  Calendar,
} from "lucide-react";
import API, {
  formatCurrency,
  getErrorMessage,
  getProductImage,
} from "../services/api";
import {
  downloadOrderInvoice,
  initiateRazorpayPayment,
} from "../services/razorpay";
import { useAuth } from "../hooks/useAuth";
import { useCart } from "../hooks/useCart";
import { useLanguage } from "../hooks/useLanguage";
import { useToast } from "../hooks/useToast";
import StatusBadge from "../components/StatusBadge";
import OrderTimeline from "../components/OrderTimeline";
import Modal from "../components/Modal";
import { PageSpinner } from "../components/SkeletonLoader";

const CANCELLABLE_STATUSES = [
  "Pending",
  "Confirmed",
  "Order Placed",
  "Order Confirmed",
  "Processing",
  "Packed",
  "Payment Failed",
];

const REFUND_REASONS = [
  "Defective or damaged item",
  "Wrong item delivered",
  "Product not as described",
  "Missing parts or accessories",
  "Changed mind / no longer needed",
];

export default function OrderDetails() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { fetchCart } = useCart();
  const { t } = useLanguage();
  const { toast } = useToast();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [paying, setPaying] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [reordering, setReordering] = useState(false);

  // Cancel Modal
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  // Refund Modal
  const [refundOpen, setRefundOpen] = useState(false);
  const [refundReason, setRefundReason] = useState(REFUND_REASONS[0]);
  const [refundDetails, setRefundDetails] = useState("");
  const [payoutDetails, setPayoutDetails] = useState("");
  const [requestingRefund, setRequestingRefund] = useState(false);

  const fetchOrder = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const { data } = await API.get(`/orders/${orderId}`);
      setOrder(data.order);
    } catch (err) {
      setError(getErrorMessage(err, "Order not found."));
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  const handleCancelOrder = async (e) => {
    e.preventDefault();
    try {
      setCancelling(true);
      const { data } = await API.patch(`/orders/${orderId}/cancel`, {
        reason: cancelReason.trim() || undefined,
      });
      if (data.order) {
        setOrder((prev) => ({
          ...data.order,
          items: prev?.items || data.order.items,
        }));
      } else {
        await fetchOrder();
      }
      setCancelOpen(false);
      setCancelReason("");
      toast.success(data.message || "Order cancelled successfully.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to cancel order."));
    } finally {
      setCancelling(false);
    }
  };

  const handleRequestRefund = async (e) => {
    e.preventDefault();
    if (!refundReason.trim()) {
      toast.error("Please select or enter a refund reason.");
      return;
    }
    const isOnlinePaid =
      order.paymentMethod === "Online" &&
      order.paymentStatus === "Paid" &&
      Boolean(order.razorpayPaymentId);

    if (!isOnlinePaid && !payoutDetails.trim()) {
      toast.error("Please provide UPI ID or bank account details for COD refund.");
      return;
    }

    try {
      setRequestingRefund(true);
      const { data } = await API.post(`/orders/${orderId}/refund`, {
        reason: refundReason.trim(),
        details: refundDetails.trim(),
        payoutDetails: payoutDetails.trim(),
      });
      if (data.order) {
        setOrder(data.order);
      } else {
        await fetchOrder();
      }
      setRefundOpen(false);
      setRefundDetails("");
      setPayoutDetails("");
      toast.success(data.message || "Refund request submitted successfully.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to submit refund request."));
    } finally {
      setRequestingRefund(false);
    }
  };

  const handleBuyAgain = async () => {
    try {
      setReordering(true);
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
      setReordering(false);
    }
  };

  const handleRetryPayment = async () => {
    if (!order) return;
    setPaying(true);
    await initiateRazorpayPayment({
      orderId: order._id,
      customer: {
        name: order.shippingAddress?.fullName || user?.name,
        email: user?.email,
        phone: order.shippingAddress?.phone || user?.phone,
      },
      onSuccess: async () => {
        toast.success("Payment verified successfully!");
        await fetchOrder();
        setPaying(false);
      },
      onFailure: (msg) => {
        toast.error(msg);
        fetchOrder();
        setPaying(false);
      },
      onDismiss: () => {
        setPaying(false);
      },
    });
  };

  const handleInvoice = async () => {
    try {
      setDownloading(true);
      await downloadOrderInvoice(order._id);
      toast.success("Invoice downloaded.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not download invoice."));
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return <PageSpinner label={t("common.loading")} />;
  }

  if (error || !order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">Order Not Found</h1>
        <p className="text-sm text-slate-500">{error}</p>
        <Link
          to="/orders"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Orders
        </Link>
      </div>
    );
  }

  const canCancel = CANCELLABLE_STATUSES.includes(order.orderStatus);
  const canPayOnline =
    order.paymentMethod === "Online" &&
    !["Paid", "Refunded"].includes(order.paymentStatus) &&
    order.orderStatus !== "Cancelled";
  const canRequestRefund =
    order.orderStatus === "Delivered" &&
    (!order.refund || order.refund.status === "None");
  const isOnlinePaid =
    order.paymentMethod === "Online" &&
    order.paymentStatus === "Paid" &&
    Boolean(order.razorpayPaymentId);

  const deliveryAssignment = order.deliveryAssignment;
  const hasPartner = Boolean(deliveryAssignment?.partnerName);
  const hasRefundInfo = order.refund?.status && order.refund.status !== "None";

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header & Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/orders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {t("orders.title")}
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Order #{order._id.slice(-8).toUpperCase()}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Placed on{" "}
            {new Date(order.createdAt).toLocaleString("en-IN", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={reordering}
            onClick={handleBuyAgain}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-slate-800 hover:bg-stone-50 transition cursor-pointer"
          >
            <RotateCw className="w-4 h-4" />
            {reordering ? t("common.processing") : t("orders.buyAgain")}
          </button>

          <button
            type="button"
            disabled={downloading}
            onClick={handleInvoice}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-slate-800 hover:bg-stone-50 transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {downloading ? t("common.processing") : t("orders.downloadInvoice")}
          </button>

          {canPayOnline && (
            <button
              type="button"
              disabled={paying}
              onClick={handleRetryPayment}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition cursor-pointer"
            >
              <CreditCard className="w-4 h-4" />
              {paying ? t("common.processing") : t("orders.payNow")}
            </button>
          )}

          {canRequestRefund && (
            <button
              type="button"
              onClick={() => setRefundOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 text-xs font-semibold hover:bg-amber-100 transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              {t("orders.requestRefund")}
            </button>
          )}

          {canCancel && (
            <button
              type="button"
              onClick={() => setCancelOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100 transition cursor-pointer"
            >
              <XCircle className="w-4 h-4" />
              {t("orders.cancelOrder")}
            </button>
          )}
        </div>
      </div>

      {/* Status Header + Real-Time OrderTimeline */}
      <div className="bg-white rounded-3xl border border-stone-200/80 p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-stone-100">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {t("orders.trackingTimeline")}:
              </span>
              <StatusBadge status={order.orderStatus} type="order" />
            </div>
            {order.estimatedDeliveryDate &&
              !["Cancelled", "Delivered", "Refunded"].includes(
                order.orderStatus
              ) && (
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                  <Calendar className="w-3.5 h-3.5" />
                  ETA:{" "}
                  {new Date(order.estimatedDeliveryDate).toLocaleDateString(
                    "en-IN",
                    { weekday: "short", day: "numeric", month: "short" }
                  )}
                </div>
              )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Payment ({order.paymentMethod}):
            </span>
            <StatusBadge status={order.paymentStatus} type="payment" />
          </div>
        </div>

        <OrderTimeline order={order} />
      </div>

      {/* Refund Status Card */}
      {hasRefundInfo && (
        <div className="bg-white rounded-3xl border border-stone-200/80 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-slate-900 font-extrabold text-base">
              <RotateCcw className="w-4 h-4 text-purple-600" />
              <h2>Return &amp; Refund Details</h2>
            </div>
            <StatusBadge status={order.refund.status} type="refund" />
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/70">
              <p className="text-slate-500 font-medium">Refund Amount</p>
              <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                {formatCurrency(order.refund.amount || order.finalAmount)}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/70">
              <p className="text-slate-500 font-medium">Refund Method</p>
              <p className="text-sm font-bold text-slate-900 mt-0.5">
                {order.refund.method || "Pending"}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/70">
              <p className="text-slate-500 font-medium">Reason</p>
              <p className="text-sm font-semibold text-slate-900 mt-0.5">
                {order.refund.reason || "—"}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/70">
              <p className="text-slate-500 font-medium">Reference ID</p>
              <p className="text-xs font-bold text-slate-900 mt-0.5 break-all">
                {order.refund.razorpayRefundId ||
                  order.refund.transactionRef ||
                  "Pending"}
              </p>
            </div>
          </div>

          {(order.refund.details ||
            order.refund.payoutDetails ||
            order.refund.adminNote) && (
            <div className="text-xs text-slate-600 space-y-1 pt-2 border-t border-stone-100">
              {order.refund.details && (
                <p>
                  <strong className="text-slate-800">Customer Note:</strong>{" "}
                  {order.refund.details}
                </p>
              )}
              {order.refund.payoutDetails && (
                <p>
                  <strong className="text-slate-800">Payout Account:</strong>{" "}
                  {order.refund.payoutDetails}
                </p>
              )}
              {order.refund.adminNote && (
                <p>
                  <strong className="text-slate-800">Admin Note:</strong>{" "}
                  {order.refund.adminNote}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      <div className="grid md:grid-cols-12 gap-6 items-start">
        {/* Items */}
        <div className="md:col-span-7 bg-white rounded-3xl border border-stone-200/80 p-6 space-y-4">
          <h2 className="text-base font-extrabold text-slate-900">
            Items Ordered
          </h2>
          <div className="divide-y divide-stone-100">
            {order.items?.map((item, idx) => {
              const prod = item.product;
              const img = getProductImage(prod);
              return (
                <div
                  key={item._id || idx}
                  className="py-4 flex items-center gap-4"
                >
                  <div className="w-16 h-16 rounded-xl bg-stone-100 overflow-hidden shrink-0 flex items-center justify-center">
                    {img ? (
                      <img
                        src={img}
                        alt={prod?.name || "Product"}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Package className="w-6 h-6 text-stone-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    {prod?._id ? (
                      <Link
                        to={`/products/${prod._id}`}
                        className="text-sm font-bold text-slate-900 hover:text-indigo-600 truncate block cursor-pointer"
                      >
                        {prod.name}
                      </Link>
                    ) : (
                      <p className="text-sm font-bold text-slate-900">
                        Product
                      </p>
                    )}
                    <p className="text-xs text-slate-500 mt-0.5">
                      Qty: {item.quantity} × {formatCurrency(item.price)}
                      {item.originalPrice > item.price && (
                        <span className="ml-1.5 text-slate-400 line-through">
                          {formatCurrency(item.originalPrice)}
                        </span>
                      )}
                    </p>
                  </div>
                  <p className="text-sm font-extrabold text-slate-900">
                    {formatCurrency(item.price * item.quantity)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Delivery Partner + Shipping + Payment Summary */}
        <div className="md:col-span-5 space-y-6">
          {/* Delivery Partner Assignment */}
          <div className="bg-white rounded-3xl border border-stone-200/80 p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-slate-900 font-extrabold text-base">
                <Truck className="w-4 h-4 text-indigo-600" />
                <h2>{t("orders.deliveryPartner")}</h2>
              </div>
              <StatusBadge
                status={deliveryAssignment?.deliveryStatus || "Unassigned"}
                type="delivery"
              />
            </div>

            {hasPartner ? (
              <div className="space-y-2.5 text-sm text-slate-600">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-900">
                      {deliveryAssignment.partnerName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {deliveryAssignment.partnerPhone}
                    </p>
                  </div>
                  {deliveryAssignment.partnerPhone && (
                    <a
                      href={`tel:${deliveryAssignment.partnerPhone}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-bold transition cursor-pointer"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      {t("orders.callPartner")}
                    </a>
                  )}
                </div>
                {deliveryAssignment.trackingNumber && (
                  <p className="text-xs text-slate-600">
                    Tracking #:{" "}
                    <span className="font-mono font-bold text-slate-900">
                      {deliveryAssignment.trackingNumber}
                    </span>
                  </p>
                )}
                {deliveryAssignment.deliveryNotes && (
                  <p className="text-xs text-slate-500 bg-stone-50 rounded-xl p-2.5 border border-stone-200/70">
                    {deliveryAssignment.deliveryNotes}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Delivery partner will be assigned once your order is packed for dispatch.
              </p>
            )}
          </div>

          {/* Shipping Address */}
          <div className="bg-white rounded-3xl border border-stone-200/80 p-6 space-y-3">
            <div className="flex items-center gap-2 text-slate-900 font-extrabold text-base">
              <MapPin className="w-4 h-4 text-indigo-600" />
              <h2>Shipping Address</h2>
            </div>
            <div className="text-sm text-slate-600 space-y-1">
              <p className="font-bold text-slate-900">
                {order.shippingAddress?.fullName}
              </p>
              <p>{order.shippingAddress?.address}</p>
              <p>
                {order.shippingAddress?.city}, {order.shippingAddress?.state}{" "}
                {order.shippingAddress?.postalCode}
              </p>
              <p>{order.shippingAddress?.country}</p>
              <p className="pt-1 text-xs font-medium text-slate-500">
                Phone: {order.shippingAddress?.phone}
              </p>
            </div>
          </div>

          {/* Payment Summary */}
          <div className="bg-white rounded-3xl border border-stone-200/80 p-6 space-y-3 text-sm">
            <h2 className="text-base font-extrabold text-slate-900">
              Payment Summary
            </h2>
            <div className="flex justify-between text-slate-600">
              <span>{t("common.subtotal")}</span>
              <span className="font-semibold text-slate-900">
                {formatCurrency(order.totalAmount)}
              </span>
            </div>
            {order.productDiscountSavings > 0 && (
              <div className="flex justify-between text-emerald-600 font-semibold">
                <span>{t("common.discountSavings")}</span>
                <span>-{formatCurrency(order.productDiscountSavings)}</span>
              </div>
            )}
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-600 font-semibold">
                <span>
                  {t("common.couponDiscount")}{" "}
                  {order.couponCode ? `(${order.couponCode})` : ""}
                </span>
                <span>-{formatCurrency(order.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>{t("common.deliveryCharge")}</span>
              {(order.deliveryCharge || 0) === 0 ? (
                <span className="font-bold text-emerald-600">
                  {t("common.free")}
                </span>
              ) : (
                <span className="font-semibold text-slate-900">
                  {formatCurrency(order.deliveryCharge)}
                </span>
              )}
            </div>
            <div className="flex justify-between pt-3 border-t border-stone-100 text-base font-extrabold text-slate-900">
              <span>{t("common.totalPayable")}</span>
              <span className="text-lg">
                {formatCurrency(order.finalAmount)}
              </span>
            </div>
            {order.razorpayPaymentId && (
              <p className="text-[11px] text-slate-400 pt-1 break-all">
                Razorpay Payment ID: {order.razorpayPaymentId}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Cancel Order Modal */}
      <Modal
        isOpen={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title={t("orders.cancelOrder")}
      >
        <form onSubmit={handleCancelOrder} className="space-y-4">
          <p className="text-xs text-slate-600">
            Are you sure you want to cancel this order? Stock will be restored
            {isOnlinePaid
              ? " and a Razorpay refund request will be automatically queued."
              : "."}
          </p>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Cancellation Reason (optional)
            </label>
            <textarea
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Tell us why you are cancelling..."
              className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCancelOpen(false)}
              className="px-4 py-2 rounded-xl border border-stone-200 text-sm font-semibold text-slate-700 cursor-pointer"
            >
              {t("common.close")}
            </button>
            <button
              type="submit"
              disabled={cancelling}
              className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
            >
              {cancelling ? t("common.processing") : t("orders.cancelOrder")}
            </button>
          </div>
        </form>
      </Modal>

      {/* Request Refund Modal */}
      <Modal
        isOpen={refundOpen}
        onClose={() => setRefundOpen(false)}
        title={t("orders.requestRefund")}
      >
        <form onSubmit={handleRequestRefund} className="space-y-4">
          <p className="text-xs text-slate-600">
            Refund amount:{" "}
            <strong className="text-slate-900">
              {formatCurrency(order.finalAmount)}
            </strong>{" "}
            via{" "}
            <strong className="text-slate-900">
              {isOnlinePaid ? "Original Razorpay Payment" : "Manual / UPI Payout"}
            </strong>
          </p>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Reason *
            </label>
            <select
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl"
            >
              {REFUND_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Additional Details
            </label>
            <textarea
              rows={3}
              value={refundDetails}
              onChange={(e) => setRefundDetails(e.target.value)}
              placeholder="Describe the issue..."
              className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl"
            />
          </div>

          {!isOnlinePaid && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                UPI ID or Bank Account Details (for COD Refund) *
              </label>
              <input
                type="text"
                value={payoutDetails}
                onChange={(e) => setPayoutDetails(e.target.value)}
                placeholder="e.g. yourname@upi or A/C + IFSC"
                required
                className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl"
              />
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRefundOpen(false)}
              className="px-4 py-2 rounded-xl border border-stone-200 text-sm font-semibold text-slate-700 cursor-pointer"
            >
              {t("common.cancel")}
            </button>
            <button
              type="submit"
              disabled={requestingRefund}
              className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
            >
              {requestingRefund
                ? t("common.processing")
                : t("orders.requestRefund")}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
