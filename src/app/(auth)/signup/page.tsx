"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { ThemeToggle } from "@/components/ThemeToggle";

function friendlySignupError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("already registered") || lower.includes("already exists")) {
    return "This email is already registered. Try logging in instead.";
  }
  if (lower.includes("password")) {
    return "Password must be at least 8 characters long.";
  }
  return message;
}

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: authError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
          },
        },
      });

      if (authError) {
        const msg = friendlySignupError(authError.message);
        setError(msg);
        toast.error(msg);
        return;
      }

      if (data.session) {
        toast.success("Account created! Welcome to StudyMate AI.");
        router.push("/dashboard");
        router.refresh();
      } else {
        toast.success(
          "Account created! Check your email to confirm, then log in."
        );
        router.push("/login");
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <ThemeToggle />
      </div>

      <Link
        href="/"
        className="font-display mb-8 flex items-center gap-2.5 text-xl font-bold text-[var(--text)]"
      >
        <span className="brand-mark flex h-10 w-10 items-center justify-center rounded-xl">
          <BookOpen className="h-5 w-5" />
        </span>
        <span>StudyMate AI</span>
      </Link>

      <div className="glass-card w-full max-w-md p-8">
        <h1 className="text-2xl font-bold text-[var(--text)]">
          Create your account
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Start organising your subjects, tasks, and notes in seconds.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div
              className="rounded-xl border px-4 py-3 text-sm"
              style={{
                background: "color-mix(in srgb, var(--hi) 14%, transparent)",
                borderColor: "color-mix(in srgb, var(--hi) 35%, transparent)",
                color: "var(--hi)",
              }}
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="fullName"
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              Full name
            </label>
            <input
              id="fullName"
              type="text"
              autoComplete="name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ayesha Khan"
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-base"
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@university.edu"
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-base"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-base"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-base font-semibold disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[var(--muted)]">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-[var(--accent)] hover:underline"
          >
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
