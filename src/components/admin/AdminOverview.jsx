import {
  IndianRupee,
  ShoppingBag,
  Package,
  Users,
  Clock,
  CheckCircle2,
  RotateCcw,
  MessageSquare,
} from "lucide-react";
import { formatCurrency } from "../../services/api";

export default function AdminOverview({ stats, loading, onNavigateTab }) {
  const cards = [
    {
      label: "Total Revenue",
      value: formatCurrency(stats?.totalRevenue || 0),
      icon: IndianRupee,
      color: "bg-emerald-50 text-emerald-600",
      tab: "orders",
    },
    {
      label: "Total Orders",
      value: stats?.totalOrders ?? 0,
      icon: ShoppingBag,
      color: "bg-indigo-50 text-indigo-600",
      tab: "orders",
    },
    {
      label: "Total Products",
      value: stats?.totalProducts ?? 0,
      icon: Package,
      color: "bg-sky-50 text-sky-600",
      tab: "products",
    },
    {
      label: "Registered Users",
      value: stats?.totalUsers ?? 0,
      icon: Users,
      color: "bg-violet-50 text-violet-600",
      tab: null,
    },
    {
      label: "Active / Pending Orders",
      value: stats?.pendingOrders ?? 0,
      icon: Clock,
      color: "bg-amber-50 text-amber-600",
      tab: "orders",
    },
    {
      label: "Delivered Orders",
      value: stats?.deliveredOrders ?? 0,
      icon: CheckCircle2,
      color: "bg-teal-50 text-teal-600",
      tab: "orders",
    },
    {
      label: "Pending Refunds",
      value: stats?.pendingRefunds ?? 0,
      icon: RotateCcw,
      color: "bg-rose-50 text-rose-600",
      tab: "orders",
    },
    {
      label: "Customer Reviews",
      value: stats?.totalReviews ?? 0,
      icon: MessageSquare,
      color: "bg-purple-50 text-purple-600",
      tab: "reviews",
    },
  ];

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="h-28 bg-white rounded-2xl border border-stone-200 animate-pulse"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      {cards.map((card) => {
        const Icon = card.icon;
        const clickable = Boolean(card.tab && onNavigateTab);
        return (
          <div
            key={card.label}
            onClick={() => clickable && onNavigateTab(card.tab)}
            className={`bg-white rounded-2xl border border-stone-200/80 p-6 flex items-center justify-between gap-4 shadow-xs ${
              clickable
                ? "hover:border-indigo-300 hover:shadow-md transition cursor-pointer"
                : ""
            }`}
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {card.label}
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1.5">
                {card.value}
              </p>
            </div>
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${card.color}`}
            >
              <Icon className="w-6 h-6" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
