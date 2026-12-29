import Link from "next/link";
import { BookOpen, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <div className="brand-mark mb-6 flex h-12 w-12 items-center justify-center rounded-2xl">
        <BookOpen className="h-6 w-6" />
      </div>
      <h1 className="text-4xl font-bold text-[var(--text)]">Page not found</h1>
      <p className="mt-2 max-w-md text-base text-[var(--muted)]">
        We couldn&apos;t find the page you were looking for. It may have moved
        or been deleted.
      </p>
      <Link
        href="/"
        className="btn-primary mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to home
      </Link>
    </div>
  );
}
