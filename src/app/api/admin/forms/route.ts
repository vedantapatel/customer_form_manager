import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { getAdminToken } from "@/lib/admin-auth";

export async function POST(request: Request) {
  const token = await getAdminToken();
  if (!token) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const { title, description, is_default } = await request.json();
  const { data, error } = await supabase.rpc("admin_create_form", {
    p_token: token,
    p_title: title ?? "Untitled Form",
    p_description: description ?? "",
    p_is_default: Boolean(is_default),
  });

  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  if (!data?.ok) return NextResponse.json({ ok: false, error: data?.error || "Failed" }, { status: 401 });
  return NextResponse.json(data);
}
