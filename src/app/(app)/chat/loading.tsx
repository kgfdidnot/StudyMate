export default function ChatLoading() {
  return (
    <div className="flex h-[calc(100vh-9.5rem)] flex-col gap-4 md:flex-row">
      <div className="glass-card h-24 w-full shrink-0 animate-pulse md:h-full md:w-64" />
      <div className="glass-card flex-1 animate-pulse" />
    </div>
  );
}
