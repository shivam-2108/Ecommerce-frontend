import { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Truck,
  RotateCcw,
  RefreshCw,
} from "lucide-react";
import API, { formatCurrency, getErrorMessage } from "../../services/api";
import { useToast } from "../../hooks/useToast";
import StatusBadge from "../StatusBadge";
import Modal from "../Modal";

const ORDER_STATUSES = [
  "Order Placed",
  "Order Confirmed",
  "Processing",
  "Packed",
  "Shipped",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
  "Payment Failed",
  "Return Requested",
  "Return Approved",
  "Refund Processing",
  "Refunded",
];

const DELIVERY_STATUSES = [
  "Unassigned",
  "Assigned",
  "Picked Up",
  "In Transit",
  "Out for Delivery",
  "Delivered",
  "Failed Attempt",
];

const PAYMENT_STATUSES = ["Pending", "Paid", "Failed", "Refunded"];

export default function AdminOrders({ onStatsChange }) {
  const { toast } = useToast();
  const [orders, setOrders] = useState([]);
  const [partners, setPartners] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalOrders, setTotalOrders] = useState(0);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  // Manage Order Modal
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [statusForm, setStatusForm] = useState({
    orderStatus: "Order Placed",
    note: "",
    estimatedDeliveryDate: "",
  });
  const [deliveryForm, setDeliveryForm] = useState({
    partnerId: "",
    partnerName: "",
    partnerPhone: "",
    deliveryStatus: "Assigned",
    trackingNumber: "",
    deliveryNotes: "",
    estimatedDeliveryDate: "",
  });
  const [refundForm, setRefundForm] = useState({
    adminNote: "",
    transactionRef: "",
  });
  const [savingModal, setSavingModal] = useState(false);

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await API.get("/orders/admin/all", {
        params: {
          page,
          limit: 8,
          status: statusFilter || undefined,
        },
      });
      setOrders(data.orders || []);
      setTotalPages(data.totalPages || 1);
      setTotalOrders(data.totalOrders || 0);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load admin orders."));
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, toast]);

  const fetchPartners = useCallback(async () => {
    try {
      const { data } = await API.get("/admin/delivery-partners");
      setPartners((data.partners || []).filter((p) => p.isActive !== false));
    } catch {
      // Non-blocking
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    fetchPartners();
  }, [fetchPartners]);

  const syncOrderInList = (updatedOrder) => {
    setOrders((prev) =>
      prev.map((o) =>
        o._id === updatedOrder._id
          ? {
              ...updatedOrder,
              user: o.user,
              items: o.items,
            }
          : o
      )
    );
    setSelectedOrder((prev) =>
      prev && prev._id === updatedOrder._id
        ? { ...updatedOrder, user: prev.user, items: prev.items }
        : prev
    );
  };

  const openManageModal = (order) => {
    setSelectedOrder(order);
    const etaStr = order.estimatedDeliveryDate
      ? new Date(order.estimatedDeliveryDate).toISOString().slice(0, 10)
      : "";
    setStatusForm({
      orderStatus: order.orderStatus || "Order Placed",
      note: "",
      estimatedDeliveryDate: etaStr,
    });
    setDeliveryForm({
      partnerId: order.deliveryAssignment?.partner || "",
      partnerName: order.deliveryAssignment?.partnerName || "",
      partnerPhone: order.deliveryAssignment?.partnerPhone || "",
      deliveryStatus:
        order.deliveryAssignment?.deliveryStatus &&
        order.deliveryAssignment.deliveryStatus !== "Unassigned"
          ? order.deliveryAssignment.deliveryStatus
          : "Assigned",
      trackingNumber: order.deliveryAssignment?.trackingNumber || "",
      deliveryNotes: order.deliveryAssignment?.deliveryNotes || "",
      estimatedDeliveryDate: etaStr,
    });
    setRefundForm({
      adminNote: order.refund?.adminNote || "",
      transactionRef: order.refund?.transactionRef || "",
    });
  };

  const handlePartnerSelect = (partnerId) => {
    const found = partners.find((p) => p._id === partnerId);
    setDeliveryForm((prev) => ({
      ...prev,
      partnerId,
      partnerName: found ? found.name : prev.partnerName,
      partnerPhone: found ? found.phone : prev.partnerPhone,
    }));
  };

  const handleQuickOrderStatus = async (orderId, orderStatus) => {
    try {
      setUpdatingId(orderId);
      const { data } = await API.patch(`/orders/admin/${orderId}/status`, {
        orderStatus,
      });
      syncOrderInList(data.order);
      toast.success("Order status updated.");
      onStatsChange?.();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update order status."));
    } finally {
      setUpdatingId(null);
    }
  };

  const handlePaymentStatus = async (orderId, paymentStatus) => {
    try {
      setUpdatingId(orderId);
      const { data } = await API.patch(`/orders/admin/${orderId}/payment`, {
        paymentStatus,
      });
      syncOrderInList(data.order);
      toast.success("Payment status updated.");
      onStatsChange?.();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update payment status."));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSaveStatusUpdate = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    try {
      setSavingModal(true);
      const { data } = await API.patch(
        `/orders/admin/${selectedOrder._id}/status`,
        {
          orderStatus: statusForm.orderStatus,
          note: statusForm.note.trim() || undefined,
          estimatedDeliveryDate: statusForm.estimatedDeliveryDate || undefined,
        }
      );
      syncOrderInList(data.order);
      toast.success("Order status & timeline updated.");
      onStatsChange?.();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update order status."));
    } finally {
      setSavingModal(false);
    }
  };

  const handleSaveDelivery = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    try {
      setSavingModal(true);
      const { data } = await API.patch(
        `/orders/admin/${selectedOrder._id}/delivery`,
        {
          partnerId: deliveryForm.partnerId || undefined,
          partnerName: deliveryForm.partnerName.trim(),
          partnerPhone: deliveryForm.partnerPhone.trim(),
          deliveryStatus: deliveryForm.deliveryStatus,
          trackingNumber: deliveryForm.trackingNumber.trim(),
          deliveryNotes: deliveryForm.deliveryNotes.trim(),
          estimatedDeliveryDate:
            deliveryForm.estimatedDeliveryDate || undefined,
        }
      );
      syncOrderInList(data.order);
      toast.success("Delivery assignment updated.");
      onStatsChange?.();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to assign delivery partner."));
    } finally {
      setSavingModal(false);
    }
  };

  const handleRefundAction = async (action) => {
    if (!selectedOrder) return;
    try {
      setSavingModal(true);
      const { data } = await API.patch(
        `/orders/admin/${selectedOrder._id}/refund`,
        {
          action,
          adminNote: refundForm.adminNote.trim(),
          transactionRef: refundForm.transactionRef.trim(),
        }
      );
      syncOrderInList(data.order);
      toast.success(data.message || "Refund updated.");
      onStatsChange?.();
    } catch (err) {
      toast.error(getErrorMessage(err, "Refund action failed."));
    } finally {
      setSavingModal(false);
    }
  };

  const handleSyncRazorpayRefund = async () => {
    if (!selectedOrder) return;
    try {
      setSavingModal(true);
      const { data } = await API.post(
        `/orders/admin/${selectedOrder._id}/refund/sync`
      );
      syncOrderInList(data.order);
      toast.success(data.message || "Razorpay refund status synced.");
      onStatsChange?.();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to sync Razorpay refund."));
    } finally {
      setSavingModal(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setStatusFilter("");
              setPage(1);
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
              !statusFilter
                ? "bg-slate-900 text-white"
                : "bg-white border border-stone-200 text-slate-600 hover:bg-stone-50"
            }`}
          >
            All ({totalOrders})
          </button>
          <button
            type="button"
            onClick={() => {
              setStatusFilter("refundRequested");
              setPage(1);
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
              statusFilter === "refundRequested"
                ? "bg-amber-600 text-white"
                : "bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100"
            }`}
          >
            Refund Requests
          </button>
          {[
            "Order Placed",
            "Order Confirmed",
            "Packed",
            "Shipped",
            "Out for Delivery",
            "Delivered",
            "Cancelled",
          ].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setStatusFilter(s);
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                statusFilter === s
                  ? "bg-slate-900 text-white"
                  : "bg-white border border-stone-200 text-slate-600 hover:bg-stone-50"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-50 border-b border-stone-200 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Order</th>
                <th className="px-5 py-3.5">Customer</th>
                <th className="px-5 py-3.5">Amount</th>
                <th className="px-5 py-3.5">Payment</th>
                <th className="px-5 py-3.5">Order &amp; Delivery</th>
                <th className="px-5 py-3.5 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                    Loading orders...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                    No orders match this filter.
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr key={order._id} className="hover:bg-stone-50/60">
                    <td className="px-5 py-4">
                      <p className="font-bold text-slate-900">
                        #{order._id.slice(-8).toUpperCase()}
                      </p>
                      <p className="text-xs text-slate-400">
                        {new Date(order.createdAt).toLocaleDateString("en-IN")} •{" "}
                        {order.items?.length || 0} items
                      </p>
                      {order.refund?.status && order.refund.status !== "None" && (
                        <div className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
                          <span>Refund:</span>
                          <StatusBadge
                            status={order.refund.status}
                            type="refund"
                          />
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">
                        {order.user?.name || order.shippingAddress?.fullName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {order.user?.email || order.shippingAddress?.phone}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-bold text-slate-900">
                        {formatCurrency(order.finalAmount)}
                      </p>
                      <p className="text-xs text-slate-400">
                        {order.paymentMethod}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <StatusBadge
                          status={order.paymentStatus}
                          type="payment"
                        />
                        <select
                          aria-label="Update payment status"
                          disabled={updatingId === order._id}
                          value={order.paymentStatus}
                          onChange={(e) =>
                            handlePaymentStatus(order._id, e.target.value)
                          }
                          className="text-xs bg-stone-50 border border-stone-200 rounded-lg px-2 py-1"
                        >
                          {PAYMENT_STATUSES.map((ps) => (
                            <option key={ps} value={ps}>
                              {ps}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="px-5 py-4 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={order.orderStatus} type="order" />
                        <select
                          aria-label="Update order status"
                          disabled={
                            updatingId === order._id ||
                            (order.orderStatus === "Cancelled" &&
                              !["Refund Processing", "Refunded"].includes(
                                order.orderStatus
                              ))
                          }
                          value={order.orderStatus}
                          onChange={(e) =>
                            handleQuickOrderStatus(order._id, e.target.value)
                          }
                          className="text-xs bg-stone-50 border border-stone-200 rounded-lg px-2 py-1 disabled:opacity-50"
                        >
                          {!ORDER_STATUSES.includes(order.orderStatus) && (
                            <option value={order.orderStatus}>
                              {order.orderStatus}
                            </option>
                          )}
                          {ORDER_STATUSES.map((os) => (
                            <option key={os} value={os}>
                              {os}
                            </option>
                          ))}
                        </select>
                      </div>
                      {order.deliveryAssignment?.partnerName && (
                        <p className="text-[11px] text-slate-500">
                          Partner:{" "}
                          <span className="font-semibold text-slate-700">
                            {order.deliveryAssignment.partnerName}
                          </span>{" "}
                          ({order.deliveryAssignment.deliveryStatus})
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => openManageModal(order)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-100 text-xs font-semibold text-slate-700 cursor-pointer"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        Manage
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" /> Prev
          </button>
          <span className="text-xs font-semibold text-slate-600 px-2">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Order Management Modal (Status + Delivery Partner + Refunds) */}
      <Modal
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={
          selectedOrder
            ? `Manage Order #${selectedOrder._id.slice(-8).toUpperCase()}`
            : "Manage Order"
        }
        maxWidth="max-w-2xl"
      >
        {selectedOrder && (
          <div className="space-y-6">
            {/* Section 1: Status & Timeline Note */}
            <form
              onSubmit={handleSaveStatusUpdate}
              className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-3"
            >
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                1. Order Status &amp; Timeline Update
              </h4>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Order Status
                  </label>
                  <select
                    value={statusForm.orderStatus}
                    onChange={(e) =>
                      setStatusForm({
                        ...statusForm,
                        orderStatus: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-xl"
                  >
                    {ORDER_STATUSES.map((os) => (
                      <option key={os} value={os}>
                        {os}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Estimated Delivery Date
                  </label>
                  <input
                    type="date"
                    value={statusForm.estimatedDeliveryDate}
                    onChange={(e) =>
                      setStatusForm({
                        ...statusForm,
                        estimatedDeliveryDate: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-xl"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Timeline Note (visible to customer)
                </label>
                <input
                  type="text"
                  value={statusForm.note}
                  onChange={(e) =>
                    setStatusForm({ ...statusForm, note: e.target.value })
                  }
                  placeholder="e.g. Dispatched from Delhi hub"
                  className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-xl"
                />
              </div>
              <button
                type="submit"
                disabled={savingModal}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                Update Status
              </button>
            </form>

            {/* Section 2: Delivery Partner Assignment */}
            <form
              onSubmit={handleSaveDelivery}
              className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-3"
            >
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                <Truck className="w-4 h-4 text-indigo-600" />
                <h4>2. Delivery Partner Assignment</h4>
              </div>

              {partners.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Select Saved Partner
                  </label>
                  <select
                    value={deliveryForm.partnerId}
                    onChange={(e) => handlePartnerSelect(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-xl"
                  >
                    <option value="">-- Enter manually or choose --</option>
                    {partners.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name} ({p.phone})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Partner Name *
                  </label>
                  <input
                    type="text"
                    value={deliveryForm.partnerName}
                    onChange={(e) =>
                      setDeliveryForm({
                        ...deliveryForm,
                        partnerName: e.target.value,
                      })
                    }
                    required
                    className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Partner Phone *
                  </label>
                  <input
                    type="tel"
                    value={deliveryForm.partnerPhone}
                    onChange={(e) =>
                      setDeliveryForm({
                        ...deliveryForm,
                        partnerPhone: e.target.value,
                      })
                    }
                    required
                    className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Delivery Status
                  </label>
                  <select
                    value={deliveryForm.deliveryStatus}
                    onChange={(e) =>
                      setDeliveryForm({
                        ...deliveryForm,
                        deliveryStatus: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-xl"
                  >
                    {DELIVERY_STATUSES.map((ds) => (
                      <option key={ds} value={ds}>
                        {ds}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Tracking Number
                  </label>
                  <input
                    type="text"
                    value={deliveryForm.trackingNumber}
                    onChange={(e) =>
                      setDeliveryForm({
                        ...deliveryForm,
                        trackingNumber: e.target.value,
                      })
                    }
                    placeholder="TRK123456"
                    className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Delivery Notes
                </label>
                <input
                  type="text"
                  value={deliveryForm.deliveryNotes}
                  onChange={(e) =>
                    setDeliveryForm({
                      ...deliveryForm,
                      deliveryNotes: e.target.value,
                    })
                  }
                  placeholder="Optional instructions"
                  className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-xl"
                />
              </div>

              <button
                type="submit"
                disabled={savingModal}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                Save Delivery Assignment
              </button>
            </form>

            {/* Section 3: Refund Processing */}
            {selectedOrder.refund?.status &&
              selectedOrder.refund.status !== "None" && (
                <div className="p-4 rounded-2xl bg-purple-50/50 border border-purple-200 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-purple-900">
                      <RotateCcw className="w-4 h-4 text-purple-600" />
                      <h4>3. Refund Management</h4>
                    </div>
                    <StatusBadge
                      status={selectedOrder.refund.status}
                      type="refund"
                    />
                  </div>

                  <div className="text-xs text-slate-700 space-y-1">
                    <p>
                      <strong>Method:</strong> {selectedOrder.refund.method} •{" "}
                      <strong>Amount:</strong>{" "}
                      {formatCurrency(
                        selectedOrder.refund.amount || selectedOrder.finalAmount
                      )}
                    </p>
                    <p>
                      <strong>Reason:</strong> {selectedOrder.refund.reason}
                    </p>
                    {selectedOrder.refund.details && (
                      <p>
                        <strong>Details:</strong> {selectedOrder.refund.details}
                      </p>
                    )}
                    {selectedOrder.refund.payoutDetails && (
                      <p>
                        <strong>Customer Payout Info:</strong>{" "}
                        {selectedOrder.refund.payoutDetails}
                      </p>
                    )}
                    {selectedOrder.refund.razorpayRefundId && (
                      <p>
                        <strong>Razorpay Refund ID:</strong>{" "}
                        {selectedOrder.refund.razorpayRefundId}
                      </p>
                    )}
                  </div>

                  {selectedOrder.refund.status !== "Completed" && (
                    <div className="space-y-3 pt-2 border-t border-purple-200/70">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Admin Note
                        </label>
                        <input
                          type="text"
                          value={refundForm.adminNote}
                          onChange={(e) =>
                            setRefundForm({
                              ...refundForm,
                              adminNote: e.target.value,
                            })
                          }
                          placeholder="Reason or note for customer"
                          className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-xl"
                        />
                      </div>

                      {selectedOrder.refund.method === "Manual/COD" &&
                        ["Approved", "Processing"].includes(
                          selectedOrder.refund.status
                        ) && (
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Payout Transaction Reference *
                            </label>
                            <input
                              type="text"
                              value={refundForm.transactionRef}
                              onChange={(e) =>
                                setRefundForm({
                                  ...refundForm,
                                  transactionRef: e.target.value,
                                })
                              }
                              placeholder="UPI / NEFT / IMPS Ref #"
                              className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-xl"
                            />
                          </div>
                        )}

                      <div className="flex flex-wrap gap-2">
                        {selectedOrder.refund.status === "Requested" && (
                          <>
                            <button
                              type="button"
                              disabled={savingModal}
                              onClick={() => handleRefundAction("approve")}
                              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                            >
                              {selectedOrder.paymentMethod === "Online" &&
                              selectedOrder.paymentStatus === "Paid"
                                ? "Approve & Trigger Razorpay Refund"
                                : "Approve COD Refund"}
                            </button>
                            <button
                              type="button"
                              disabled={savingModal}
                              onClick={() => handleRefundAction("reject")}
                              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                            >
                              Reject
                            </button>
                          </>
                        )}

                        {selectedOrder.refund.method === "Manual/COD" &&
                          ["Approved", "Processing"].includes(
                            selectedOrder.refund.status
                          ) && (
                            <button
                              type="button"
                              disabled={savingModal}
                              onClick={() =>
                                handleRefundAction("complete_manual")
                              }
                              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                            >
                              Mark Manual Payout Completed
                            </button>
                          )}

                        {selectedOrder.refund.status === "Processing" &&
                          selectedOrder.refund.razorpayRefundId && (
                            <button
                              type="button"
                              disabled={savingModal}
                              onClick={handleSyncRazorpayRefund}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-purple-300 bg-white text-purple-800 text-xs font-semibold hover:bg-purple-50 disabled:opacity-50 cursor-pointer"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              Sync Razorpay Refund Status
                            </button>
                          )}
                      </div>
                    </div>
                  )}
                </div>
              )}
          </div>
        )}
      </Modal>
    </div>
  );
}
