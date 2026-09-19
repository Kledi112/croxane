import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/AuthForms";
import "@/app/landing.css";

type Props = {
  searchParams: Promise<{ callbackUrl?: string }>;
};

export default async function LoginPage({ searchParams }: Props) {
  const params = await searchParams;
  const callbackUrl = params.callbackUrl || "/home";

  return (
    <AuthShell
      title="Sign in"
      subcopy="Continue to your AI-readable identity."
      asideLines={["Be understood.", "Be discovered."]}
    >
      <LoginForm callbackUrl={callbackUrl} />
    </AuthShell>
  );
}
