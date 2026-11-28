import API, { getErrorMessage } from "./api";

export async function initiateRazorpayPayment({
  orderId,
  customer,
  onSuccess,
  onFailure,
  onDismiss,
}) {
  if (!window.Razorpay) {
    const msg = "Razorpay SDK failed to load. Please refresh and try again.";
    onFailure?.(msg);
    return;
  }

  try {
    const { data } = await API.post("/payments/create-order", { orderId });
    const paymentOrder = data.paymentOrder;
    const keyId = import.meta.env.VITE_RAZORPAY_KEY_ID || data.keyId;

    if (!keyId) {
      const msg = "Razorpay key is not configured in environment.";
      onFailure?.(msg);
      return;
    }

    const options = {
      key: keyId,
      amount: paymentOrder.amount,
      currency: paymentOrder.currency || "INR",
      name: "ShopEase",
      description: `Order #${orderId.slice(-8).toUpperCase()}`,
      order_id: paymentOrder.id,
      prefill: {
        name: customer?.name || "",
        email: customer?.email || "",
        contact: customer?.phone || "",
      },
      theme: {
        color: "#0f172a",
      },
      handler: async (response) => {
        try {
          const verifyRes = await API.post("/payments/verify", {
            orderId,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
          onSuccess?.(verifyRes.data);
        } catch (verifyErr) {
          onFailure?.(
            getErrorMessage(verifyErr, "Payment verification failed.")
          );
        }
      },
      modal: {
        ondismiss: () => {
          onDismiss?.();
        },
      },
    };

    const rzp = new window.Razorpay(options);
    rzp.on("payment.failed", async (resp) => {
      const description = resp?.error?.description || "Payment failed.";
      try {
        await API.post("/payments/failure", {
          orderId,
          razorpay_payment_id: resp?.error?.metadata?.payment_id,
          reason: description,
        });
      } catch {
        // Ignore logging failure silently so user still gets error callback
      }
      onFailure?.(description);
    });
    rzp.open();
  } catch (err) {
    onFailure?.(getErrorMessage(err, "Unable to initiate Razorpay payment."));
  }
}

export async function downloadOrderInvoice(orderId) {
  const response = await API.get(`/invoices/${orderId}`, {
    responseType: "blob",
  });
  const blob = new Blob([response.data], { type: "application/pdf" });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `invoice-${orderId}.pdf`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
