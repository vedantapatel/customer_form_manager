import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { ADMIN_COOKIE_NAME, getAdminToken } from "@/lib/admin-auth";

export async function POST() {
  const token = await getAdminToken();
  if (token) {
    await supabase.rpc("admin_logout", { p_token: token });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(ADMIN_COOKIE_NAME);
  return res;
}
