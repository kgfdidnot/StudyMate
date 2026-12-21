export default function TasksLoading() {
  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <div className="space-y-2">
          <div className="glass-inner h-9 w-32 animate-pulse rounded-xl" />
          <div className="glass-inner h-4 w-64 animate-pulse rounded-lg" />
        </div>
        <div className="glass-inner h-11 w-28 animate-pulse rounded-xl" />
      </div>
      <div className="mt-5 flex gap-3">
        <div className="glass-inner h-10 w-32 animate-pulse rounded-xl" />
        <div className="glass-inner h-10 w-32 animate-pulse rounded-xl" />
      </div>
      <div className="mt-6 space-y-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="glass-card h-20 animate-pulse" />
        ))}
      </div>
    </div>
  );
}
