import { useCallback, useEffect, useState } from "react";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Tag,
  ShieldCheck,
  Truck,
  MessageSquare,
} from "lucide-react";
import API, { getErrorMessage } from "../services/api";
import { useToast } from "../hooks/useToast";
import AdminOverview from "../components/admin/AdminOverview";
import AdminProducts from "../components/admin/AdminProducts";
import AdminOrders from "../components/admin/AdminOrders";
import AdminCoupons from "../components/admin/AdminCoupons";
import AdminDeliveryPartners from "../components/admin/AdminDeliveryPartners";
import AdminReviews from "../components/admin/AdminReviews";

const TABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "products", label: "Products", icon: Package },
  { id: "orders", label: "Orders", icon: ShoppingCart },
  { id: "delivery", label: "Delivery Partners", icon: Truck },
  { id: "coupons", label: "Coupons", icon: Tag },
  { id: "reviews", label: "Reviews", icon: MessageSquare },
];

export default function AdminDashboard() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("overview");
  const [stats, setStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);

  const fetchStats = useCallback(async () => {
    try {
      setLoadingStats(true);
      const { data } = await API.get("/admin/dashboard");
      setStats(data.stats);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load admin statistics."));
    } finally {
      setLoadingStats(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-stone-200">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600 mb-1">
            <ShieldCheck className="w-4 h-4" />
            Admin Console
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            Store Management
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                  active
                    ? "bg-slate-900 text-white shadow-sm"
                    : "bg-white border border-stone-200 text-slate-600 hover:bg-stone-50"
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === "overview" && (
        <AdminOverview
          stats={stats}
          loading={loadingStats}
          onNavigateTab={setActiveTab}
        />
      )}
      {activeTab === "products" && <AdminProducts onStatsChange={fetchStats} />}
      {activeTab === "orders" && <AdminOrders onStatsChange={fetchStats} />}
      {activeTab === "delivery" && <AdminDeliveryPartners />}
      {activeTab === "coupons" && <AdminCoupons />}
      {activeTab === "reviews" && <AdminReviews onStatsChange={fetchStats} />}
    </div>
  );
}
