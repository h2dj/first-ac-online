import { requireUser } from "@/lib/auth/session";
import SettingsSubNav from "@/components/SettingsSubNav";

export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <div>
      <SettingsSubNav isAdmin={user.role === "ADMIN"} />
      {children}
    </div>
  );
}
