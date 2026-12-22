import { redirect } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { getAdminToken } from "@/lib/admin-auth";
import AdminDashboard from "@/components/AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const token = await getAdminToken();
  if (!token) {
    redirect("/admin/login");
  }

  const { data } = await supabase.rpc("admin_check_session", { p_token: token });
  if (!data?.valid) {
    redirect("/admin/login");
  }

  return <AdminDashboard />;
}
