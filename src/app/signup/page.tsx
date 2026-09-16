import { AuthShell } from "@/components/auth/AuthShell";
import { SignupForm } from "@/components/auth/AuthForms";
import "@/app/landing.css";

export default function SignupPage() {
  return (
    <AuthShell
      title="Create account"
      subcopy="Your AI already knows you. Don't start over."
      asideLines={["Your AI already knows you.", "Don't start over."]}
    >
      <SignupForm />
    </AuthShell>
  );
}
