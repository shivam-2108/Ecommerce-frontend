import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Minus,
  Plus,
  Trash2,
  ShoppingBag,
  ArrowRight,
  Package,
  Truck,
} from "lucide-react";
import { useCart } from "../hooks/useCart";
import { useLanguage } from "../hooks/useLanguage";
import {
  FREE_DELIVERY_THRESHOLD,
  formatCurrency,
  getProductImage,
  getProductPricing,
} from "../services/api";
import { PageSpinner } from "../components/SkeletonLoader";

export default function Cart() {
  const {
    items,
    cartCount,
    mrpTotal,
    subtotal,
    productDiscountSavings,
    deliveryCharge,
    freeDeliveryRemaining,
    estimatedTotal,
    loading,
    updateQuantity,
    removeFromCart,
  } = useCart();
  const { t } = useLanguage();
  const [busyId, setBusyId] = useState(null);

  const handleQty = async (productId, nextQty) => {
    if (nextQty < 1) return;
    setBusyId(productId);
    await updateQuantity(productId, nextQty);
    setBusyId(null);
  };

  const handleRemove = async (productId) => {
    setBusyId(productId);
    await removeFromCart(productId);
    setBusyId(null);
  };

  if (loading && items.length === 0) {
    return <PageSpinner label={t("common.loading")} />;
  }

  const deliveryProgressPct = Math.min(
    100,
    Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100)
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-center justify-between pb-6 border-b border-stone-200">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            {t("cart.title")}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {t("cart.itemsInBag", { count: cartCount })}
          </p>
        </div>
        <Link
          to="/products"
          className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
        >
          {t("cart.continueShopping")}
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="mt-12 bg-white rounded-3xl border border-stone-200 p-12 text-center max-w-xl mx-auto space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-stone-100 text-slate-400 flex items-center justify-center mx-auto">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            {t("cart.emptyTitle")}
          </h2>
          <p className="text-sm text-slate-500">{t("cart.emptySubtitle")}</p>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-sm font-semibold transition cursor-pointer"
          >
            {t("cart.browseProducts")}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid lg:grid-cols-12 gap-8 items-start">
          {/* Items */}
          <div className="lg:col-span-8 space-y-4">
            {/* Free Delivery Progress Banner */}
            <div className="bg-white rounded-2xl border border-stone-200/80 p-4 space-y-2.5">
              <div className="flex items-center gap-2.5 text-xs font-semibold">
                <Truck
                  className={`w-4 h-4 shrink-0 ${
                    freeDeliveryRemaining === 0
                      ? "text-emerald-600"
                      : "text-indigo-600"
                  }`}
                />
                <span
                  className={
                    freeDeliveryRemaining === 0
                      ? "text-emerald-700"
                      : "text-slate-700"
                  }
                >
                  {freeDeliveryRemaining === 0
                    ? t("common.freeDeliveryUnlocked")
                    : t("common.addMoreForFreeDelivery", {
                        amount: formatCurrency(freeDeliveryRemaining),
                      })}
                </span>
              </div>
              <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    freeDeliveryRemaining === 0
                      ? "bg-emerald-500"
                      : "bg-indigo-600"
                  }`}
                  style={{ width: `${deliveryProgressPct}%` }}
                />
              </div>
            </div>

            {items.map((item) => {
              const product = item.product;
              const imgUrl = getProductImage(product);
              const isBusy = busyId === product._id;
              const maxStock = product.stock ?? 99;
              const pricing = getProductPricing(product);

              return (
                <div
                  key={item._id || product._id}
                  className="bg-white rounded-2xl border border-stone-200/80 p-4 sm:p-5 flex flex-col sm:flex-row gap-5 items-start sm:items-center"
                >
                  <Link
                    to={`/products/${product._id}`}
                    className="w-24 h-24 rounded-xl bg-stone-100 overflow-hidden shrink-0 flex items-center justify-center relative cursor-pointer"
                  >
                    {imgUrl ? (
                      <img
                        src={imgUrl}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Package className="w-8 h-8 text-stone-400" />
                    )}
                    {pricing.hasDiscount && (
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-bold">
                        {pricing.discountPercentage}%
                      </span>
                    )}
                  </Link>

                  <div className="flex-1 min-w-0 space-y-1">
                    <p className="text-xs font-semibold text-indigo-600">
                      {product.category}
                      {product.brand ? ` • ${product.brand}` : ""}
                    </p>
                    <Link
                      to={`/products/${product._id}`}
                      className="text-base font-bold text-slate-900 hover:text-indigo-600 transition block truncate cursor-pointer"
                    >
                      {product.name}
                    </Link>
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {formatCurrency(pricing.sellingPrice)}
                      </span>
                      {pricing.hasDiscount && (
                        <>
                          <span className="text-xs text-slate-400 line-through">
                            {formatCurrency(pricing.originalPrice)}
                          </span>
                          <span className="text-xs font-semibold text-emerald-600">
                            {pricing.discountPercentage}% {t("common.off")}
                          </span>
                        </>
                      )}
                    </div>
                    {product.stock <= 0 ? (
                      <p className="text-xs text-rose-600 font-semibold">
                        {t("common.outOfStock")}
                      </p>
                    ) : (
                      product.stock <= 5 && (
                        <p className="text-xs text-amber-600 font-medium">
                          {t("common.onlyLeft", { count: product.stock })}
                        </p>
                      )
                    )}
                  </div>

                  <div className="flex items-center justify-between w-full sm:w-auto gap-5">
                    <div className="inline-flex items-center rounded-xl border border-stone-200 bg-stone-50">
                      <button
                        type="button"
                        disabled={isBusy || item.quantity <= 1}
                        onClick={() => handleQty(product._id, item.quantity - 1)}
                        className="p-2 text-slate-700 hover:bg-stone-200/60 disabled:opacity-40 rounded-l-xl cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 text-sm font-bold min-w-[34px] text-center">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={isBusy || item.quantity >= maxStock}
                        onClick={() => handleQty(product._id, item.quantity + 1)}
                        className="p-2 text-slate-700 hover:bg-stone-200/60 disabled:opacity-40 rounded-r-xl cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right min-w-[84px]">
                      <p className="text-base font-extrabold text-slate-900">
                        {formatCurrency(pricing.sellingPrice * item.quantity)}
                      </p>
                      {pricing.hasDiscount && (
                        <p className="text-[11px] text-slate-400 line-through">
                          {formatCurrency(pricing.originalPrice * item.quantity)}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleRemove(product._id)}
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Summary */}
          <div className="lg:col-span-4 bg-white rounded-3xl border border-stone-200/80 p-6 space-y-5 sticky top-24">
            <h2 className="text-lg font-extrabold text-slate-900">
              {t("cart.orderSummary")}
            </h2>

            <div className="space-y-3 text-sm border-b border-stone-100 pb-4">
              {productDiscountSavings > 0 && (
                <>
                  <div className="flex justify-between text-slate-600">
                    <span>{t("cart.mrpTotal")}</span>
                    <span className="font-medium text-slate-700">
                      {formatCurrency(mrpTotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-emerald-600 font-semibold">
                    <span>{t("cart.productDiscount")}</span>
                    <span>-{formatCurrency(productDiscountSavings)}</span>
                  </div>
                </>
              )}

              <div className="flex justify-between text-slate-600">
                <span>
                  {t("common.subtotal")} ({cartCount})
                </span>
                <span className="font-semibold text-slate-900">
                  {formatCurrency(subtotal)}
                </span>
              </div>

              <div className="flex justify-between text-slate-600">
                <span>{t("common.deliveryCharge")}</span>
                {deliveryCharge === 0 ? (
                  <span className="font-bold text-emerald-600">
                    {t("common.free")}
                  </span>
                ) : (
                  <span className="font-semibold text-slate-900">
                    {formatCurrency(deliveryCharge)}
                  </span>
                )}
              </div>
            </div>

            <div className="flex justify-between items-center text-base font-extrabold text-slate-900">
              <span>{t("common.totalPayable")}</span>
              <span className="text-xl">{formatCurrency(estimatedTotal)}</span>
            </div>

            {productDiscountSavings > 0 && (
              <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/70 rounded-xl px-3 py-2 text-center">
                {t("common.saveAmount", {
                  amount: formatCurrency(productDiscountSavings),
                })}
              </p>
            )}

            <Link
              to="/checkout"
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white font-semibold text-sm transition shadow-sm cursor-pointer"
            >
              {t("cart.proceedToCheckout")}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
