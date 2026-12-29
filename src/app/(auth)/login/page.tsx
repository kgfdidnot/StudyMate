"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Eye, EyeOff, Loader2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ThemePicker } from "@/components/ThemePicker";

function friendlyAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Wrong email or password. Please try again.";
  }
  if (lower.includes("email not confirmed")) {
    return "Please confirm your email address before logging in.";
  }
  return message;
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Forgot password mode
  const [forgotMode, setForgotMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Please enter both your email and password.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) {
        const msg = friendlyAuthError(authError.message);
        setError(msg);
        toast.error(msg);
        return;
      }

      toast.success("Welcome back!");
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!email.trim()) {
      setError("Please enter your email address first.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/reset-password`;
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        { redirectTo }
      );

      if (resetError) {
        setError(resetError.message);
        toast.error(resetError.message);
        return;
      }

      setResetSent(true);
      toast.success("Password reset link sent! Check your email.");
    } catch {
      setError("Could not send reset email. Please try again.");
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

      <div className="glass-card w-full max-w-md p-7 sm:p-8">
        {forgotMode ? (
          <>
            <button
              type="button"
              onClick={() => {
                setForgotMode(false);
                setResetSent(false);
                setError(null);
              }}
              className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--muted)] hover:text-[var(--text)]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to sign in
            </button>

            <h1 className="text-2xl font-bold text-[var(--text)]">
              Reset password
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Enter your email and we&apos;ll send you a link to set a new
              password.
            </p>

            {resetSent ? (
              <div
                className="mt-6 rounded-xl border px-4 py-3 text-sm"
                style={{
                  background: "color-mix(in srgb, var(--success) 10%, transparent)",
                  borderColor: "color-mix(in srgb, var(--success) 30%, transparent)",
                  color: "var(--success)",
                }}
              >
                Check your inbox for a password reset link. If it doesn&apos;t
                arrive in a minute, check your spam folder.
              </div>
            ) : (
              <form onSubmit={handleForgotPassword} className="mt-6 space-y-4">
                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border px-4 py-3 text-sm"
                    style={{
                      background: "color-mix(in srgb, var(--danger) 10%, transparent)",
                      borderColor: "color-mix(in srgb, var(--danger) 30%, transparent)",
                      color: "var(--danger)",
                    }}
                  >
                    {error}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="reset-email"
                    className="mb-1.5 block text-sm font-medium text-[var(--text)]"
                  >
                    Email
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@university.edu"
                    className="glass-input w-full rounded-xl px-3.5 py-2.5 text-base"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-base font-semibold disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {loading ? "Sending link..." : "Send reset link"}
                </button>
              </form>
            )}
          </>
        ) : (
          <>
            <h1 className="text-2xl font-bold text-[var(--text)]">
              Welcome back
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Sign in to continue studying with your AI tutor.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border px-4 py-3 text-sm"
                  style={{
                    background: "color-mix(in srgb, var(--danger) 10%, transparent)",
                    borderColor: "color-mix(in srgb, var(--danger) 30%, transparent)",
                    color: "var(--danger)",
                  }}
                >
                  {error}
                </div>
              )}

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
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="glass-input w-full rounded-xl px-3.5 py-2.5 pr-11 text-base"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-base font-semibold disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {loading ? "Signing in..." : "Sign in"}
              </button>
            </form>

            {/* Register & Forgot password row */}
            <div className="mt-5 flex items-center justify-between text-sm">
              <Link
                href="/signup"
                className="font-semibold text-[var(--primary)] hover:underline"
              >
                Register
              </Link>
              <button
                type="button"
                onClick={() => {
                  setForgotMode(true);
                  setError(null);
                }}
                className="font-medium text-[var(--muted)] hover:text-[var(--text)] hover:underline"
              >
                Forgot password?
              </button>
            </div>
          </>
        )}

        {/* Theme picker row (matching reference screenshot) */}
        <div className="mt-6 border-t border-[var(--border)] pt-5">
          <ThemePicker />
        </div>
      </div>
    </div>
  );
}
