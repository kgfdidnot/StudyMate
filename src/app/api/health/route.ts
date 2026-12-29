import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  const openrouterKeyPresent = Boolean(process.env.OPENROUTER_API_KEY);
  const modelConfigured = Boolean(process.env.OPENROUTER_MODEL);

  const ok = supabaseConfigured && openrouterKeyPresent && modelConfigured;

  return NextResponse.json(
    {
      ok,
      supabaseConfigured,
      openrouterKeyPresent,
      modelConfigured,
    },
    { status: ok ? 200 : 503 }
  );
}
