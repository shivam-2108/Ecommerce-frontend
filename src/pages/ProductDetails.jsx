import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Zap,
  Package,
  Trash2,
  Pencil,
  Check,
  X,
  ShieldCheck,
  Truck,
  RotateCcw,
  Users,
  ThumbsUp,
  BadgeCheck,
  MapPin,
  Star,
} from "lucide-react";
import API, {
  formatCurrency,
  getErrorMessage,
  getProductImages,
  getProductPricing,
} from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { useCart } from "../hooks/useCart";
import { useWishlist } from "../hooks/useWishlist";
import { useToast } from "../hooks/useToast";
import { useLanguage } from "../hooks/useLanguage";
import StarRating from "../components/StarRating";
import ProductCard from "../components/ProductCard";
import { PageSpinner } from "../components/SkeletonLoader";

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { toast } = useToast();
  const { t } = useLanguage();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [ratingDistribution, setRatingDistribution] = useState({
    5: 0,
    4: 0,
    3: 0,
    2: 0,
    1: 0,
  });
  const [hasPurchased, setHasPurchased] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);

  // Pincode delivery checker
  const [pincode, setPincode] = useState("");
  const [pincodeResult, setPincodeResult] = useState("");

  // Review state
  const [ratingInput, setRatingInput] = useState(5);
  const [commentInput, setCommentInput] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const [editingReviewId, setEditingReviewId] = useState(null);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const loadProductAndReviews = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const [prodRes, revRes] = await Promise.all([
        API.get(`/products/${id}`),
        API.get(`/reviews/${id}`).catch(() => ({
          data: { reviews: [], ratingDistribution: {}, hasPurchased: false },
        })),
      ]);

      const prod = prodRes.data?.product || prodRes.data;
      setProduct(prod);
      setReviews(revRes.data?.reviews || []);
      setRatingDistribution(
        revRes.data?.ratingDistribution ||
          prod?.ratingDistribution || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
      );
      setHasPurchased(Boolean(revRes.data?.hasPurchased));
      setSelectedImageIdx(0);
      setQuantity(1);

      if (prod?.category) {
        try {
          const relRes = await API.get("/products", {
            params: { category: prod.category, limit: 4 },
          });
          setRelated(
            (relRes.data?.products || [])
              .filter((p) => p._id !== prod._id)
              .slice(0, 3)
          );
        } catch {
          setRelated([]);
        }
      }
    } catch (err) {
      setError(getErrorMessage(err, "Product not found."));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProductAndReviews();
  }, [loadProductAndReviews]);

  const userReview = useMemo(() => {
    if (!user) return null;
    const uid = user.id || user._id;
    return reviews.find((r) => (r.user?._id || r.user) === uid) || null;
  }, [reviews, user]);

  const estimatedDeliveryDateStr = useMemo(() => {
    const days = product?.estimatedDeliveryDays || 4;
    const eta = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    return eta.toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  }, [product]);

  const handleCheckPincode = (e) => {
    e.preventDefault();
    const cleaned = pincode.trim();
    if (!/^\d{6}$/.test(cleaned)) {
      toast.error("Please enter a valid 6-digit Indian pincode.");
      return;
    }
    setPincodeResult(
      t("productDetails.pincodeAvailable", {
        pincode: cleaned,
        date: estimatedDeliveryDateStr,
      })
    );
  };

  const handleAddToCart = async () => {
    if (!product || product.stock <= 0) return;
    setAdding(true);
    const res = await addToCart(product._id, quantity);
    setAdding(false);
    if (res?.requiresAuth) {
      navigate("/login", { state: { from: `/products/${id}` } });
    }
  };

  const handleBuyNow = async () => {
    if (!product || product.stock <= 0) return;
    setBuyingNow(true);
    const res = await addToCart(product._id, quantity);
    setBuyingNow(false);
    if (res?.requiresAuth) {
      navigate("/login", { state: { from: `/products/${id}` } });
      return;
    }
    if (res?.success) {
      navigate("/checkout");
    }
  };

  const handleWishlist = async () => {
    const res = await toggleWishlist(product._id);
    if (res?.requiresAuth) {
      navigate("/login", { state: { from: `/products/${id}` } });
    }
  };

  const handleCreateReview = async (e) => {
    e.preventDefault();
    if (!commentInput.trim()) {
      toast.error("Please enter a review comment.");
      return;
    }
    try {
      setSubmittingReview(true);
      await API.post(`/reviews/${id}`, {
        rating: Number(ratingInput),
        comment: commentInput.trim(),
      });
      toast.success("Thank you for your review!");
      setCommentInput("");
      setRatingInput(5);
      await loadProductAndReviews();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to submit review."));
    } finally {
      setSubmittingReview(false);
    }
  };

  const startEditReview = (review) => {
    setEditingReviewId(review._id);
    setEditRating(review.rating);
    setEditComment(review.comment);
  };

  const handleUpdateReview = async (reviewId) => {
    if (!editComment.trim()) {
      toast.error("Comment cannot be empty.");
      return;
    }
    try {
      setSavingEdit(true);
      await API.put(`/reviews/update/${reviewId}`, {
        rating: Number(editRating),
        comment: editComment.trim(),
      });
      toast.success("Review updated");
      setEditingReviewId(null);
      await loadProductAndReviews();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update review."));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    try {
      await API.delete(`/reviews/${reviewId}`);
      toast.success("Review deleted");
      await loadProductAndReviews();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to delete review."));
    }
  };

  const handleHelpful = async (reviewId) => {
    if (!isAuthenticated) {
      toast.info("Please sign in to vote on reviews.");
      return;
    }
    try {
      const { data } = await API.post(`/reviews/${reviewId}/helpful`);
      setReviews((prev) =>
        prev.map((r) =>
          r._id === reviewId
            ? {
                ...r,
                helpfulCount: data.helpfulCount,
                helpfulVotes: data.voted
                  ? [...(r.helpfulVotes || []), user.id || user._id]
                  : (r.helpfulVotes || []).filter(
                      (uid) => String(uid) !== String(user.id || user._id)
                    ),
              }
            : r
        )
      );
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not update helpful vote."));
    }
  };

  if (loading) {
    return <PageSpinner label={t("common.loading")} />;
  }

  if (error || !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">Product Unavailable</h1>
        <p className="text-slate-500 text-sm">
          {error || "We could not find this product."}
        </p>
        <Link
          to="/products"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          {t("common.backToCatalog")}
        </Link>
      </div>
    );
  }

  const images = getProductImages(product);
  const activeImage = images[selectedImageIdx] || "";
  const inWishlist = isInWishlist(product._id);
  const outOfStock = (product.stock ?? 0) <= 0;
  const pricing = getProductPricing(product);
  const totalRatingsCount = reviews.length || product.numReviews || 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-14">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <Link to="/" className="hover:text-slate-900 cursor-pointer">
          {t("nav.home")}
        </Link>
        <span>/</span>
        <Link to="/products" className="hover:text-slate-900 cursor-pointer">
          {t("nav.products")}
        </Link>
        {product.category && (
          <>
            <span>/</span>
            <Link
              to={`/products?category=${encodeURIComponent(product.category)}`}
              className="hover:text-slate-900 cursor-pointer"
            >
              {product.category}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-slate-900 truncate">{product.name}</span>
      </nav>

      {/* Main Product Showcase */}
      <div className="bg-white rounded-3xl border border-stone-200/80 p-6 sm:p-10 grid lg:grid-cols-12 gap-10 items-start shadow-xs">
        {/* Image Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <div className="relative aspect-square rounded-2xl bg-stone-100 overflow-hidden flex items-center justify-center border border-stone-200/60">
            {activeImage ? (
              <img
                src={activeImage}
                alt={product.name}
                className="w-full h-full object-contain p-4"
              />
            ) : (
              <div className="flex flex-col items-center text-stone-400">
                <Package className="w-16 h-16 mb-2" />
                <span className="text-sm">No product image</span>
              </div>
            )}
            {pricing.hasDiscount && (
              <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-emerald-600 text-white text-xs font-extrabold shadow-sm">
                {pricing.discountPercentage}% {t("common.off")}
              </span>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {images.map((url, idx) => (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 bg-stone-100 cursor-pointer transition ${
                    selectedImageIdx === idx
                      ? "border-indigo-600 ring-2 ring-indigo-100"
                      : "border-stone-200 hover:border-stone-300"
                  }`}
                >
                  <img
                    src={url}
                    alt={`${product.name} ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {product.brand && (
                <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold uppercase tracking-wide">
                  {t("productDetails.brand")}: {product.brand}
                </span>
              )}
              {product.category && (
                <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
                  {product.category}
                </span>
              )}
              {outOfStock ? (
                <span className="px-3 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-semibold">
                  {t("common.outOfStock")}
                </span>
              ) : (
                <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                  {t("common.inStock")} (
                  {t("productDetails.available", { count: product.stock })})
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              {product.name}
            </h1>

            <div className="flex flex-wrap items-center gap-4">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold">
                <span>{(product.averageRating || 0).toFixed(1)}</span>
                <Star className="w-3.5 h-3.5 fill-current" />
              </div>
              <StarRating
                rating={product.averageRating || 0}
                numReviews={totalRatingsCount}
                size="md"
              />
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                <Users className="w-4 h-4 text-indigo-600" />
                {t("productDetails.buyersCount", {
                  count: product.totalBuyers ?? 0,
                })}
              </span>
            </div>
          </div>

          {/* Pricing Section */}
          <div className="pt-3 pb-4 border-y border-stone-100 space-y-1.5">
            <div className="flex flex-wrap items-baseline gap-3">
              <p className="text-3xl sm:text-4xl font-extrabold text-slate-900">
                {formatCurrency(pricing.sellingPrice)}
              </p>
              {pricing.hasDiscount && (
                <>
                  <p className="text-lg text-slate-400 line-through">
                    {formatCurrency(pricing.originalPrice)}
                  </p>
                  <span className="text-sm font-extrabold text-emerald-600">
                    {pricing.discountPercentage}% {t("common.off")}
                  </span>
                </>
              )}
            </div>
            {pricing.hasDiscount && (
              <p className="text-xs font-semibold text-emerald-700">
                {t("common.saveAmount", {
                  amount: formatCurrency(pricing.savings),
                })}
              </p>
            )}
            <p className="text-xs text-slate-500">
              {t("common.inclusiveTaxes")}
            </p>
          </div>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line">
            {product.description || "No description available."}
          </p>

          {/* Quantity & Actions */}
          <div className="space-y-4">
            {!outOfStock && (
              <div className="flex items-center gap-4">
                <span className="text-sm font-semibold text-slate-700">
                  {t("productDetails.quantity")}
                </span>
                <div className="inline-flex items-center rounded-xl border border-stone-200 bg-stone-50">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    className="p-2.5 text-slate-700 hover:bg-stone-200/60 disabled:opacity-40 rounded-l-xl cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-4 text-sm font-bold text-slate-900 min-w-[40px] text-center">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((q) => Math.min(product.stock, q + 1))
                    }
                    disabled={quantity >= product.stock}
                    className="p-2.5 text-slate-700 hover:bg-stone-200/60 disabled:opacity-40 rounded-r-xl cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={outOfStock || adding}
                className="flex-1 min-w-[170px] inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white font-semibold text-sm disabled:bg-stone-200 disabled:text-stone-400 disabled:cursor-not-allowed transition cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                {outOfStock
                  ? t("common.outOfStock")
                  : adding
                    ? t("common.adding")
                    : t("common.addToCart")}
              </button>

              <button
                type="button"
                onClick={handleBuyNow}
                disabled={outOfStock || buyingNow}
                className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm disabled:bg-stone-200 disabled:text-stone-400 disabled:cursor-not-allowed transition cursor-pointer"
              >
                <Zap className="w-4 h-4" />
                {buyingNow ? t("common.processing") : t("common.buyNow")}
              </button>

              <button
                type="button"
                onClick={handleWishlist}
                aria-label={
                  inWishlist ? "Remove from wishlist" : "Add to wishlist"
                }
                className={`px-4 py-3.5 rounded-xl border font-semibold text-sm inline-flex items-center justify-center gap-2 transition cursor-pointer ${
                  inWishlist
                    ? "bg-rose-50 border-rose-200 text-rose-600"
                    : "bg-white border-stone-200 text-slate-700 hover:border-rose-300 hover:text-rose-600"
                }`}
              >
                <Heart
                  className={`w-4 h-4 ${inWishlist ? "fill-current" : ""}`}
                />
              </button>
            </div>
          </div>

          {/* Delivery Availability Checker + Policies */}
          <div className="rounded-2xl bg-stone-50 border border-stone-200/80 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                <MapPin className="w-4 h-4 text-indigo-600" />
                {t("productDetails.deliveryInfo")}
              </div>
              <span className="text-xs font-semibold text-emerald-700">
                {t("productDetails.estimatedDelivery", {
                  date: estimatedDeliveryDateStr,
                })}
              </span>
            </div>

            <form onSubmit={handleCheckPincode} className="flex gap-2">
              <input
                type="text"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                placeholder={t("productDetails.pincodePlaceholder")}
                className="flex-1 px-3 py-2 text-xs bg-white border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-semibold transition cursor-pointer"
              >
                {t("productDetails.check")}
              </button>
            </form>

            {pincodeResult && (
              <p className="text-xs font-semibold text-emerald-700">
                ✓ {pincodeResult}
              </p>
            )}

            <div className="grid sm:grid-cols-3 gap-2.5 pt-2 border-t border-stone-200/80 text-xs text-slate-600">
              <div className="flex items-start gap-2">
                <Truck className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <span>{t("productDetails.freeDeliveryNote")}</span>
              </div>
              <div className="flex items-start gap-2">
                <RotateCcw className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  {product.returnPolicy ||
                    "7 Days Replacement & Return Policy"}
                </span>
              </div>
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                <span>
                  {product.warranty || "100% Genuine & Quality Checked"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Product Specifications */}
      {Array.isArray(product.specifications) && product.specifications.length > 0 && (
        <section className="bg-white rounded-3xl border border-stone-200/80 p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-extrabold text-slate-900">
            {t("productDetails.specifications")}
          </h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {product.specifications.map((spec, idx) => (
              <div
                key={`${spec.key}-${idx}`}
                className="flex items-center justify-between gap-4 px-4 py-3 rounded-xl bg-stone-50 border border-stone-200/60 text-sm"
              >
                <span className="font-semibold text-slate-500">{spec.key}</span>
                <span className="font-bold text-slate-900 text-right">
                  {spec.value}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Reviews & Rating Distribution */}
      <section className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 bg-white rounded-3xl border border-stone-200/80 p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              {t("productDetails.customerReviews")}
            </h2>
            <div className="flex items-center gap-4 mt-3">
              <span className="text-4xl font-extrabold text-slate-900">
                {(product.averageRating || 0).toFixed(1)}
              </span>
              <div>
                <StarRating rating={product.averageRating || 0} size="md" />
                <p className="text-xs text-slate-500 mt-0.5">
                  {t("productDetails.ratingsSummary", {
                    count: totalRatingsCount,
                  })}
                </p>
              </div>
            </div>

            {/* 5-Star to 1-Star Distribution Bars */}
            <div className="mt-5 space-y-2">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = ratingDistribution[star] || 0;
                const pct =
                  totalRatingsCount > 0
                    ? Math.round((count / totalRatingsCount) * 100)
                    : 0;
                return (
                  <div key={star} className="flex items-center gap-3 text-xs">
                    <span className="w-8 font-bold text-slate-700 flex items-center gap-0.5">
                      {star} ★
                    </span>
                    <div className="flex-1 h-2.5 rounded-full bg-stone-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          star >= 4
                            ? "bg-emerald-500"
                            : star === 3
                              ? "bg-amber-400"
                              : "bg-rose-500"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-8 text-right text-slate-500 font-medium">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {!isAuthenticated ? (
            <div className="p-5 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-3">
              <p className="text-sm text-slate-700 font-medium">
                {t("productDetails.signInToReview")}
              </p>
              <Link
                to="/login"
                state={{ from: `/products/${id}` }}
                className="inline-block px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-indigo-600 transition cursor-pointer"
              >
                {t("nav.signIn")}
              </Link>
            </div>
          ) : userReview ? (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
              You have already reviewed this product. You can edit or delete your review on the right.
            </div>
          ) : !hasPurchased ? (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-800 font-medium">
              {t("productDetails.purchaseRequired")}
            </div>
          ) : (
            <form
              onSubmit={handleCreateReview}
              className="space-y-4 pt-4 border-t border-stone-100"
            >
              <h3 className="text-sm font-bold text-slate-900">
                {t("productDetails.writeReview")}
              </h3>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  {t("productDetails.yourRating")} ({ratingInput}/5)
                </label>
                <StarRating
                  rating={ratingInput}
                  interactive
                  onChange={setRatingInput}
                  size="lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  {t("productDetails.yourReview")}
                </label>
                <textarea
                  rows={3}
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  placeholder="Share what you liked or disliked..."
                  className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={submittingReview}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-sm font-semibold disabled:opacity-50 transition cursor-pointer"
              >
                {submittingReview
                  ? t("productDetails.submitting")
                  : t("productDetails.submitReview")}
              </button>
            </form>
          )}
        </div>

        <div className="lg:col-span-7 space-y-4">
          {reviews.length === 0 ? (
            <div className="bg-white rounded-3xl border border-stone-200/80 p-10 text-center">
              <p className="text-slate-600 font-medium text-sm">
                {t("productDetails.noReviews")}
              </p>
            </div>
          ) : (
            reviews.map((rev) => {
              const uid = user?.id || user?._id;
              const isOwn = uid && (rev.user?._id || rev.user) === uid;
              const isEditing = editingReviewId === rev._id;
              const hasVoted =
                uid &&
                (rev.helpfulVotes || []).some(
                  (v) => String(v) === String(uid)
                );

              return (
                <div
                  key={rev._id}
                  className="bg-white rounded-2xl border border-stone-200/80 p-6 space-y-3"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-slate-900">
                          {rev.user?.name || "Customer"}
                        </p>
                        {rev.isVerifiedPurchase && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                            <BadgeCheck className="w-3 h-3" />
                            {t("productDetails.verifiedBuyer")}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400">
                        {new Date(rev.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                    </div>

                    {isOwn && !isEditing && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEditReview(rev)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                          aria-label="Edit review"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteReview(rev._id)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          aria-label="Delete review"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="space-y-3 pt-1">
                      <StarRating
                        rating={editRating}
                        interactive
                        onChange={setEditRating}
                        size="md"
                      />
                      <textarea
                        rows={3}
                        value={editComment}
                        onChange={(e) => setEditComment(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-200"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={savingEdit}
                          onClick={() => handleUpdateReview(rev._id)}
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-indigo-600 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          {savingEdit ? "Saving..." : t("common.save")}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingReviewId(null)}
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg border border-stone-200 text-xs font-semibold text-slate-600 hover:bg-stone-50 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          {t("common.cancel")}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <StarRating rating={rev.rating} size="sm" />
                      <p className="text-sm text-slate-700 leading-relaxed">
                        {rev.comment}
                      </p>
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => handleHelpful(rev._id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold transition cursor-pointer ${
                            hasVoted
                              ? "bg-indigo-50 border-indigo-200 text-indigo-700"
                              : "bg-stone-50 border-stone-200 text-slate-600 hover:bg-stone-100"
                          }`}
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                          {t("productDetails.helpful", {
                            count: rev.helpfulCount || 0,
                          })}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="space-y-6">
          <h2 className="text-2xl font-extrabold text-slate-900">
            {t("productDetails.related")}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {related.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
