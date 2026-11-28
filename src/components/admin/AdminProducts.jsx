import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Upload,
  Package,
  Search,
  X,
} from "lucide-react";
import API, {
  formatCurrency,
  getErrorMessage,
  getProductImage,
  getProductImages,
  getProductPricing,
} from "../../services/api";
import { useToast } from "../../hooks/useToast";
import Modal from "../Modal";

const EMPTY_FORM = {
  name: "",
  brand: "ShopEase",
  description: "",
  originalPrice: "",
  price: "",
  discountPercentage: "",
  category: "",
  image: "",
  galleryUrls: [],
  stock: "",
  warranty: "",
  returnPolicy: "7 Days Replacement & Return Policy",
  returnWindowDays: "7",
  estimatedDeliveryDays: "4",
  specifications: [{ key: "", value: "" }],
};

export default function AdminProducts({ onStatsChange }) {
  const { toast } = useToast();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [newGalleryUrl, setNewGalleryUrl] = useState("");
  const [imageFiles, setImageFiles] = useState([]);
  const [saving, setSaving] = useState(false);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await API.get("/products", {
        params: {
          limit: 100,
          sort: "newest",
          search: search.trim() || undefined,
        },
      });
      setProducts(data.products || []);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to fetch products."));
    } finally {
      setLoading(false);
    }
  }, [search, toast]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setForm(EMPTY_FORM);
    setNewGalleryUrl("");
    setImageFiles([]);
    setModalOpen(true);
  };

  const openEditModal = (prod) => {
    const pricing = getProductPricing(prod);
    const allImgs = getProductImages(prod);
    setEditingProduct(prod);
    setForm({
      name: prod.name || "",
      brand: prod.brand || "ShopEase",
      description: prod.description || "",
      originalPrice: String(pricing.originalPrice || ""),
      price: String(pricing.sellingPrice ?? ""),
      discountPercentage: String(pricing.discountPercentage ?? 0),
      category: prod.category || "",
      image: getProductImage(prod),
      galleryUrls: allImgs,
      stock: String(prod.stock ?? 0),
      warranty: prod.warranty || "",
      returnPolicy: prod.returnPolicy || "7 Days Replacement & Return Policy",
      returnWindowDays: String(prod.returnWindowDays ?? 7),
      estimatedDeliveryDays: String(prod.estimatedDeliveryDays ?? 4),
      specifications:
        Array.isArray(prod.specifications) && prod.specifications.length > 0
          ? prod.specifications.map((s) => ({ key: s.key, value: s.value }))
          : [{ key: "", value: "" }],
    });
    setNewGalleryUrl("");
    setImageFiles([]);
    setModalOpen(true);
  };

  const handlePricingChange = (field, rawVal) => {
    setForm((prev) => {
      const next = { ...prev, [field]: rawVal };
      const mrp = Number(next.originalPrice);
      const sell = Number(next.price);
      const pct = Number(next.discountPercentage);

      if (field === "discountPercentage" && Number.isFinite(mrp) && mrp > 0 && Number.isFinite(pct) && pct >= 0 && pct <= 90) {
        next.price = String(Math.max(1, Math.round(mrp * (1 - pct / 100))));
      } else if (field === "originalPrice" && Number.isFinite(mrp) && mrp > 0 && Number.isFinite(pct) && pct > 0 && pct <= 90) {
        next.price = String(Math.max(1, Math.round(mrp * (1 - pct / 100))));
      } else if (field === "price" && Number.isFinite(mrp) && mrp > 0 && Number.isFinite(sell) && sell > 0 && sell <= mrp) {
        next.discountPercentage = String(Math.round(((mrp - sell) / mrp) * 100));
      }
      return next;
    });
  };

  const addGalleryUrl = () => {
    const trimmed = newGalleryUrl.trim();
    if (!trimmed) return;
    setForm((prev) => ({
      ...prev,
      image: prev.image || trimmed,
      galleryUrls: prev.galleryUrls.includes(trimmed)
        ? prev.galleryUrls
        : [...prev.galleryUrls, trimmed],
    }));
    setNewGalleryUrl("");
  };

  const removeGalleryUrl = (url) => {
    setForm((prev) => {
      const remaining = prev.galleryUrls.filter((u) => u !== url);
      return {
        ...prev,
        galleryUrls: remaining,
        image: prev.image === url ? remaining[0] || "" : prev.image,
      };
    });
  };

  const updateSpec = (idx, field, val) => {
    setForm((prev) => ({
      ...prev,
      specifications: prev.specifications.map((s, i) =>
        i === idx ? { ...s, [field]: val } : s
      ),
    }));
  };

  const addSpecRow = () => {
    setForm((prev) => ({
      ...prev,
      specifications: [...prev.specifications, { key: "", value: "" }],
    }));
  };

  const removeSpecRow = (idx) => {
    setForm((prev) => ({
      ...prev,
      specifications:
        prev.specifications.length > 1
          ? prev.specifications.filter((_, i) => i !== idx)
          : [{ key: "", value: "" }],
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const mainImage = form.image.trim() || form.galleryUrls[0] || "";
    const mergedGallery = Array.from(
      new Set([mainImage, ...form.galleryUrls].filter(Boolean))
    );

    const payload = {
      name: form.name.trim(),
      brand: form.brand.trim() || "ShopEase",
      description: form.description.trim(),
      price: Number(form.price),
      originalPrice: form.originalPrice
        ? Number(form.originalPrice)
        : undefined,
      discountPercentage: form.discountPercentage !== ""
        ? Number(form.discountPercentage)
        : undefined,
      category: form.category.trim(),
      image: mainImage,
      images: mergedGallery.map((url) => ({ url, publicId: "" })),
      stock: Number(form.stock),
      warranty: form.warranty.trim(),
      returnPolicy: form.returnPolicy.trim(),
      returnWindowDays: Number(form.returnWindowDays || 7),
      estimatedDeliveryDays: Number(form.estimatedDeliveryDays || 4),
      specifications: form.specifications
        .filter((s) => s.key.trim() && s.value.trim())
        .map((s) => ({ key: s.key.trim(), value: s.value.trim() })),
    };

    try {
      setSaving(true);
      let savedProduct;
      if (editingProduct) {
        const { data } = await API.put(`/products/${editingProduct._id}`, payload);
        savedProduct = data.product;
        toast.success("Product updated successfully.");
      } else {
        const { data } = await API.post("/products", payload);
        savedProduct = data.product;
        toast.success("Product created successfully.");
      }

      if (imageFiles.length > 0 && savedProduct?._id) {
        for (let i = 0; i < imageFiles.length; i += 1) {
          const formData = new FormData();
          formData.append("image", imageFiles[i]);
          const appendFlag = i > 0 || Boolean(mainImage);
          await API.post(
            `/upload/product/${savedProduct._id}${appendFlag ? "?append=true" : ""}`,
            formData,
            { headers: { "Content-Type": "multipart/form-data" } }
          );
        }
        toast.success(`${imageFiles.length} image(s) uploaded.`);
      }

      setModalOpen(false);
      await fetchProducts();
      onStatsChange?.();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to save product."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) {
      return;
    }
    try {
      await API.delete(`/products/${product._id}`);
      toast.success("Product deleted.");
      await fetchProducts();
      onStatsChange?.();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to delete product."));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter products..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-sm font-semibold transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Product
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-50 border-b border-stone-200 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Product</th>
                <th className="px-5 py-3.5">Category / Brand</th>
                <th className="px-5 py-3.5">Pricing</th>
                <th className="px-5 py-3.5">Stock</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                    Loading products...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                    No products found.
                  </td>
                </tr>
              ) : (
                products.map((prod) => {
                  const img = getProductImage(prod);
                  const pricing = getProductPricing(prod);
                  return (
                    <tr key={prod._id} className="hover:bg-stone-50/60">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-xl bg-stone-100 overflow-hidden shrink-0 flex items-center justify-center">
                            {img ? (
                              <img
                                src={img}
                                alt={prod.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Package className="w-5 h-5 text-stone-400" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate max-w-[220px]">
                              {prod.name}
                            </p>
                            <p className="text-xs text-slate-400">
                              ID: {prod._id.slice(-6)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        <p className="font-medium text-slate-800">
                          {prod.category}
                        </p>
                        <p className="text-xs text-slate-400">{prod.brand}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-bold text-slate-900">
                            {formatCurrency(pricing.sellingPrice)}
                          </span>
                          {pricing.hasDiscount && (
                            <span className="text-xs text-slate-400 line-through">
                              {formatCurrency(pricing.originalPrice)}
                            </span>
                          )}
                        </div>
                        {pricing.hasDiscount && (
                          <span className="inline-block mt-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700">
                            {pricing.discountPercentage}% OFF
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            prod.stock <= 0
                              ? "bg-rose-50 text-rose-700"
                              : prod.stock <= 5
                                ? "bg-amber-50 text-amber-700"
                                : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {prod.stock}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(prod)}
                            className="p-2 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                            aria-label="Edit product"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(prod)}
                            className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            aria-label="Delete product"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingProduct ? "Edit Product" : "Create New Product"}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Product Name *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
                className="w-full px-3.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Brand
              </label>
              <input
                type="text"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                placeholder="ShopEase"
                className="w-full px-3.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Category *
              </label>
              <input
                type="text"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="Electronics"
                required
                className="w-full px-3.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Stock *
              </label>
              <input
                type="number"
                min="0"
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                required
                className="w-full px-3.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Delivery Days
              </label>
              <input
                type="number"
                min="1"
                value={form.estimatedDeliveryDays}
                onChange={(e) =>
                  setForm({ ...form, estimatedDeliveryDays: e.target.value })
                }
                className="w-full px-3.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl"
              />
            </div>
          </div>

          {/* Pricing */}
          <div className="grid grid-cols-3 gap-3 p-3.5 rounded-xl bg-stone-50 border border-stone-200/80">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                MRP / Original (₹)
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={form.originalPrice}
                onChange={(e) =>
                  handlePricingChange("originalPrice", e.target.value)
                }
                placeholder="1999"
                className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Selling Price (₹) *
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={form.price}
                onChange={(e) => handlePricingChange("price", e.target.value)}
                required
                className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Discount (%)
              </label>
              <input
                type="number"
                min="0"
                max="90"
                value={form.discountPercentage}
                onChange={(e) =>
                  handlePricingChange("discountPercentage", e.target.value)
                }
                placeholder="20"
                className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-xl"
              />
            </div>
          </div>

          {/* Policies */}
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Warranty
              </label>
              <input
                type="text"
                value={form.warranty}
                onChange={(e) => setForm({ ...form, warranty: e.target.value })}
                placeholder="1 Year Manufacturer Warranty"
                className="w-full px-3.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Return Policy
              </label>
              <input
                type="text"
                value={form.returnPolicy}
                onChange={(e) =>
                  setForm({ ...form, returnPolicy: e.target.value })
                }
                className="w-full px-3.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Return Window (Days)
              </label>
              <input
                type="number"
                min="0"
                value={form.returnWindowDays}
                onChange={(e) =>
                  setForm({ ...form, returnWindowDays: e.target.value })
                }
                className="w-full px-3.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl"
              />
            </div>
          </div>

          {/* Images */}
          <div className="space-y-2.5">
            <label className="block text-xs font-semibold text-slate-600">
              Main Image &amp; Gallery URLs
            </label>
            <input
              type="url"
              value={form.image}
              onChange={(e) => setForm({ ...form, image: e.target.value })}
              placeholder="Primary image URL (https://...)"
              className="w-full px-3.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl"
            />
            <div className="flex gap-2">
              <input
                type="url"
                value={newGalleryUrl}
                onChange={(e) => setNewGalleryUrl(e.target.value)}
                placeholder="Add extra gallery image URL (https://...)"
                className="flex-1 px-3.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl"
              />
              <button
                type="button"
                onClick={addGalleryUrl}
                className="px-3.5 py-2 rounded-xl bg-stone-900 text-white text-xs font-semibold cursor-pointer"
              >
                Add URL
              </button>
            </div>
            {form.galleryUrls.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {form.galleryUrls.map((url) => (
                  <div
                    key={url}
                    className="relative w-14 h-14 rounded-xl overflow-hidden border border-stone-200 bg-stone-100"
                  >
                    <img
                      src={url}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeGalleryUrl(url)}
                      className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-slate-900/80 text-white flex items-center justify-center cursor-pointer"
                      aria-label="Remove image"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-dashed border-stone-300 bg-stone-50 hover:bg-stone-100 cursor-pointer text-xs text-slate-600">
              <Upload className="w-4 h-4 text-indigo-600" />
              <span className="truncate">
                {imageFiles.length > 0
                  ? `${imageFiles.length} file(s) selected for Cloudinary upload`
                  : "Upload image file(s) to Cloudinary (optional)"}
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) =>
                  setImageFiles(Array.from(e.target.files || []))
                }
                className="hidden"
              />
            </label>
          </div>

          {/* Specifications */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-600">
                Specifications
              </label>
              <button
                type="button"
                onClick={addSpecRow}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
              >
                + Add Row
              </button>
            </div>
            <div className="space-y-2">
              {form.specifications.map((spec, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    value={spec.key}
                    onChange={(e) => updateSpec(idx, "key", e.target.value)}
                    placeholder="Key (e.g. Color)"
                    className="flex-1 px-3 py-1.5 text-xs bg-stone-50 border border-stone-200 rounded-xl"
                  />
                  <input
                    type="text"
                    value={spec.value}
                    onChange={(e) => updateSpec(idx, "value", e.target.value)}
                    placeholder="Value (e.g. Matte Black)"
                    className="flex-1 px-3 py-1.5 text-xs bg-stone-50 border border-stone-200 rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={() => removeSpecRow(idx)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                    aria-label="Remove spec"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Description *
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              required
              className="w-full px-3.5 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-stone-200 text-sm font-semibold text-slate-700 hover:bg-stone-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
            >
              {saving
                ? "Saving..."
                : editingProduct
                  ? "Save Changes"
                  : "Create Product"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
