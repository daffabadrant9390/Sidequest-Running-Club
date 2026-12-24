import { Button } from "@/components/ui/button";

interface RegistrationSuccessProps {
  fullName: string;
  wasAlreadyRegistered: boolean;
  onRegisterAnother: () => void;
}

/** Shown in place of the form once someone is registered. */
export function RegistrationSuccess({
  fullName,
  wasAlreadyRegistered,
  onRegisterAnother,
}: RegistrationSuccessProps) {
  return (
    <div role="status" className="flex flex-col items-center gap-3 py-6 text-center">
      <p className="font-heading text-3xl sm:text-4xl uppercase text-accent">
        {wasAlreadyRegistered ? "Already in!" : "You're in!"}
      </p>
      <p className="text-base sm:text-lg">
        {wasAlreadyRegistered
          ? `We already have your registration for this run, ${fullName}. You do not need to sign up again.`
          : `See you at the titik kumpul, ${fullName}.`}
      </p>
      <p className="mb-3 text-muted-foreground">
        We&apos;ll message you on WhatsApp with the final details before the run.
      </p>
      <Button variant="secondary" onClick={onRegisterAnother}>
        Register another person
      </Button>
    </div>
  );
}
