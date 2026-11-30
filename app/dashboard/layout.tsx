import { AppShell } from "@/components/app/AppShell";
import { getMember } from "@/lib/member";

export default async function MemberLayout({ children }: { children: React.ReactNode }) {
  const member = await getMember();
  return (
    <AppShell
      area="member"
      username={member.profile.username!}
      email={member.profile.email}
      isAdmin={member.isAdmin}
    >
      {children}
    </AppShell>
  );
}
