const ORDER_BADGE_MAP = {
  Pending: "bg-amber-50 text-amber-700 border-amber-200",
  "Order Placed": "bg-amber-50 text-amber-700 border-amber-200",
  Confirmed: "bg-sky-50 text-sky-700 border-sky-200",
  "Order Confirmed": "bg-sky-50 text-sky-700 border-sky-200",
  Processing: "bg-blue-50 text-blue-700 border-blue-200",
  Packed: "bg-violet-50 text-violet-700 border-violet-200",
  Shipped: "bg-indigo-50 text-indigo-700 border-indigo-200",
  "Out for Delivery": "bg-cyan-50 text-cyan-700 border-cyan-200",
  Delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Cancelled: "bg-rose-50 text-rose-700 border-rose-200",
  "Payment Failed": "bg-rose-50 text-rose-700 border-rose-200",
  "Return Requested": "bg-orange-50 text-orange-700 border-orange-200",
  "Return Approved": "bg-amber-50 text-amber-700 border-amber-200",
  "Refund Processing": "bg-purple-50 text-purple-700 border-purple-200",
  Refunded: "bg-slate-100 text-slate-700 border-slate-200",
};

const PAYMENT_BADGE_MAP = {
  Pending: "bg-amber-50 text-amber-700 border-amber-200",
  Paid: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Failed: "bg-rose-50 text-rose-700 border-rose-200",
  Refunded: "bg-slate-100 text-slate-700 border-slate-200",
};

const DELIVERY_BADGE_MAP = {
  Unassigned: "bg-stone-100 text-stone-600 border-stone-200",
  Assigned: "bg-sky-50 text-sky-700 border-sky-200",
  "Picked Up": "bg-blue-50 text-blue-700 border-blue-200",
  "In Transit": "bg-indigo-50 text-indigo-700 border-indigo-200",
  "Out for Delivery": "bg-cyan-50 text-cyan-700 border-cyan-200",
  Delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
  "Failed Attempt": "bg-rose-50 text-rose-700 border-rose-200",
};

const REFUND_BADGE_MAP = {
  None: "bg-stone-100 text-stone-600 border-stone-200",
  Requested: "bg-orange-50 text-orange-700 border-orange-200",
  Approved: "bg-sky-50 text-sky-700 border-sky-200",
  Rejected: "bg-rose-50 text-rose-700 border-rose-200",
  Processing: "bg-purple-50 text-purple-700 border-purple-200",
  Completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

export default function StatusBadge({ status, type = "order" }) {
  const map =
    type === "payment"
      ? PAYMENT_BADGE_MAP
      : type === "delivery"
        ? DELIVERY_BADGE_MAP
        : type === "refund"
          ? REFUND_BADGE_MAP
          : ORDER_BADGE_MAP;
  const classes = map[status] || "bg-stone-100 text-slate-700 border-stone-200";

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${classes}`}
    >
      {status || "Unknown"}
    </span>
  );
}
