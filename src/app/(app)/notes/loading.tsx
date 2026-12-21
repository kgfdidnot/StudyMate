export default function NotesLoading() {
  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <div className="space-y-2">
          <div className="glass-inner h-9 w-32 animate-pulse rounded-xl" />
          <div className="glass-inner h-4 w-72 animate-pulse rounded-lg" />
        </div>
        <div className="glass-inner h-11 w-28 animate-pulse rounded-xl" />
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="glass-card h-64 animate-pulse" />
        <div className="glass-card h-64 animate-pulse lg:col-span-2" />
      </div>
    </div>
  );
}
