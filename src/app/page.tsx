import { auth } from "@/lib/auth";
import { LandingView } from "@/components/landing/LandingView";

export default async function LandingPage() {
  const session = await auth();

  return <LandingView signedIn={Boolean(session)} />;
}
