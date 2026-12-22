import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { getAdminToken } from "@/lib/admin-auth";

export async function GET() {
  const token = await getAdminToken();
  if (!token) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const { data, error } = await supabase.rpc("admin_get_dashboard", { p_token: token });
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
  if (!data?.ok) {
    return NextResponse.json({ ok: false, error: data?.error || "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json(data);
}
