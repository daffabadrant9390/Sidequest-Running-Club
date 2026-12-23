import { AuthCard } from "@/features/authentication/components/auth-card";
import { LogInForm } from "@/features/authentication/components/log-in-form";

export default function AdminLogInPage() {
  return (
    <AuthCard
      title="Dashboard"
      description="Sign in to manage the weekly run, registrations and content."
    >
      <LogInForm />
    </AuthCard>
  );
}
