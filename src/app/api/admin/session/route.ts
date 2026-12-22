import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { getAdminToken } from "@/lib/admin-auth";

export async function GET() {
  const token = await getAdminToken();
  if (!token) {
    return NextResponse.json({ valid: false }, { status: 401 });
  }
  const { data, error } = await supabase.rpc("admin_check_session", { p_token: token });
  if (error || !data?.valid) {
    return NextResponse.json({ valid: false }, { status: 401 });
  }
  return NextResponse.json({ valid: true, username: data.username });
}
