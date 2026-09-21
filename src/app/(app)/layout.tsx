import { auth } from "@/lib/auth";
import { AppShell } from "@/components/layout/AppShell";
import { requireActor } from "@/lib/session";
import { getPersonaByCroxaneId } from "@/lib/persona/queries";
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

  const persona = await getPersonaByCroxaneId(actor.croxane.id);

  return (
    <div className="h-dvh overflow-hidden bg-croxane-black text-croxane-white">
      <AppShell
        profileId={actor.profile.id}
        username={session.user.username}
        displayName={session.user.displayName}
        croxaneActive={actor.croxane.status === "active"}
        portraitImageUrl={persona?.portraitImageUrl ?? null}
      >
        {children}
      </AppShell>
    </div>
  );
}
