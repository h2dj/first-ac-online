import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";

export default async function SettingsIndexPage() {
  const user = await requireUser();
  redirect(user.role === "ADMIN" ? "/settings/organization" : "/settings/profile");
}
