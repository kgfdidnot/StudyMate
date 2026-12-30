import { redirect } from "next/navigation";
import { getCachedProfile, getCachedUser } from "@/lib/supabase/auth-cache";
import { AppShell } from "@/components/AppShell";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCachedUser();

  if (!user) {
    redirect("/login");
  }

  const profile = await getCachedProfile(user.id);

  const userName =
    profile?.full_name ||
    (user.user_metadata?.full_name as string | undefined) ||
    "";

  return (
    <AppShell userName={userName} userEmail={user.email ?? ""}>
      {children}
    </AppShell>
  );
}
