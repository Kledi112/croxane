import { auth } from "@/lib/auth";
import { AppShell } from "@/components/layout/AppShell";
import { RightRail } from "@/components/layout/RightRail";
import { requireActor } from "@/lib/session";
import { redirect } from "next/navigation";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const actor = await requireActor();

  if (
    actor.croxane.status !== "active" &&
    !actor.profile.onboardingDeferredAt
  ) {
    redirect("/welcome");
  }

  return (
    <div className="min-h-full bg-croxane-black text-croxane-white">
      <AppShell
        profileId={actor.profile.id}
        username={session.user.username}
        displayName={session.user.displayName}
        croxaneActive={actor.croxane.status === "active"}
        rightRail={<RightRail />}
      >
        {children}
      </AppShell>
    </div>
  );
}
