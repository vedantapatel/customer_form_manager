import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "umiya_admin_session";

export async function getAdminToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(ADMIN_COOKIE_NAME)?.value ?? null;
}
