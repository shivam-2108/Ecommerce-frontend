import { Link } from "react-router-dom";
import { Sparkles, ShieldCheck, Truck, CreditCard } from "lucide-react";
import { useLanguage } from "../hooks/useLanguage";

const CURRENT_YEAR = new Date().getFullYear();

export default function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="bg-slate-950 text-slate-300 mt-auto border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-2 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5 cursor-pointer">
              <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <span className="text-xl font-extrabold tracking-tight text-white">
                Shop<span className="text-indigo-400">Ease</span>
              </span>
            </Link>
            <p className="text-sm text-slate-400 max-w-md leading-relaxed">
              {t("home.heroSubtitle")}
            </p>
            <div className="flex flex-wrap gap-4 pt-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                Verified Checkout
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-indigo-400" />
                Razorpay &amp; COD
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-sky-400" />
                Free Delivery ₹200+
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Storefront
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/" className="hover:text-white transition cursor-pointer">
                  {t("nav.home")}
                </Link>
              </li>
              <li>
                <Link to="/products" className="hover:text-white transition cursor-pointer">
                  {t("nav.products")}
                </Link>
              </li>
              <li>
                <Link
                  to="/products?sort=newest"
                  className="hover:text-white transition cursor-pointer"
                >
                  {t("home.newArrivals")}
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="hover:text-white transition cursor-pointer">
                  {t("nav.wishlist")}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              {t("nav.account")}
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/cart" className="hover:text-white transition cursor-pointer">
                  {t("nav.cart")}
                </Link>
              </li>
              <li>
                <Link to="/orders" className="hover:text-white transition cursor-pointer">
                  {t("nav.myOrders")}
                </Link>
              </li>
              <li>
                <Link to="/profile" className="hover:text-white transition cursor-pointer">
                  {t("nav.myProfile")}
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition cursor-pointer">
                  {t("nav.signIn")}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-800/80 mt-12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {CURRENT_YEAR} ShopEase. All rights reserved.</p>
          <p>Crafted for seamless modern shopping.</p>
        </div>
      </div>
    </footer>
  );
}
