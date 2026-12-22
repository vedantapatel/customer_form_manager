import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { getAdminToken } from "@/lib/admin-auth";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const token = await getAdminToken();
  if (!token) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json();

  const { data, error } = await supabase.rpc("admin_update_form", {
    p_token: token,
    p_form_id: id,
    p_title: body.title ?? null,
    p_description: body.description ?? null,
    p_is_active: body.is_active ?? null,
    p_is_default: body.is_default ?? null,
    p_summary_field_ids: body.summary_field_ids ?? null,
    p_submit_button_text: body.submit_button_text ?? null,
    p_success_message: body.success_message ?? null,
    p_allow_multiple_submissions: body.allow_multiple_submissions ?? null,
  });

  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  if (!data?.ok) return NextResponse.json({ ok: false, error: data?.error || "Failed" }, { status: 400 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const token = await getAdminToken();
  if (!token) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const { data, error } = await supabase.rpc("admin_delete_form", {
    p_token: token,
    p_form_id: id,
  });

  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  if (!data?.ok) return NextResponse.json({ ok: false, error: data?.error || "Failed" }, { status: 400 });
  return NextResponse.json({ ok: true });
}
