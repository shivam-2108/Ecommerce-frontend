import { useCallback, useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Phone, Truck } from "lucide-react";
import API, { getErrorMessage } from "../../services/api";
import { useToast } from "../../hooks/useToast";
import Modal from "../Modal";

const EMPTY_PARTNER = {
  name: "",
  phone: "",
  vehicleInfo: "",
  notes: "",
  isActive: true,
};

export default function AdminDeliveryPartners() {
  const { toast } = useToast();
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_PARTNER);
  const [saving, setSaving] = useState(false);

  const fetchPartners = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await API.get("/admin/delivery-partners");
      setPartners(data.partners || []);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load delivery partners."));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchPartners();
  }, [fetchPartners]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_PARTNER);
    setModalOpen(true);
  };

  const openEdit = (partner) => {
    setEditing(partner);
    setForm({
      name: partner.name || "",
      phone: partner.phone || "",
      vehicleInfo: partner.vehicleInfo || "",
      notes: partner.notes || "",
      isActive: partner.isActive !== false,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        vehicleInfo: form.vehicleInfo.trim(),
        notes: form.notes.trim(),
        isActive: form.isActive,
      };
      if (editing) {
        await API.put(`/admin/delivery-partners/${editing._id}`, payload);
        toast.success("Delivery partner updated.");
      } else {
        await API.post("/admin/delivery-partners", payload);
        toast.success("Delivery partner added.");
      }
      setModalOpen(false);
      await fetchPartners();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to save delivery partner."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (partner) => {
    if (!window.confirm(`Remove delivery partner "${partner.name}"?`)) return;
    try {
      await API.delete(`/admin/delivery-partners/${partner._id}`);
      toast.success("Delivery partner removed.");
      await fetchPartners();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to delete delivery partner."));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          Manage your delivery fleet partners for quick order assignment
        </p>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-sm font-semibold transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Delivery Partner
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-50 border-b border-stone-200 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Partner</th>
                <th className="px-5 py-3.5">Mobile</th>
                <th className="px-5 py-3.5">Vehicle / Region</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                    Loading delivery partners...
                  </td>
                </tr>
              ) : partners.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                    No delivery partners added yet.
                  </td>
                </tr>
              ) : (
                partners.map((p) => (
                  <tr key={p._id} className="hover:bg-stone-50/60">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                          <Truck className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{p.name}</p>
                          {p.notes && (
                            <p className="text-xs text-slate-400 line-clamp-1">
                              {p.notes}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <a
                        href={`tel:${p.phone}`}
                        className="inline-flex items-center gap-1.5 text-slate-700 hover:text-indigo-600 font-medium"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        {p.phone}
                      </a>
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {p.vehicleInfo || "—"}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          p.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-stone-100 text-slate-500"
                        }`}
                      >
                        {p.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="p-2 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                          aria-label="Edit partner"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p)}
                          className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          aria-label="Delete partner"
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
        title={editing ? "Edit Delivery Partner" : "Add Delivery Partner"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Partner Name *
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Amit Kumar"
              required
              className="w-full px-3.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Mobile Number *
            </label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+91 9876543210"
              required
              className="w-full px-3.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Vehicle / Service Area
            </label>
            <input
              type="text"
              value={form.vehicleInfo}
              onChange={(e) => setForm({ ...form, vehicleInfo: e.target.value })}
              placeholder="Bike - DL-01 / South Delhi"
              className="w-full px-3.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Notes
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl"
            />
          </div>

          {editing && (
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) =>
                  setForm({ ...form, isActive: e.target.checked })
                }
                className="rounded border-stone-300"
              />
              Partner is active for new assignments
            </label>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-stone-200 text-sm font-semibold text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Saving..." : editing ? "Save Changes" : "Add Partner"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
