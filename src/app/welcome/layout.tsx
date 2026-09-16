import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { requireActor } from "@/lib/session";
import { WelcomeShell } from "@/components/onboarding/WelcomeShell";
import "./welcome.css";

export default async function WelcomeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login?callbackUrl=/welcome");
  }

  const actor = await requireActor();

  if (actor.croxane.status === "active") {
    redirect("/home");
  }

  if (actor.profile.onboardingDeferredAt) {
    redirect("/home");
  }

  return <WelcomeShell>{children}</WelcomeShell>;
}
