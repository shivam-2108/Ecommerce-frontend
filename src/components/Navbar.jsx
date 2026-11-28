import { useState, useRef, useEffect } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  ShoppingBag,
  Heart,
  User,
  Search,
  Menu,
  X,
  LogOut,
  Package,
  ShieldCheck,
  ChevronDown,
  Sparkles,
  Globe,
  Grid,
} from "lucide-react";
import API from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { useCart } from "../hooks/useCart";
import { useWishlist } from "../hooks/useWishlist";
import { useLanguage } from "../hooks/useLanguage";

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { cartCount } = useCart();
  const { wishlistCount } = useWishlist();
  const { language, setLanguage, languages, t } = useLanguage();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [categories, setCategories] = useState([]);

  const dropdownRef = useRef(null);
  const catRef = useRef(null);
  const langRef = useRef(null);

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

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
      if (catRef.current && !catRef.current.contains(e.target)) {
        setCatOpen(false);
      }
      if (langRef.current && !langRef.current.contains(e.target)) {
        setLangOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setMobileOpen(false);
    if (trimmed) {
      navigate(`/products?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate("/products");
    }
  };

  const handleLogout = () => {
    setDropdownOpen(false);
    setMobileOpen(false);
    logout();
    navigate("/");
  };

  const currentLang =
    languages.find((l) => l.code === language) || languages[0];

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
      isActive
        ? "text-slate-900 font-semibold"
        : "text-slate-600 hover:text-slate-900"
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-lg border-b border-stone-200/80 shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-[70px] gap-3">
          {/* Logo */}
          <Link
            to="/"
            className="flex items-center gap-2 shrink-0 group cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shadow-sm group-hover:bg-indigo-600 transition-colors">
              <Sparkles className="w-5 h-5" />
            </div>
            <span className="text-xl font-extrabold tracking-tight text-slate-900">
              Shop<span className="text-indigo-600">Ease</span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-5">
            <NavLink to="/" end className={navLinkClass}>
              {t("nav.home")}
            </NavLink>
            <NavLink to="/products" className={navLinkClass}>
              {t("nav.products")}
            </NavLink>

            {/* Categories Dropdown */}
            <div className="relative" ref={catRef}>
              <button
                type="button"
                onClick={() => setCatOpen((o) => !o)}
                className="inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer"
              >
                {t("nav.categories")}
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    catOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {catOpen && (
                <div className="absolute left-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-stone-200/80 py-2 z-50">
                  <Link
                    to="/products"
                    onClick={() => setCatOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                  >
                    <Grid className="w-3.5 h-3.5" />
                    {t("nav.allCategories")}
                  </Link>
                  <div className="border-t border-stone-100 my-1" />
                  {categories.length === 0 ? (
                    <span className="block px-4 py-2 text-xs text-slate-400">
                      {t("common.loading")}
                    </span>
                  ) : (
                    categories.map((cat) => (
                      <Link
                        key={cat}
                        to={`/products?category=${encodeURIComponent(cat)}`}
                        onClick={() => setCatOpen(false)}
                        className="block px-4 py-2 text-sm text-slate-700 hover:bg-stone-50 hover:text-slate-900 cursor-pointer"
                      >
                        {cat}
                      </Link>
                    ))
                  )}
                </div>
              )}
            </div>

            {isAuthenticated && (
              <>
                <NavLink to="/orders" className={navLinkClass}>
                  {t("nav.orders")}
                </NavLink>
                <NavLink to="/profile" className={navLinkClass}>
                  {t("nav.account")}
                </NavLink>
              </>
            )}

            {isAdmin && (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 text-sm font-semibold px-3 py-1 rounded-full transition-colors cursor-pointer ${
                    isActive
                      ? "bg-indigo-600 text-white"
                      : "bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                  }`
                }
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                {t("nav.admin")}
              </NavLink>
            )}
          </nav>

          {/* Desktop Search */}
          <form
            onSubmit={handleSearch}
            className="hidden xl:flex items-center flex-1 max-w-xs relative"
          >
            <button
              type="submit"
              aria-label="Search products"
              className="absolute left-3.5 text-slate-400 hover:text-slate-600 transition cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("nav.searchPlaceholder")}
              className="w-full pl-10 pr-4 py-2 text-sm bg-stone-100/90 border border-transparent rounded-full focus:bg-white focus:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-100 transition"
            />
          </form>

          {/* Right Side Actions */}
          <div className="flex items-center gap-1.5 sm:gap-3">
            {/* Language Selector */}
            <div className="relative hidden sm:block" ref={langRef}>
              <button
                type="button"
                onClick={() => setLangOpen((o) => !o)}
                aria-label={t("nav.language")}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-stone-200 hover:border-stone-300 bg-white text-xs font-semibold text-slate-700 transition cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 text-indigo-600" />
                <span>{currentLang.nativeLabel}</span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>
              {langOpen && (
                <div className="absolute right-0 mt-2 w-40 bg-white rounded-2xl shadow-xl border border-stone-200/80 py-1.5 z-50">
                  {languages.map((lang) => (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => {
                        setLanguage(lang.code);
                        setLangOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium text-left transition cursor-pointer ${
                        language === lang.code
                          ? "bg-indigo-50 text-indigo-700 font-bold"
                          : "text-slate-700 hover:bg-stone-50"
                      }`}
                    >
                      <span>{lang.nativeLabel}</span>
                      <span className="text-[10px] text-slate-400">
                        {lang.label}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Account / Auth */}
            {isAuthenticated ? (
              <div className="relative hidden sm:block" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setDropdownOpen((o) => !o)}
                  className="flex items-center gap-2 pl-1.5 pr-2.5 py-1.5 rounded-full border border-stone-200 hover:border-stone-300 bg-white transition cursor-pointer"
                >
                  <div className="w-7 h-7 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center uppercase">
                    {user?.name?.charAt(0) || "U"}
                  </div>
                  <span className="text-xs font-semibold text-slate-800 max-w-[84px] truncate">
                    {user?.name?.split(" ")[0]}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                </button>

                {dropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-stone-200/80 py-2 z-50">
                    <div className="px-4 py-2.5 border-b border-stone-100">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {user?.name}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {user?.email}
                      </p>
                    </div>
                    <Link
                      to="/profile"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-stone-50 cursor-pointer"
                    >
                      <User className="w-4 h-4 text-slate-400" />
                      {t("nav.myProfile")}
                    </Link>
                    <Link
                      to="/orders"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-stone-50 cursor-pointer"
                    >
                      <Package className="w-4 h-4 text-slate-400" />
                      {t("nav.myOrders")}
                    </Link>
                    <Link
                      to="/wishlist"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-stone-50 cursor-pointer"
                    >
                      <Heart className="w-4 h-4 text-slate-400" />
                      {t("nav.wishlist")}
                    </Link>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-indigo-700 font-medium hover:bg-indigo-50 cursor-pointer"
                      >
                        <ShieldCheck className="w-4 h-4 text-indigo-500" />
                        {t("nav.adminDashboard")}
                      </Link>
                    )}
                    <div className="border-t border-stone-100 mt-1 pt-1">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-rose-600 hover:bg-rose-50 text-left cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        {t("nav.signOut")}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-1.5">
                <Link
                  to="/login"
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 rounded-full hover:bg-stone-100 transition cursor-pointer"
                >
                  {t("nav.signIn")}
                </Link>
                <Link
                  to="/register"
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-indigo-600 rounded-full transition shadow-sm cursor-pointer"
                >
                  {t("nav.register")}
                </Link>
              </div>
            )}

            {/* Wishlist Icon with Label Below (Top-Right) */}
            <Link
              to="/wishlist"
              className="relative flex flex-col items-center justify-center px-2 py-1 rounded-xl text-slate-700 hover:bg-stone-100 hover:text-rose-600 transition cursor-pointer group"
              aria-label={t("nav.wishlist")}
            >
              <div className="relative">
                <Heart className="w-5 h-5" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                    {wishlistCount > 99 ? "99+" : wishlistCount}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-semibold leading-tight mt-0.5">
                {t("nav.wishlist")}
              </span>
            </Link>

            {/* Cart Icon with Label Below (Top-Right) */}
            <Link
              to="/cart"
              className="relative flex flex-col items-center justify-center px-2 py-1 rounded-xl text-slate-700 hover:bg-stone-100 hover:text-indigo-600 transition cursor-pointer group"
              aria-label={t("nav.cart")}
            >
              <div className="relative">
                <ShoppingBag className="w-5 h-5" />
                {cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-[17px] h-[17px] px-1 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-semibold leading-tight mt-0.5">
                {t("nav.cart")}
              </span>
            </Link>

            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-stone-100 cursor-pointer"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="md:hidden py-4 border-t border-stone-200 space-y-4">
            <form onSubmit={handleSearch} className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("nav.searchPlaceholder")}
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-stone-100 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </form>

            {/* Mobile Language Selector */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <Globe className="w-4 h-4 text-indigo-600 shrink-0" />
              {languages.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setLanguage(lang.code)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold shrink-0 cursor-pointer ${
                    language === lang.code
                      ? "bg-slate-900 text-white"
                      : "bg-stone-100 text-slate-700"
                  }`}
                >
                  {lang.nativeLabel}
                </button>
              ))}
            </div>

            <div className="flex flex-col space-y-1">
              <Link
                to="/"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-stone-100 cursor-pointer"
              >
                {t("nav.home")}
              </Link>
              <Link
                to="/products"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-stone-100 cursor-pointer"
              >
                {t("nav.products")}
              </Link>
              {categories.length > 0 && (
                <div className="px-3 py-2">
                  <p className="text-xs font-bold uppercase text-slate-400 mb-2">
                    {t("nav.categories")}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {categories.slice(0, 6).map((cat) => (
                      <Link
                        key={cat}
                        to={`/products?category=${encodeURIComponent(cat)}`}
                        onClick={() => setMobileOpen(false)}
                        className="px-2.5 py-1 rounded-full bg-stone-100 text-xs font-medium text-slate-700 cursor-pointer"
                      >
                        {cat}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              <Link
                to="/wishlist"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-stone-100 cursor-pointer"
              >
                {t("nav.wishlist")} ({wishlistCount})
              </Link>
              <Link
                to="/cart"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-stone-100 cursor-pointer"
              >
                {t("nav.cart")} ({cartCount})
              </Link>

              {isAuthenticated ? (
                <>
                  <Link
                    to="/orders"
                    onClick={() => setMobileOpen(false)}
                    className="px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-stone-100 cursor-pointer"
                  >
                    {t("nav.myOrders")}
                  </Link>
                  <Link
                    to="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-stone-100 cursor-pointer"
                  >
                    {t("nav.account")} ({user?.name})
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileOpen(false)}
                      className="px-3 py-2 rounded-lg text-sm font-semibold text-indigo-700 bg-indigo-50 cursor-pointer"
                    >
                      {t("nav.adminDashboard")}
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="px-3 py-2 rounded-lg text-sm font-medium text-rose-600 hover:bg-rose-50 text-left cursor-pointer"
                  >
                    {t("nav.signOut")}
                  </button>
                </>
              ) : (
                <div className="flex gap-2 pt-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center py-2.5 text-sm font-medium border border-stone-300 rounded-xl cursor-pointer"
                  >
                    {t("nav.signIn")}
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center py-2.5 text-sm font-semibold text-white bg-slate-900 rounded-xl cursor-pointer"
                  >
                    {t("nav.register")}
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
