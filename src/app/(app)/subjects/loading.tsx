export default function SubjectsLoading() {
  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <div className="space-y-2">
          <div className="glass-inner h-9 w-40 animate-pulse rounded-xl" />
          <div className="glass-inner h-4 w-64 animate-pulse rounded-lg" />
        </div>
        <div className="glass-inner h-11 w-32 animate-pulse rounded-xl" />
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="glass-card h-36 animate-pulse p-5" />
        ))}
      </div>
    </div>
  );
}
