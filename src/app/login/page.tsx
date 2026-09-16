import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/AuthForms";
import "@/app/landing.css";

export default function LoginPage() {
  return (
    <AuthShell
      title="Sign in"
      subcopy="Welcome back to the network."
      asideLines={["My AI knows me.", "Yours knows you."]}
    >
      <LoginForm />
    </AuthShell>
  );
}
