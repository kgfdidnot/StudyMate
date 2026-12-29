"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Loader2, LogOut, Save, Sun, Moon, Monitor } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { ThemePicker } from "@/components/ThemePicker";

export default function SettingsPage() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  const [fullName, setFullName] = useState("");
  const [educationLevel, setEducationLevel] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    async function loadProfile() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      setEmail(user.email ?? "");

      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, education_level")
        .eq("id", user.id)
        .single();

      setFullName(
        profile?.full_name ||
          (user.user_metadata?.full_name as string | undefined) ||
          ""
      );
      setEducationLevel(profile?.education_level || "");
      setLoading(false);
    }
    loadProfile();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim()) {
      toast.error("Name is required.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not logged in");

      const { error } = await supabase.from("profiles").upsert({
        id: user.id,
        full_name: fullName.trim(),
        education_level: educationLevel.trim() || null,
      });

      if (error) throw error;
      toast.success("Profile updated!");
      router.refresh();
    } catch {
      toast.error("Could not update profile.");
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    toast.success("Logged out");
    router.push("/login");
    router.refresh();
  }

  const modeOptions = [
    { id: "light", label: "Day", icon: Sun },
    { id: "dark", label: "Night", icon: Moon },
    { id: "system", label: "System", icon: Monitor },
  ];

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-[var(--text)]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Personalise your appearance and profile details.
        </p>
      </div>

      {/* Appearance */}
      <section className="glass-card p-6">
        <h2 className="text-lg font-semibold text-[var(--text)]">Appearance</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Choose your accent colour and Day or Night mode. Saved in this browser.
        </p>

        <div className="mt-5 space-y-5">
          <ThemePicker />

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-5">
            <span className="text-sm font-medium text-[var(--muted)]">Mode</span>
            <div
              role="group"
              aria-label="Colour mode"
              className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-2)] p-1"
            >
              {modeOptions.map(({ id, label, icon: Icon }) => {
                const active = mounted && theme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTheme(id)}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] ${
                      active
                        ? "btn-primary"
                        : "text-[var(--muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Profile */}
      <section className="glass-card p-6">
        <h2 className="text-lg font-semibold text-[var(--text)]">Profile</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Helps the AI tutor tailor explanations to your level.
        </p>

        {loading ? (
          <div className="glass-inner mt-5 h-48 animate-pulse rounded-xl" />
        ) : (
          <form onSubmit={handleSave} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="settings-email"
                className="mb-1.5 block text-sm font-medium text-[var(--text)]"
              >
                Email
              </label>
              <input
                id="settings-email"
                type="email"
                value={email}
                disabled
                className="glass-inner w-full rounded-xl px-3.5 py-2.5 text-sm text-[var(--muted)]"
              />
            </div>

            <div>
              <label
                htmlFor="settings-name"
                className="mb-1.5 block text-sm font-medium text-[var(--text)]"
              >
                Full name
              </label>
              <input
                id="settings-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your name"
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-base"
              />
            </div>

            <div>
              <label
                htmlFor="settings-edu"
                className="mb-1.5 block text-sm font-medium text-[var(--text)]"
              >
                Education level (optional)
              </label>
              <input
                id="settings-edu"
                type="text"
                value={educationLevel}
                onChange={(e) => setEducationLevel(e.target.value)}
                placeholder="e.g. University Sophomore, High School, CS Undergraduate"
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-base"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="btn-primary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save changes
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition hover:bg-rose-500/10"
                style={{
                  borderColor: "color-mix(in srgb, var(--danger) 35%, transparent)",
                  color: "var(--danger)",
                }}
              >
                <LogOut className="h-4 w-4" />
                Log out
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
