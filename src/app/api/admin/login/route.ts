import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { ADMIN_COOKIE_NAME } from "@/lib/admin-auth";

export async function POST(request: Request) {
  try {
    const { username, password } = await request.json();
    if (!username || !password) {
      return NextResponse.json({ ok: false, error: "Username and password are required" }, { status: 400 });
    }

    const { data, error } = await supabase.rpc("admin_login", {
      p_username: String(username),
      p_password: String(password),
    });

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    if (!data?.ok) {
      return NextResponse.json({ ok: false, error: data?.error || "Invalid credentials" }, { status: 401 });
    }

    const res = NextResponse.json({ ok: true, username: data.username });
    res.cookies.set(ADMIN_COOKIE_NAME, data.token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }
}
