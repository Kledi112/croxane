import { AuthShell } from "@/components/auth/AuthShell";
import { SignupForm } from "@/components/auth/AuthForms";
import "@/app/landing.css";

type SignupPageProps = {
  searchParams: Promise<{ from?: string; next?: string }>;
};

export default async function SignupPage({ searchParams }: SignupPageProps) {
  const params = await searchParams;
  const from = (params.from || "").trim().toLowerCase();
  const next = (params.next || "").trim();

  return (
    <AuthShell
      title="Create account"
      subcopy="The profile you create for AI."
      asideLines={["The network behind your AI"]}
    >
      <SignupForm from={from} next={next} />
    </AuthShell>
  );
}
