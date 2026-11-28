import {
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";

const STANDARD_FLOW = [
  "Order Placed",
  "Order Confirmed",
  "Processing",
  "Packed",
  "Shipped",
  "Out for Delivery",
  "Delivered",
];

const LEGACY_STATUS_ALIAS = {
  Pending: "Order Placed",
  Confirmed: "Order Confirmed",
};

const RETURN_FLOW = [
  "Return Requested",
  "Return Approved",
  "Refund Processing",
  "Refunded",
];

function normalizeStatus(status) {
  return LEGACY_STATUS_ALIAS[status] || status;
}

export default function OrderTimeline({ order }) {
  if (!order) return null;

  const currentNormalized = normalizeStatus(order.orderStatus);
  const history = Array.isArray(order.statusHistory) ? order.statusHistory : [];

  const getEventForStep = (stepName) => {
    const matches = history.filter(
      (h) => normalizeStatus(h.status) === stepName
    );
    return matches.length > 0 ? matches[matches.length - 1] : null;
  };

  const isTerminalError =
    currentNormalized === "Cancelled" || currentNormalized === "Payment Failed";
  const isReturnState = RETURN_FLOW.includes(currentNormalized);

  const currentFlowIdx = STANDARD_FLOW.indexOf(currentNormalized);

  return (
    <div className="space-y-6">
      {/* Horizontal / Vertical Standard Progression */}
      <div className="grid grid-cols-1 sm:grid-cols-7 gap-3">
        {STANDARD_FLOW.map((step, idx) => {
          const event = getEventForStep(step);
          const completed =
            !isTerminalError &&
            (isReturnState ||
              (currentFlowIdx >= 0 && idx < currentFlowIdx) ||
              (currentFlowIdx >= 0 && idx === currentFlowIdx && step === "Delivered") ||
              Boolean(event && idx <= currentFlowIdx));
          const isCurrent = !isTerminalError && !isReturnState && idx === currentFlowIdx;

          return (
            <div
              key={step}
              className={`rounded-2xl border p-3 transition ${
                isCurrent
                  ? "border-indigo-600 bg-indigo-50/70 shadow-xs"
                  : completed
                    ? "border-emerald-200 bg-emerald-50/50"
                    : "border-stone-200 bg-stone-50/60"
              }`}
            >
              <div className="flex items-center gap-2">
                {completed || isCurrent ? (
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${
                      isCurrent ? "text-indigo-600" : "text-emerald-600"
                    }`}
                  />
                ) : (
                  <Clock className="w-4 h-4 shrink-0 text-stone-400" />
                )}
                <span
                  className={`text-xs font-bold leading-tight ${
                    isCurrent
                      ? "text-indigo-900"
                      : completed
                        ? "text-slate-900"
                        : "text-slate-400"
                  }`}
                >
                  {step}
                </span>
              </div>

              {event?.timestamp && (
                <p className="text-[10px] text-slate-500 mt-1.5">
                  {new Date(event.timestamp).toLocaleString("en-IN", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              )}
              {event?.note && (
                <p className="text-[11px] text-slate-600 mt-1 line-clamp-2">
                  {event.note}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Special Branch Alert (Cancelled / Payment Failed / Return & Refund) */}
      {currentNormalized === "Cancelled" && (
        <div className="flex items-start gap-3 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Order Cancelled</p>
            <p className="text-xs text-rose-700 mt-0.5">
              {order.cancellationReason || "This order was cancelled."}
            </p>
          </div>
        </div>
      )}

      {currentNormalized === "Payment Failed" && (
        <div className="flex items-start gap-3 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Payment Failed</p>
            <p className="text-xs text-rose-700 mt-0.5">
              Online payment was not completed. Click &ldquo;Pay Now&rdquo; to retry payment.
            </p>
          </div>
        </div>
      )}

      {isReturnState && (
        <div className="rounded-2xl border border-purple-200 bg-purple-50/50 p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-purple-900">
            <RotateCcw className="w-4 h-4 text-purple-600" />
            Return &amp; Refund Progress
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {RETURN_FLOW.map((step, idx) => {
              const rIdx = RETURN_FLOW.indexOf(currentNormalized);
              const active = idx === rIdx;
              const done = idx < rIdx || (idx === rIdx && step === "Refunded");
              return (
                <div
                  key={step}
                  className={`p-2.5 rounded-xl border text-xs font-semibold ${
                    active
                      ? "bg-white border-purple-500 text-purple-900"
                      : done
                        ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                        : "bg-white/60 border-stone-200 text-slate-400"
                  }`}
                >
                  {step}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Detailed Backend Activity Log */}
      {history.length > 0 && (
        <div className="pt-2 border-t border-stone-100">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            Tracking Updates
          </p>
          <ol className="relative border-l-2 border-stone-200 ml-2 space-y-4">
            {[...history].reverse().map((entry, idx) => (
              <li key={entry._id || idx} className="ml-5 relative">
                <span
                  className={`absolute -left-[27px] top-1 w-3 h-3 rounded-full border-2 border-white ${
                    idx === 0 ? "bg-indigo-600" : "bg-emerald-500"
                  }`}
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900">
                    {normalizeStatus(entry.status)}
                  </p>
                  <span className="text-[11px] text-slate-400">
                    {new Date(entry.timestamp).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </span>
                </div>
                {entry.note && (
                  <p className="text-xs text-slate-600 mt-0.5">{entry.note}</p>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
