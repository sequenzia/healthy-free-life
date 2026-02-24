"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Leaf, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

type PageState =
  | "loading"
  | "no-token"
  | "invalid-token"
  | "expired-token"
  | "already-used"
  | "valid"
  | "submitting"
  | "success"
  | "error";

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <PageShell>
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="size-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Loading...</p>
          </div>
        </PageShell>
      }
    >
      <RegisterContent />
    </Suspense>
  );
}

function RegisterContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [pageState, setPageState] = useState<PageState>("loading");
  const [invitedEmail, setInvitedEmail] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // Form state
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [authMethod, setAuthMethod] = useState<"password" | "google">("password");

  // Validate token on mount
  useEffect(() => {
    if (!token) {
      setPageState("no-token");
      return;
    }

    async function validateToken() {
      try {
        const response = await fetch(
          `/api/invitations/validate?token=${encodeURIComponent(token!)}`,
        );
        const data = await response.json();

        if (data.valid) {
          setInvitedEmail(data.email);
          setPageState("valid");
        } else if (data.error?.includes("already been used")) {
          setErrorMessage(data.error);
          setPageState("already-used");
        } else if (data.error?.includes("expired")) {
          setErrorMessage(data.error);
          setPageState("expired-token");
        } else {
          setErrorMessage(data.error ?? "Invalid invitation token");
          setPageState("invalid-token");
        }
      } catch {
        setErrorMessage("Unable to validate invitation. Please try again.");
        setPageState("invalid-token");
      }
    }

    validateToken();
  }, [token]);

  async function handlePasswordRegistration(e: React.FormEvent) {
    e.preventDefault();

    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match");
      setPageState("error");
      return;
    }

    setPageState("submitting");
    setErrorMessage("");

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          name,
          email: invitedEmail,
          password,
        }),
      });

      const data = await response.json();

      if (!data.success) {
        setErrorMessage(data.error ?? "Registration failed. Please try again.");
        setPageState("error");
        return;
      }

      setPageState("success");

      // Auto-sign-in after successful registration
      await signIn("credentials", {
        email: invitedEmail,
        password,
        callbackUrl: "/dashboard",
      });
    } catch {
      setErrorMessage("Registration failed. Please try again.");
      setPageState("error");
    }
  }

  async function handleGoogleRegistration() {
    // For Google OAuth, the sign-in callback in auth.ts validates the email
    // against the invitations table. The user will be created by the Drizzle adapter.
    await signIn("google", {
      callbackUrl: "/dashboard",
    });
  }

  // Loading state
  if (pageState === "loading") {
    return (
      <PageShell>
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="size-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">
            Validating your invitation...
          </p>
        </div>
      </PageShell>
    );
  }

  // No token - invite-only message
  if (pageState === "no-token") {
    return (
      <PageShell>
        <div className="space-y-4 text-center">
          <h1 className="text-2xl font-bold">Invite Only</h1>
          <p className="text-sm text-muted-foreground">
            This platform is invite-only. You need a valid invitation link to
            create an account. Please contact your coach to request an
            invitation.
          </p>
          <Button asChild variant="outline" className="w-full">
            <Link href="/auth/sign-in">Back to sign in</Link>
          </Button>
        </div>
      </PageShell>
    );
  }

  // Invalid, expired, or already-used token
  if (
    pageState === "invalid-token" ||
    pageState === "expired-token" ||
    pageState === "already-used"
  ) {
    return (
      <PageShell>
        <div className="space-y-4 text-center">
          <h1 className="text-2xl font-bold">
            {pageState === "expired-token"
              ? "Invitation Expired"
              : pageState === "already-used"
                ? "Invitation Already Used"
                : "Invalid Invitation"}
          </h1>
          <div
            className="flex items-start gap-3 rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-left text-sm text-destructive"
            role="alert"
          >
            <AlertCircle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <p>{errorMessage}</p>
          </div>
          <Button asChild variant="outline" className="w-full">
            <Link href="/auth/sign-in">Back to sign in</Link>
          </Button>
        </div>
      </PageShell>
    );
  }

  // Success state (brief, before redirect)
  if (pageState === "success") {
    return (
      <PageShell>
        <div className="flex flex-col items-center gap-4 text-center">
          <CheckCircle2 className="size-12 text-primary" />
          <h1 className="text-2xl font-bold">Account Created</h1>
          <p className="text-sm text-muted-foreground">
            Your account has been created successfully. Signing you in...
          </p>
          <Loader2 className="size-6 animate-spin text-primary" />
        </div>
      </PageShell>
    );
  }

  // Registration form (valid token or error state allowing retry)
  return (
    <PageShell>
      <div className="space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold">Create your account</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Complete your registration to join the Metabolic Reboot program
          </p>
        </div>

        {(pageState === "error") && errorMessage && (
          <div
            className="flex items-start gap-3 rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-left text-sm text-destructive"
            role="alert"
          >
            <AlertCircle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <p>{errorMessage}</p>
          </div>
        )}

        {/* Auth method selector */}
        <div className="flex rounded-lg border border-border p-1">
          <button
            type="button"
            onClick={() => setAuthMethod("password")}
            className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              authMethod === "password"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Email & Password
          </button>
          <button
            type="button"
            onClick={() => setAuthMethod("google")}
            className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              authMethod === "google"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Google
          </button>
        </div>

        {authMethod === "password" ? (
          <form onSubmit={handlePasswordRegistration} className="space-y-4">
            <div className="space-y-2">
              <label
                htmlFor="reg-email"
                className="text-sm font-medium leading-none"
              >
                Email
              </label>
              <input
                id="reg-email"
                type="email"
                value={invitedEmail}
                disabled
                className="flex h-10 w-full rounded-md border border-input bg-muted px-3 py-2 text-sm text-muted-foreground"
              />
              <p className="text-xs text-muted-foreground">
                Email is set from your invitation and cannot be changed.
              </p>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="reg-name"
                className="text-sm font-medium leading-none"
              >
                Full Name
              </label>
              <input
                id="reg-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                required
                autoComplete="name"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="reg-password"
                className="text-sm font-medium leading-none"
              >
                Password
              </label>
              <input
                id="reg-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a password"
                required
                autoComplete="new-password"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              />
              <p className="text-xs text-muted-foreground">
                At least 8 characters with uppercase, lowercase, and a number.
              </p>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="reg-confirm-password"
                className="text-sm font-medium leading-none"
              >
                Confirm Password
              </label>
              <input
                id="reg-confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm your password"
                required
                autoComplete="new-password"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              />
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={pageState === "submitting"}
            >
              {pageState === "submitting" ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Creating account...
                </>
              ) : (
                "Create account"
              )}
            </Button>
          </form>
        ) : (
          <div className="space-y-4">
            <p className="text-center text-sm text-muted-foreground">
              Sign up with your Google account. Make sure to use the same email
              address as your invitation ({invitedEmail}).
            </p>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={handleGoogleRegistration}
            >
              <svg
                className="mr-2 size-4"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
              Sign up with Google
            </Button>
          </div>
        )}

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">
              Already have an account?
            </span>
          </div>
        </div>

        <Button asChild variant="ghost" className="w-full">
          <Link href="/auth/sign-in">Sign in instead</Link>
        </Button>
      </div>
    </PageShell>
  );
}

function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center gap-2">
          <div className="flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Leaf className="size-6" aria-hidden="true" />
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}
