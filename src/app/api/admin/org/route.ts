import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { getAdminToken } from "@/lib/admin-auth";

export async function PUT(request: Request) {
  const token = await getAdminToken();
  if (!token) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const { org_name, org_description } = await request.json();
  const { data, error } = await supabase.rpc("admin_update_org", {
    p_token: token,
    p_org_name: org_name ?? "",
    p_org_description: org_description ?? "",
  });

  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  if (!data?.ok) return NextResponse.json({ ok: false, error: data?.error || "Failed" }, { status: 401 });
  return NextResponse.json({ ok: true });
}
