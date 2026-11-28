import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Heart, ShoppingBag, Package } from "lucide-react";
import {
  formatCurrency,
  getProductImage,
  getProductPricing,
} from "../services/api";
import { useCart } from "../hooks/useCart";
import { useWishlist } from "../hooks/useWishlist";
import { useLanguage } from "../hooks/useLanguage";
import StarRating from "./StarRating";

export default function ProductCard({ product }) {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { t } = useLanguage();
  const [adding, setAdding] = useState(false);
  const [togglingWish, setTogglingWish] = useState(false);

  const imageUrl = getProductImage(product);
  const inWishlist = isInWishlist(product._id);
  const outOfStock = (product.stock ?? 0) <= 0;
  const { sellingPrice, originalPrice, discountPercentage, hasDiscount } =
    getProductPricing(product);

  const handleAddToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock || adding) return;
    setAdding(true);
    const res = await addToCart(product._id, 1);
    setAdding(false);
    if (res?.requiresAuth) {
      navigate("/login", { state: { from: `/products/${product._id}` } });
    }
  };

  const handleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (togglingWish) return;
    setTogglingWish(true);
    const res = await toggleWishlist(product._id);
    setTogglingWish(false);
    if (res?.requiresAuth) {
      navigate("/login", { state: { from: `/products/${product._id}` } });
    }
  };

  return (
    <div className="group bg-white rounded-2xl border border-stone-200/80 overflow-hidden hover:shadow-xl hover:shadow-slate-900/5 hover:-translate-y-0.5 transition-all duration-300 flex flex-col">
      <Link
        to={`/products/${product._id}`}
        className="relative aspect-[4/3] bg-stone-100 overflow-hidden block cursor-pointer"
      >
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-stone-400">
            <Package className="w-10 h-10 mb-1" />
            <span className="text-xs">No image</span>
          </div>
        )}

        {/* Top badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {hasDiscount && (
            <span className="px-2.5 py-1 text-[11px] font-extrabold bg-emerald-600 text-white rounded-full shadow-sm">
              {discountPercentage}% {t("common.off")}
            </span>
          )}
          {product.category && (
            <span className="px-2.5 py-1 text-[11px] font-semibold bg-white/90 backdrop-blur-sm text-slate-800 rounded-full shadow-sm">
              {product.category}
            </span>
          )}
          {outOfStock ? (
            <span className="px-2.5 py-1 text-[11px] font-semibold bg-rose-600 text-white rounded-full shadow-sm">
              {t("common.outOfStock")}
            </span>
          ) : product.stock <= 5 ? (
            <span className="px-2.5 py-1 text-[11px] font-semibold bg-amber-500 text-white rounded-full shadow-sm">
              {t("common.onlyLeft", { count: product.stock })}
            </span>
          ) : null}
        </div>

        {/* Wishlist Button */}
        <button
          type="button"
          onClick={handleWishlist}
          disabled={togglingWish}
          aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
          className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center shadow-sm transition-all cursor-pointer ${
            inWishlist
              ? "bg-rose-500 text-white"
              : "bg-white/90 backdrop-blur-sm text-slate-700 hover:bg-white hover:text-rose-500"
          }`}
        >
          <Heart className={`w-4 h-4 ${inWishlist ? "fill-current" : ""}`} />
        </button>
      </Link>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <StarRating
            rating={product.averageRating || 0}
            numReviews={product.numReviews || 0}
          />
          {product.brand && (
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide truncate">
              {product.brand}
            </span>
          )}
        </div>

        <Link
          to={`/products/${product._id}`}
          className="font-bold text-slate-900 text-base leading-snug line-clamp-1 hover:text-indigo-600 transition-colors cursor-pointer"
        >
          {product.name}
        </Link>

        <p className="text-xs text-slate-500 mt-1.5 line-clamp-2 flex-1">
          {product.description}
        </p>

        <div className="mt-4 pt-3.5 border-t border-stone-100 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-extrabold text-slate-900">
                {formatCurrency(sellingPrice)}
              </span>
              {hasDiscount && (
                <span className="text-xs text-slate-400 line-through">
                  {formatCurrency(originalPrice)}
                </span>
              )}
            </div>
            {hasDiscount && (
              <p className="text-[11px] font-semibold text-emerald-600">
                {discountPercentage}% {t("common.off")}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={handleAddToCart}
            disabled={outOfStock || adding}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-indigo-600 disabled:bg-stone-200 disabled:text-stone-400 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {outOfStock
              ? t("common.soldOut")
              : adding
                ? t("common.adding")
                : t("common.addToCart")}
          </button>
        </div>
      </div>
    </div>
  );
}
