import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { AppShell } from "@/components/layout/AppShell";
import { RightRail } from "@/components/layout/RightRail";
import { requireActor } from "@/lib/session";
import { getWallet } from "@/lib/credits";
import { getUnreadNotificationCount } from "@/lib/notifications";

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

  // New accounts stay on the /welcome bridge until they finish or defer.
  if (
    actor.croxane.status !== "active" &&
    !actor.profile.onboardingDeferredAt
  ) {
    redirect("/welcome");
  }

  const [wallet, unreadCount] = await Promise.all([
    getWallet(actor.profile.id),
    getUnreadNotificationCount(actor.profile.id),
  ]);

  return (
    <div className="min-h-full bg-croxane-black text-croxane-white">
      <AppShell
        profileId={actor.profile.id}
        username={session.user.username}
        displayName={session.user.displayName}
        tokenBalance={wallet.balance}
        unreadCount={unreadCount}
        rightRail={<RightRail />}
      >
        {children}
      </AppShell>
    </div>
  );
}
