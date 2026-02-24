import { Leaf, Mail } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function VerifyRequestPage() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm space-y-6 text-center">
        <div className="flex flex-col items-center gap-2">
          <div className="flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Leaf className="size-6" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold">Check your email</h1>
        </div>

        <div className="flex flex-col items-center gap-4">
          <div className="flex size-16 items-center justify-center rounded-full bg-muted">
            <Mail className="size-8 text-muted-foreground" aria-hidden="true" />
          </div>
          <p className="text-sm text-muted-foreground">
            A sign-in link has been sent to your email address. Click the link
            in the email to sign in to your account.
          </p>
          <p className="text-xs text-muted-foreground">
            The link will expire in 24 hours. If you don&apos;t see the email, check
            your spam folder.
          </p>
        </div>

        <Button asChild variant="outline" className="w-full">
          <Link href="/auth/sign-in">Back to sign in</Link>
        </Button>
      </div>
    </div>
  );
}
