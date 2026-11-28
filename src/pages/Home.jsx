import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ShieldCheck,
  Truck,
  Sparkles,
  Tag,
  RefreshCw,
  ShoppingBag,
} from "lucide-react";
import API, {
  formatCurrency,
  getErrorMessage,
  getProductImage,
  getProductPricing,
} from "../services/api";
import { useLanguage } from "../hooks/useLanguage";
import ProductCard from "../components/ProductCard";
import { ProductGridSkeleton } from "../components/SkeletonLoader";

export default function Home() {
  const { t } = useLanguage();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchFeatured = async () => {
    try {
      setLoading(true);
      setError("");
      const { data } = await API.get("/products", {
        params: { limit: 12, sort: "newest" },
      });
      setProducts(data.products || []);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load products right now."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeatured();
  }, []);

  const categories = useMemo(() => {
    const set = new Set();
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set).slice(0, 8);
  }, [products]);

  const heroSpotlight = products[0];
  const heroPricing = getProductPricing(heroSpotlight);

  return (
    <div className="space-y-16 pb-20">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(79,70,229,0.28),_transparent_55%),radial-gradient(circle_at_bottom_left,_rgba(16,185,129,0.14),_transparent_50%)]" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold tracking-wide text-indigo-200">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              {t("home.badge")}
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08]">
              {t("home.heroTitle")}{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-sky-200 to-emerald-300">
                {t("home.heroHighlight")}
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-300 max-w-xl leading-relaxed">
              {t("home.heroSubtitle")}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white text-slate-950 font-semibold text-sm hover:bg-indigo-50 transition shadow-lg shadow-white/10 cursor-pointer"
              >
                {t("home.shopCollection")}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/products?sort=newest"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-sm transition cursor-pointer"
              >
                {t("home.newArrivals")}
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-6 pt-6 border-t border-white/10 max-w-lg">
              <div>
                <p className="text-2xl font-extrabold text-white">50%</p>
                <p className="text-xs text-slate-400 mt-0.5">Max Deals Off</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-white">₹200+</p>
                <p className="text-xs text-slate-400 mt-0.5">Free Delivery</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-white">COD</p>
                <p className="text-xs text-slate-400 mt-0.5">&amp; Razorpay Pay</p>
              </div>
            </div>
          </div>

          {/* Spotlight Card */}
          <div className="lg:col-span-5">
            {heroSpotlight ? (
              <Link
                to={`/products/${heroSpotlight._id}`}
                className="block group bg-white/10 backdrop-blur-md border border-white/15 rounded-3xl p-5 hover:bg-white/15 transition cursor-pointer"
              >
                <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-slate-900 mb-4 relative">
                  {getProductImage(heroSpotlight) ? (
                    <img
                      src={getProductImage(heroSpotlight)}
                      alt={heroSpotlight.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-500">
                      <ShoppingBag className="w-12 h-12" />
                    </div>
                  )}
                  <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-slate-950/75 backdrop-blur-sm text-xs font-semibold text-white">
                    Featured Drop
                  </span>
                  {heroPricing.hasDiscount && (
                    <span className="absolute top-3 right-3 px-3 py-1 rounded-full bg-emerald-500 text-xs font-extrabold text-white">
                      {heroPricing.discountPercentage}% {t("common.off")}
                    </span>
                  )}
                </div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                      {heroSpotlight.category}
                    </p>
                    <h3 className="text-lg font-bold text-white mt-0.5 line-clamp-1">
                      {heroSpotlight.name}
                    </h3>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-lg font-extrabold text-emerald-300 block">
                      {formatCurrency(heroPricing.sellingPrice)}
                    </span>
                    {heroPricing.hasDiscount && (
                      <span className="text-xs text-slate-400 line-through">
                        {formatCurrency(heroPricing.originalPrice)}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            ) : (
              <div className="bg-white/5 border border-white/10 rounded-3xl p-8 text-center space-y-3">
                <ShoppingBag className="w-12 h-12 text-indigo-300 mx-auto" />
                <p className="text-sm text-slate-300">
                  Explore our latest curated arrivals in the catalog.
                </p>
                <Link
                  to="/products"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-300 hover:text-indigo-200 cursor-pointer"
                >
                  {t("home.viewCatalog")} <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Value Props */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="bg-white rounded-2xl border border-stone-200/80 p-6 flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                Free Delivery ₹200+
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                {t("productDetails.freeDeliveryNote")}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200/80 p-6 flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Secure Payments</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Pay seamlessly online via Razorpay or opt for Cash on Delivery.
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200/80 p-6 flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Tag className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                Deals &amp; Coupons
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Automatic product discounts up to 50% OFF plus exclusive promo codes.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Category Pills */}
      {categories.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              {t("home.browseByCategory")}
            </h2>
            <Link
              to="/products"
              className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1 cursor-pointer"
            >
              {t("home.allCategories")} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="flex flex-wrap gap-3">
            {categories.map((cat) => (
              <Link
                key={cat}
                to={`/products?category=${encodeURIComponent(cat)}`}
                className="px-5 py-2.5 rounded-full bg-white border border-stone-200 text-sm font-semibold text-slate-700 hover:border-indigo-500 hover:text-indigo-600 hover:bg-indigo-50/40 transition shadow-xs cursor-pointer"
              >
                {cat}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              {t("home.handpicked")}
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
              {t("home.featuredProducts")}
            </h2>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 hover:text-indigo-600 transition cursor-pointer"
          >
            {t("home.viewCatalog")}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <ProductGridSkeleton count={6} />
        ) : error ? (
          <div className="bg-white rounded-2xl border border-rose-200 p-10 text-center space-y-4">
            <p className="text-sm font-medium text-rose-600">{error}</p>
            <button
              type="button"
              onClick={fetchFeatured}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-indigo-600 transition cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              {t("common.retry")}
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center">
            <p className="text-slate-600 font-medium">
              No products are currently listed. Check back soon!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.slice(0, 6).map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
