export function ProductGridSkeleton({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white rounded-2xl border border-stone-200 overflow-hidden animate-pulse"
        >
          <div className="aspect-[4/3] bg-stone-200" />
          <div className="p-5 space-y-3">
            <div className="h-3 w-20 bg-stone-200 rounded" />
            <div className="h-5 w-3/4 bg-stone-200 rounded" />
            <div className="h-3 w-full bg-stone-200 rounded" />
            <div className="pt-3 flex items-center justify-between">
              <div className="h-6 w-20 bg-stone-200 rounded" />
              <div className="h-9 w-24 bg-stone-200 rounded-xl" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function PageSpinner({ label = "Loading..." }) {
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3 text-slate-500">
      <div className="w-9 h-9 rounded-full border-3 border-stone-200 border-t-indigo-600 animate-spin" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}
