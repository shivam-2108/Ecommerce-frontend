import { useCallback, useEffect, useState } from "react";
import { Plus, Trash2, Ban, Tag } from "lucide-react";
import API, { formatCurrency, getErrorMessage } from "../../services/api";
import { useToast } from "../../hooks/useToast";
import Modal from "../Modal";

const EMPTY_COUPON = {
  code: "",
  discountType: "percentage",
  discountValue: "",
  minPurchase: "0",
  maxDiscount: "",
  expiryDate: "",
  usageLimit: "100",
};

export default function AdminCoupons() {
  const { toast } = useToast();
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_COUPON);
  const [saving, setSaving] = useState(false);

  const fetchCoupons = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await API.get("/coupons");
      setCoupons(data.coupons || []);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load coupons."));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchCoupons();
  }, [fetchCoupons]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await API.post("/coupons", {
        code: form.code.trim().toUpperCase(),
        discountType: form.discountType,
        discountValue: Number(form.discountValue),
        minPurchase: Number(form.minPurchase || 0),
        maxDiscount: form.maxDiscount ? Number(form.maxDiscount) : null,
        expiryDate: form.expiryDate,
        usageLimit: Number(form.usageLimit || 100),
      });
      toast.success("Coupon created successfully.");
      setModalOpen(false);
      setForm(EMPTY_COUPON);
      await fetchCoupons();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to create coupon."));
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (couponId) => {
    try {
      await API.patch(`/coupons/${couponId}/deactivate`);
      toast.success("Coupon deactivated.");
      await fetchCoupons();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to deactivate coupon."));
    }
  };

  const handleDelete = async (couponId) => {
    if (!window.confirm("Delete this coupon permanently?")) return;
    try {
      await API.delete(`/coupons/${couponId}`);
      toast.success("Coupon deleted.");
      await fetchCoupons();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to delete coupon."));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">
          Create and manage promotional discount codes
        </p>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-sm font-semibold transition"
        >
          <Plus className="w-4 h-4" />
          New Coupon
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-50 border-b border-stone-200 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Code</th>
                <th className="px-5 py-3.5">Discount</th>
                <th className="px-5 py-3.5">Min Spend</th>
                <th className="px-5 py-3.5">Usage</th>
                <th className="px-5 py-3.5">Expiry</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    Loading coupons...
                  </td>
                </tr>
              ) : coupons.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    No coupons created yet.
                  </td>
                </tr>
              ) : (
                coupons.map((c) => (
                  <tr key={c._id} className="hover:bg-stone-50/60">
                    <td className="px-5 py-3.5 font-extrabold text-slate-900">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs">
                        <Tag className="w-3.5 h-3.5" />
                        {c.code}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-slate-800">
                      {c.discountType === "percentage"
                        ? `${c.discountValue}%`
                        : formatCurrency(c.discountValue)}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {formatCurrency(c.minPurchase || 0)}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {c.usedCount} / {c.usageLimit}
                    </td>
                    <td className="px-5 py-3.5 text-slate-500 text-xs">
                      {new Date(c.expiryDate).toLocaleDateString("en-IN")}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          c.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-stone-100 text-slate-500"
                        }`}
                      >
                        {c.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {c.isActive && (
                          <button
                            type="button"
                            onClick={() => handleDeactivate(c._id)}
                            className="p-2 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50"
                            title="Deactivate coupon"
                          >
                            <Ban className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(c._id)}
                          className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                          title="Delete coupon"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Coupon"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Code *
              </label>
              <input
                type="text"
                value={form.code}
                onChange={(e) =>
                  setForm({ ...form, code: e.target.value.toUpperCase() })
                }
                placeholder="SAVE20"
                required
                className="w-full px-3.5 py-2 text-sm uppercase bg-stone-50 border border-stone-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Discount Type *
              </label>
              <select
                value={form.discountType}
                onChange={(e) =>
                  setForm({ ...form, discountType: e.target.value })
                }
                className="w-full px-3.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (₹)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Discount Value *
              </label>
              <input
                type="number"
                min="1"
                value={form.discountValue}
                onChange={(e) =>
                  setForm({ ...form, discountValue: e.target.value })
                }
                required
                className="w-full px-3.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Min Purchase (₹)
              </label>
              <input
                type="number"
                min="0"
                value={form.minPurchase}
                onChange={(e) =>
                  setForm({ ...form, minPurchase: e.target.value })
                }
                className="w-full px-3.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Max Discount (₹)
              </label>
              <input
                type="number"
                min="0"
                value={form.maxDiscount}
                onChange={(e) =>
                  setForm({ ...form, maxDiscount: e.target.value })
                }
                placeholder="Optional"
                className="w-full px-3.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Usage Limit
              </label>
              <input
                type="number"
                min="1"
                value={form.usageLimit}
                onChange={(e) =>
                  setForm({ ...form, usageLimit: e.target.value })
                }
                className="w-full px-3.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Expiry Date *
            </label>
            <input
              type="date"
              value={form.expiryDate}
              onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
              required
              className="w-full px-3.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-stone-200 text-sm font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-sm font-semibold disabled:opacity-50"
            >
              {saving ? "Creating..." : "Create Coupon"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
