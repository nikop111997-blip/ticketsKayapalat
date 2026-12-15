
import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/ticketing/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const authenticated = await isAdminAuthenticated();

  redirect(
    authenticated
      ? "/admin/dashboard"
      : "/admin/login"
  );
}
