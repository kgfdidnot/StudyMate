export default function DashboardLoading() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <div className="glass-inner h-9 w-56 animate-pulse rounded-xl" />
          <div className="glass-inner h-4 w-72 animate-pulse rounded-lg" />
        </div>
        <div className="flex gap-2.5">
          <div className="glass-inner h-11 w-28 animate-pulse rounded-xl" />
          <div className="glass-inner h-11 w-28 animate-pulse rounded-xl" />
          <div className="glass-inner h-11 w-24 animate-pulse rounded-xl" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="glass-card h-36 animate-pulse p-5" />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.9fr_1fr]">
        <div className="glass-card h-72 animate-pulse p-6" />
        <div className="glass-card h-72 animate-pulse p-6" />
      </div>
    </div>
  );
}
