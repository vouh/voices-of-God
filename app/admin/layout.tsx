import { redirect } from "next/navigation";
import { AppShell } from "@/components/app/AppShell";
import { AdminTabs } from "@/components/app/NavLinks";
import { getMember } from "@/lib/member";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const member = await getMember();
  if (!member.isAdmin) redirect("/dashboard");
  return (
    <AppShell
      username={member.profile.username!}
      email={member.profile.email}
      isAdmin={member.isAdmin}
    >
      <AdminTabs />
      {children}
    </AppShell>
  );
}
