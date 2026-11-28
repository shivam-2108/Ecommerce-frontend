import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Search,
  SlidersHorizontal,
  X,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  RefreshCw,
} from "lucide-react";
import API, { getErrorMessage } from "../services/api";
import { useLanguage } from "../hooks/useLanguage";
import ProductCard from "../components/ProductCard";
import { ProductGridSkeleton } from "../components/SkeletonLoader";

function CategoryDropdown({ categories, selectedCategory, onSelect, allLabel }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const availableCategories = useMemo(() => {
    if (selectedCategory && !categories.includes(selectedCategory)) {
      return [selectedCategory, ...categories].sort();
    }
    return categories;
  }, [categories, selectedCategory]);

  const displayLabel = selectedCategory || allLabel;

  const handleSelect = (category) => {
    onSelect(category);
    setIsOpen(false);
  };

  return (
    <div ref={dropdownRef} className="relative w-full">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label="Filter by category"
        className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm font-medium bg-stone-50 hover:bg-stone-100/80 border border-stone-200 rounded-xl text-slate-900 transition focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 cursor-pointer"
      >
        <span className="truncate">{displayLabel}</span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 text-slate-500 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <ul
          role="listbox"
          aria-label="Category options"
          className="absolute left-0 right-0 mt-2 z-30 bg-white border border-stone-200 rounded-xl shadow-lg py-1.5 max-h-64 overflow-y-auto"
        >
          <li role="option" aria-selected={!selectedCategory}>
            <button
              type="button"
              onClick={() => handleSelect("")}
              className={`w-full flex items-center justify-between gap-2 text-left px-3.5 py-2.5 text-sm font-medium transition cursor-pointer ${
                !selectedCategory
                  ? "bg-slate-900 text-white"
                  : "text-slate-700 hover:bg-stone-100"
              }`}
            >
              <span className="truncate">{allLabel}</span>
              {!selectedCategory && <Check className="w-4 h-4 shrink-0" />}
            </button>
          </li>

          {availableCategories.map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <li key={cat} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => handleSelect(cat)}
                  className={`w-full flex items-center justify-between gap-2 text-left px-3.5 py-2.5 text-sm font-medium transition cursor-pointer ${
                    isSelected
                      ? "bg-slate-900 text-white"
                      : "text-slate-700 hover:bg-stone-100"
                  }`}
                >
                  <span className="truncate">{cat}</span>
                  {isSelected && <Check className="w-4 h-4 shrink-0" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function Products() {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const SORT_OPTIONS = useMemo(
    () => [
      { value: "", label: t("products.sortDefault") },
      { value: "newest", label: t("products.sortNewest") },
      { value: "priceLowToHigh", label: t("products.sortPriceLow") },
      { value: "priceHighToLow", label: t("products.sortPriceHigh") },
      { value: "rating", label: t("products.sortRating") },
      { value: "discount", label: t("products.sortDiscount") },
    ],
    [t]
  );

  const urlSearch = searchParams.get("search") || "";
  const urlCategory = searchParams.get("category") || "";
  const urlMinPrice = searchParams.get("minPrice") || "";
  const urlMaxPrice = searchParams.get("maxPrice") || "";
  const urlSort = searchParams.get("sort") || "";
  const urlPage = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [minPriceInput, setMinPriceInput] = useState(urlMinPrice);
  const [maxPriceInput, setMaxPriceInput] = useState(urlMaxPrice);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({
    totalProducts: 0,
    currentPage: 1,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setSearchInput(urlSearch);
    setMinPriceInput(urlMinPrice);
    setMaxPriceInput(urlMaxPrice);
  }, [urlSearch, urlMinPrice, urlMaxPrice]);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const { data } = await API.get("/products", { params: { limit: 100 } });
        const unique = Array.from(
          new Set((data.products || []).map((p) => p.category).filter(Boolean))
        ).sort();
        setCategories(unique);
      } catch {
        // Non-blocking
      }
    };
    loadCategories();
  }, []);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const params = {
        page: urlPage,
        limit: 9,
      };
      if (urlSearch) params.search = urlSearch;
      if (urlCategory) params.category = urlCategory;
      if (urlMinPrice !== "") params.minPrice = urlMinPrice;
      if (urlMaxPrice !== "") params.maxPrice = urlMaxPrice;
      if (urlSort) params.sort = urlSort;

      const { data } = await API.get("/products", { params });
      setProducts(data.products || []);
      setPagination({
        totalProducts: data.totalProducts || 0,
        currentPage: data.currentPage || 1,
        totalPages: data.totalPages || 1,
      });
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load products."));
    } finally {
      setLoading(false);
    }
  }, [urlSearch, urlCategory, urlMinPrice, urlMaxPrice, urlSort, urlPage]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const updateParams = (updates, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, val]) => {
      if (val === "" || val === null || val === undefined) {
        next.delete(key);
      } else {
        next.set(key, String(val));
      }
    });
    if (resetPage) {
      next.delete("page");
    }
    setSearchParams(next);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateParams({ search: searchInput.trim() });
  };

  const handlePriceApply = (e) => {
    e.preventDefault();
    updateParams({
      minPrice: minPriceInput.trim(),
      maxPrice: maxPriceInput.trim(),
    });
    setMobileFiltersOpen(false);
  };

  const clearAllFilters = () => {
    setSearchInput("");
    setMinPriceInput("");
    setMaxPriceInput("");
    setSearchParams({});
  };

  const hasActiveFilters = Boolean(
    urlSearch || urlCategory || urlMinPrice || urlMaxPrice || urlSort
  );

  const filterPanel = (
    <div className="space-y-6">
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-3">
          {t("products.category")}
        </h3>
        <CategoryDropdown
          categories={categories}
          selectedCategory={urlCategory}
          allLabel={t("nav.allCategories")}
          onSelect={(cat) => {
            updateParams({ category: cat });
            setMobileFiltersOpen(false);
          }}
        />
      </div>

      <form onSubmit={handlePriceApply} className="pt-4 border-t border-stone-200">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-3">
          {t("products.priceRange")}
        </h3>
        <div className="grid grid-cols-2 gap-2.5 mb-3">
          <div>
            <label className="text-[11px] font-medium text-slate-500">Min</label>
            <input
              type="number"
              min="0"
              value={minPriceInput}
              onChange={(e) => setMinPriceInput(e.target.value)}
              placeholder="0"
              className="w-full mt-1 px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400"
            />
          </div>
          <div>
            <label className="text-[11px] font-medium text-slate-500">Max</label>
            <input
              type="number"
              min="0"
              value={maxPriceInput}
              onChange={(e) => setMaxPriceInput(e.target.value)}
              placeholder="50000"
              className="w-full mt-1 px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400"
            />
          </div>
        </div>
        <button
          type="submit"
          className="w-full py-2 rounded-xl bg-stone-900 hover:bg-indigo-600 text-white text-xs font-semibold transition cursor-pointer"
        >
          {t("products.applyPrice")}
        </button>
      </form>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={clearAllFilters}
          className="w-full py-2.5 rounded-xl border border-stone-300 text-xs font-semibold text-slate-700 hover:bg-stone-100 transition cursor-pointer"
        >
          {t("products.resetFilters")}
        </button>
      )}
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-stone-200">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            {t("products.title")}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {loading
              ? t("products.searching")
              : t("products.showing", {
                  shown: products.length,
                  total: pagination.totalProducts,
                })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 sm:w-64">
            <button
              type="submit"
              aria-label="Search products"
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t("nav.searchPlaceholder")}
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400"
            />
          </form>

          <select
            value={urlSort}
            onChange={(e) => updateParams({ sort: e.target.value })}
            aria-label="Sort products"
            className="px-3.5 py-2.5 text-sm font-medium bg-white border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-200 cursor-pointer"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2.5 text-sm font-semibold bg-white border border-stone-200 rounded-xl cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
          </button>
        </div>
      </div>

      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2 pt-5">
          {urlSearch && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
              Search: &ldquo;{urlSearch}&rdquo;
              <button
                type="button"
                className="cursor-pointer"
                onClick={() => {
                  setSearchInput("");
                  updateParams({ search: "" });
                }}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          )}
          {urlCategory && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
              {t("products.category")}: {urlCategory}
              <button
                type="button"
                className="cursor-pointer"
                onClick={() => updateParams({ category: "" })}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          )}
          {(urlMinPrice || urlMaxPrice) && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
              ₹{urlMinPrice || "0"} – ₹{urlMaxPrice || "∞"}
              <button
                type="button"
                className="cursor-pointer"
                onClick={() => {
                  setMinPriceInput("");
                  setMaxPriceInput("");
                  updateParams({ minPrice: "", maxPrice: "" });
                }}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          )}
          <button
            type="button"
            onClick={clearAllFilters}
            className="text-xs font-semibold text-slate-500 hover:text-slate-900 ml-1 cursor-pointer"
          >
            {t("products.resetFilters")}
          </button>
        </div>
      )}

      {mobileFiltersOpen && (
        <div className="lg:hidden mt-5 bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
          {filterPanel}
        </div>
      )}

      <div className="mt-8 grid lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3">
          <div className="bg-white rounded-2xl border border-stone-200/80 p-6 sticky top-24">
            {filterPanel}
          </div>
        </aside>

        <div className="lg:col-span-9">
          {loading ? (
            <ProductGridSkeleton count={6} />
          ) : error ? (
            <div className="bg-white rounded-2xl border border-rose-200 p-10 text-center space-y-4">
              <p className="text-sm font-medium text-rose-600">{error}</p>
              <button
                type="button"
                onClick={fetchProducts}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-indigo-600 transition cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                {t("common.retry")}
              </button>
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center space-y-4">
              <p className="text-lg font-bold text-slate-900">
                {t("products.noMatches")}
              </p>
              <p className="text-sm text-slate-500">
                {t("products.adjustFilters")}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-indigo-600 transition cursor-pointer"
                >
                  {t("products.resetFilters")}
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>

              {pagination.totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={pagination.currentPage <= 1}
                    onClick={() =>
                      updateParams({ page: pagination.currentPage - 1 }, false)
                    }
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-xl border border-stone-200 bg-white text-sm font-medium text-slate-700 hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Prev
                  </button>

                  {Array.from(
                    { length: pagination.totalPages },
                    (_, i) => i + 1
                  ).map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => updateParams({ page: pageNum }, false)}
                      className={`w-10 h-10 rounded-xl text-sm font-semibold transition cursor-pointer ${
                        pageNum === pagination.currentPage
                          ? "bg-slate-900 text-white"
                          : "bg-white border border-stone-200 text-slate-700 hover:bg-stone-50"
                      }`}
                    >
                      {pageNum}
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={pagination.currentPage >= pagination.totalPages}
                    onClick={() =>
                      updateParams({ page: pagination.currentPage + 1 }, false)
                    }
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-xl border border-stone-200 bg-white text-sm font-medium text-slate-700 hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    Next
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
