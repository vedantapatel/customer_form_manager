import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { getAdminToken } from "@/lib/admin-auth";

export async function GET(request: Request) {
  const token = await getAdminToken();
  if (!token) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const formId = searchParams.get("formId");
  if (!formId) return NextResponse.json({ ok: false, error: "formId is required" }, { status: 400 });

  const { data, error } = await supabase.rpc("admin_get_submissions", {
    p_token: token,
    p_form_id: formId,
  });

  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  if (!data?.ok) return NextResponse.json({ ok: false, error: data?.error || "Unauthorized" }, { status: 401 });
  return NextResponse.json(data);
}

export async function DELETE(request: Request) {
  const token = await getAdminToken();
  if (!token) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const submissionId = searchParams.get("id");
  if (!submissionId) return NextResponse.json({ ok: false, error: "id is required" }, { status: 400 });

  const { data, error } = await supabase.rpc("admin_delete_submission", {
    p_token: token,
    p_submission_id: submissionId,
  });

  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  if (!data?.ok) return NextResponse.json({ ok: false, error: data?.error || "Failed" }, { status: 400 });
  return NextResponse.json({ ok: true });
}
