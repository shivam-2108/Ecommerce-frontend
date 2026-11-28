import { useState } from "react";
import { Link } from "react-router-dom";
import { Heart, ShoppingBag, Trash2, ArrowRight, Package } from "lucide-react";
import { useWishlist } from "../hooks/useWishlist";
import { useCart } from "../hooks/useCart";
import { useLanguage } from "../hooks/useLanguage";
import {
  formatCurrency,
  getProductImage,
  getProductPricing,
} from "../services/api";
import { PageSpinner } from "../components/SkeletonLoader";
import StarRating from "../components/StarRating";

export default function Wishlist() {
  const { wishlist, loading, removeFromWishlist, clearWishlist } = useWishlist();
  const { addToCart } = useCart();
  const { t } = useLanguage();
  const [movingId, setMovingId] = useState(null);

  const handleMoveToCart = async (product) => {
    setMovingId(product._id);
    const res = await addToCart(product._id, 1);
    if (res?.success) {
      await removeFromWishlist(product._id);
    }
    setMovingId(null);
  };

  if (loading && wishlist.length === 0) {
    return <PageSpinner label={t("common.loading")} />;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-stone-200">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            {t("nav.wishlist")}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {wishlist.length} saved {wishlist.length === 1 ? "item" : "items"}
          </p>
        </div>

        {wishlist.length > 0 && (
          <button
            type="button"
            onClick={clearWishlist}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-200 text-rose-600 text-xs font-semibold hover:bg-rose-50 transition cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Wishlist
          </button>
        )}
      </div>

      {wishlist.length === 0 ? (
        <div className="mt-12 bg-white rounded-3xl border border-stone-200 p-12 text-center max-w-xl mx-auto space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center mx-auto">
            <Heart className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            Your wishlist is empty
          </h2>
          <p className="text-sm text-slate-500">
            Save products you love so you can easily find and purchase them later.
          </p>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-sm font-semibold transition cursor-pointer"
          >
            {t("cart.browseProducts")}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {wishlist.map((product) => {
            const imgUrl = getProductImage(product);
            const outOfStock = (product.stock ?? 0) <= 0;
            const isMoving = movingId === product._id;
            const { sellingPrice, originalPrice, discountPercentage, hasDiscount } =
              getProductPricing(product);

            return (
              <div
                key={product._id}
                className="bg-white rounded-2xl border border-stone-200/80 overflow-hidden flex flex-col"
              >
                <Link
                  to={`/products/${product._id}`}
                  className="aspect-[4/3] bg-stone-100 overflow-hidden relative block cursor-pointer"
                >
                  {imgUrl ? (
                    <img
                      src={imgUrl}
                      alt={product.name}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-stone-400">
                      <Package className="w-10 h-10" />
                    </div>
                  )}
                  {hasDiscount && (
                    <span className="absolute top-3 left-3 px-2.5 py-1 text-[11px] font-extrabold bg-emerald-600 text-white rounded-full">
                      {discountPercentage}% {t("common.off")}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      removeFromWishlist(product._id);
                    }}
                    className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 text-rose-600 hover:bg-rose-600 hover:text-white flex items-center justify-center shadow-sm transition cursor-pointer"
                    aria-label="Remove from wishlist"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </Link>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-semibold text-indigo-600">
                      {product.category}
                    </span>
                    <StarRating rating={product.averageRating || 0} />
                  </div>
                  <Link
                    to={`/products/${product._id}`}
                    className="font-bold text-slate-900 hover:text-indigo-600 transition line-clamp-1 cursor-pointer"
                  >
                    {product.name}
                  </Link>
                  <div className="flex items-baseline gap-2 mt-2">
                    <p className="text-lg font-extrabold text-slate-900">
                      {formatCurrency(sellingPrice)}
                    </p>
                    {hasDiscount && (
                      <p className="text-xs text-slate-400 line-through">
                        {formatCurrency(originalPrice)}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={outOfStock || isMoving}
                    onClick={() => handleMoveToCart(product)}
                    className="mt-4 w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-semibold disabled:bg-stone-200 disabled:text-stone-400 transition cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    {outOfStock
                      ? t("common.outOfStock")
                      : isMoving
                        ? "Moving..."
                        : "Move to Cart"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
