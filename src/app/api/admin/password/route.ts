import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { getAdminToken } from "@/lib/admin-auth";

export async function PUT(request: Request) {
  const token = await getAdminToken();
  if (!token) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const { current_password, new_password } = await request.json();
  const { data, error } = await supabase.rpc("admin_update_password", {
    p_token: token,
    p_current_password: current_password ?? "",
    p_new_password: new_password ?? "",
  });

  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  if (!data?.ok) return NextResponse.json({ ok: false, error: data?.error || "Failed" }, { status: 400 });
  return NextResponse.json({ ok: true });
}
