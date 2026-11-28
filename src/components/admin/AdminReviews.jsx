import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Trash2, BadgeCheck, Search } from "lucide-react";
import API, { getErrorMessage } from "../../services/api";
import { useToast } from "../../hooks/useToast";
import StarRating from "../StarRating";

export default function AdminReviews({ onStatsChange }) {
  const { toast } = useToast();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  const fetchReviews = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await API.get("/admin/reviews");
      setReviews(data.reviews || []);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load reviews."));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const handleDelete = async (reviewId) => {
    if (!window.confirm("Delete this customer review?")) return;
    try {
      setDeletingId(reviewId);
      await API.delete(`/admin/reviews/${reviewId}`);
      setReviews((prev) => prev.filter((r) => r._id !== reviewId));
      toast.success("Review deleted.");
      onStatsChange?.();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to delete review."));
    } finally {
      setDeletingId(null);
    }
  };

  const filtered = reviews.filter((r) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      r.comment?.toLowerCase().includes(q) ||
      r.user?.name?.toLowerCase().includes(q) ||
      r.user?.email?.toLowerCase().includes(q) ||
      r.product?.name?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reviews by product, user, text..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>
        <p className="text-xs font-semibold text-slate-500">
          Showing {filtered.length} of {reviews.length} reviews
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-50 border-b border-stone-200 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Product</th>
                <th className="px-5 py-3.5">Customer</th>
                <th className="px-5 py-3.5">Rating &amp; Review</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                    Loading reviews...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                    No reviews found.
                  </td>
                </tr>
              ) : (
                filtered.map((rev) => (
                  <tr key={rev._id} className="hover:bg-stone-50/60 align-top">
                    <td className="px-5 py-4">
                      {rev.product?._id ? (
                        <Link
                          to={`/products/${rev.product._id}`}
                          className="font-bold text-slate-900 hover:text-indigo-600 line-clamp-1 max-w-[200px] block cursor-pointer"
                        >
                          {rev.product.name}
                        </Link>
                      ) : (
                        <span className="text-slate-400">Deleted product</span>
                      )}
                      <span className="text-xs text-slate-400">
                        {rev.product?.category}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">
                        {rev.user?.name || "Customer"}
                      </p>
                      <p className="text-xs text-slate-400">
                        {rev.user?.email}
                      </p>
                      {rev.isVerifiedPurchase && (
                        <span className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                          <BadgeCheck className="w-3 h-3" />
                          Verified Buyer
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 max-w-md">
                      <StarRating rating={rev.rating} />
                      <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">
                        {rev.comment}
                      </p>
                      {rev.helpfulCount > 0 && (
                        <p className="text-[11px] text-slate-400 mt-1">
                          {rev.helpfulCount} helpful vote(s)
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(rev.createdAt).toLocaleDateString("en-IN")}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        disabled={deletingId === rev._id}
                        onClick={() => handleDelete(rev._id)}
                        className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-40 cursor-pointer"
                        aria-label="Delete review"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
