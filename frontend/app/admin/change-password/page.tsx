import { AuthCard } from "@/features/authentication/components/auth-card";
import { ChangePasswordForm } from "@/features/authentication/components/change-password-form";

export default function AdminChangePasswordPage() {
  return (
    <AuthCard
      title="Choose a new password"
      description="Your account uses a temporary password. Choose your own before you continue."
    >
      <ChangePasswordForm />
    </AuthCard>
  );
}
