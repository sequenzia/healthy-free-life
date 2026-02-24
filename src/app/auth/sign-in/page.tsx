"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { Leaf, Loader2, Mail, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const AUTH_TAB_STORAGE_KEY = "hfl-auth-method";

const ERROR_MESSAGES: Record<string, string> = {
  invalid_credentials: "Invalid email or password",
  account_locked:
    "Account temporarily locked. Try again in 15 minutes.",
  email_not_invited:
    "This email is not associated with an invitation",
  CredentialsSignin: "Invalid email or password",
  OAuthAccountNotLinked:
    "This email is already associated with another sign-in method",
  EmailSignin: "Unable to send login link. Please try password login.",
  default: "An error occurred during sign in. Please try again.",
};

type AuthTab = "password" | "magic";

interface FormErrors {
  email?: string;
  password?: string;
  magicEmail?: string;
}

function validateEmail(email: string): string | undefined {
  if (!email.trim()) {
    return "Email is required";
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.trim())) {
    return "Please enter a valid email address";
  }
  return undefined;
}

function validatePassword(password: string): string | undefined {
  if (!password) {
    return "Password is required";
  }
  return undefined;
}

function getStoredTab(): AuthTab {
  if (typeof window === "undefined") return "password";
  try {
    const stored = localStorage.getItem(AUTH_TAB_STORAGE_KEY);
    if (stored === "password" || stored === "magic") return stored;
  } catch {
    // localStorage may be unavailable
  }
  return "password";
}

function storeTab(tab: AuthTab): void {
  try {
    localStorage.setItem(AUTH_TAB_STORAGE_KEY, tab);
  } catch {
    // localStorage may be unavailable
  }
}

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-background px-4 py-8">
          <Loader2 className="size-8 animate-spin text-primary" />
        </div>
      }
    >
      <SignInContent />
    </Suspense>
  );
}

function SignInContent() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";
  const errorParam = searchParams.get("error");
  const codeParam = searchParams.get("code");

  const [activeTab, setActiveTab] = useState<AuthTab>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [magicEmail, setMagicEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  const [formErrors, setFormErrors] = useState<FormErrors>({});

  // Track mount to read localStorage only on client
  const [mounted, setMounted] = useState(false);

  // Debounce ref to prevent rapid submissions
  const lastSubmitRef = useRef<number>(0);
  const DEBOUNCE_MS = 1000;

  useEffect(() => {
    setMounted(true);
    setActiveTab(getStoredTab());
  }, []);

  const errorMessage = codeParam
    ? ERROR_MESSAGES[codeParam] || ERROR_MESSAGES.default
    : errorParam
      ? ERROR_MESSAGES[errorParam] || ERROR_MESSAGES.default
      : null;

  function handleTabChange(value: string) {
    const tab = value as AuthTab;
    setActiveTab(tab);
    storeTab(tab);
    setFormErrors({});
    setMagicLinkSent(false);
  }

  const isDebounced = useCallback((): boolean => {
    const now = Date.now();
    if (now - lastSubmitRef.current < DEBOUNCE_MS) {
      return true;
    }
    lastSubmitRef.current = now;
    return false;
  }, []);

  async function handleCredentialsSignIn(e: React.FormEvent) {
    e.preventDefault();

    const emailError = validateEmail(email);
    const passwordError = validatePassword(password);

    if (emailError || passwordError) {
      setFormErrors({ email: emailError, password: passwordError });
      return;
    }

    setFormErrors({});

    if (isDebounced() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await signIn("credentials", {
        email: email.trim(),
        password,
        callbackUrl,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleMagicLinkSignIn(e: React.FormEvent) {
    e.preventDefault();

    const emailError = validateEmail(magicEmail);

    if (emailError) {
      setFormErrors({ magicEmail: emailError });
      return;
    }

    setFormErrors({});

    if (isDebounced() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await signIn("resend", {
        email: magicEmail.trim(),
        callbackUrl,
      });
      setMagicLinkSent(true);
    } catch {
      setMagicLinkSent(false);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleGoogleSignIn() {
    if (isDebounced() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await signIn("google", { callbackUrl });
    } finally {
      setIsSubmitting(false);
    }
  }

  // Avoid flash of wrong tab on hydration
  const tabValue = mounted ? activeTab : "password";

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4 py-8">
      <div className="w-full max-w-md space-y-6">
        {/* Branding header */}
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
            <Leaf className="size-7" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Welcome back</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Sign in to your Metabolic Reboot account
            </p>
          </div>
        </div>

        {/* Error banner */}
        {errorMessage && (
          <div
            className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive"
            role="alert"
            aria-live="assertive"
          >
            {errorMessage}
          </div>
        )}

        {/* Auth method tabs */}
        <Card>
          <CardHeader className="pb-0">
            <CardTitle className="sr-only">Sign in options</CardTitle>
            <CardDescription className="sr-only">
              Choose how you want to sign in
            </CardDescription>
            <Tabs
              value={tabValue}
              onValueChange={handleTabChange}
              className="w-full"
            >
              <TabsList className="w-full">
                <TabsTrigger
                  value="password"
                  className="flex-1 gap-2"
                  aria-label="Sign in with email and password"
                >
                  <KeyRound className="size-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Email &amp; Password</span>
                  <span className="sm:hidden">Password</span>
                </TabsTrigger>
                <TabsTrigger
                  value="magic"
                  className="flex-1 gap-2"
                  aria-label="Sign in with magic link"
                >
                  <Mail className="size-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Magic Link</span>
                  <span className="sm:hidden">Magic Link</span>
                </TabsTrigger>
              </TabsList>

              {/* Email & Password form */}
              <TabsContent value="password">
                <CardContent className="px-0 pt-4">
                  <form
                    onSubmit={handleCredentialsSignIn}
                    noValidate
                    className="space-y-4"
                  >
                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (formErrors.email) {
                            setFormErrors((prev) => ({ ...prev, email: undefined }));
                          }
                        }}
                        placeholder="you@example.com"
                        autoComplete="email"
                        aria-describedby={formErrors.email ? "email-error" : undefined}
                        aria-invalid={formErrors.email ? true : undefined}
                        disabled={isSubmitting}
                      />
                      {formErrors.email && (
                        <p
                          id="email-error"
                          className="text-xs text-destructive"
                          role="alert"
                        >
                          {formErrors.email}
                        </p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="password">Password</Label>
                      <Input
                        id="password"
                        type="password"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (formErrors.password) {
                            setFormErrors((prev) => ({
                              ...prev,
                              password: undefined,
                            }));
                          }
                        }}
                        placeholder="Enter your password"
                        autoComplete="current-password"
                        aria-describedby={
                          formErrors.password ? "password-error" : undefined
                        }
                        aria-invalid={formErrors.password ? true : undefined}
                        disabled={isSubmitting}
                      />
                      {formErrors.password && (
                        <p
                          id="password-error"
                          className="text-xs text-destructive"
                          role="alert"
                        >
                          {formErrors.password}
                        </p>
                      )}
                    </div>
                    <Button
                      type="submit"
                      className="w-full"
                      size="lg"
                      disabled={isSubmitting}
                      aria-label="Sign in with email and password"
                    >
                      {isSubmitting && activeTab === "password" ? (
                        <>
                          <Loader2
                            className="size-4 animate-spin"
                            aria-hidden="true"
                          />
                          Signing in...
                        </>
                      ) : (
                        "Sign in"
                      )}
                    </Button>
                  </form>
                </CardContent>
              </TabsContent>

              {/* Magic Link form */}
              <TabsContent value="magic">
                <CardContent className="px-0 pt-4">
                  {magicLinkSent ? (
                    <div
                      className="flex flex-col items-center gap-4 py-4 text-center"
                      role="status"
                      aria-live="polite"
                    >
                      <div className="flex size-14 items-center justify-center rounded-full bg-primary/10">
                        <Mail
                          className="size-7 text-primary"
                          aria-hidden="true"
                        />
                      </div>
                      <div className="space-y-2">
                        <p className="font-medium text-foreground">
                          Check your inbox
                        </p>
                        <p className="text-sm text-muted-foreground">
                          We sent a sign-in link to{" "}
                          <span className="font-medium text-foreground">
                            {magicEmail}
                          </span>
                          . Click the link in the email to sign in.
                        </p>
                        <p className="text-xs text-muted-foreground">
                          The link expires in 24 hours. Check your spam folder
                          if you don&apos;t see it within a few minutes.
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setMagicLinkSent(false)}
                      >
                        Send another link
                      </Button>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleMagicLinkSignIn}
                      noValidate
                      className="space-y-4"
                    >
                      <div className="space-y-2">
                        <Label htmlFor="magic-email">Email</Label>
                        <Input
                          id="magic-email"
                          type="email"
                          value={magicEmail}
                          onChange={(e) => {
                            setMagicEmail(e.target.value);
                            if (formErrors.magicEmail) {
                              setFormErrors((prev) => ({
                                ...prev,
                                magicEmail: undefined,
                              }));
                            }
                          }}
                          placeholder="you@example.com"
                          autoComplete="email"
                          aria-describedby={
                            formErrors.magicEmail
                              ? "magic-email-error"
                              : undefined
                          }
                          aria-invalid={
                            formErrors.magicEmail ? true : undefined
                          }
                          disabled={isSubmitting}
                        />
                        {formErrors.magicEmail && (
                          <p
                            id="magic-email-error"
                            className="text-xs text-destructive"
                            role="alert"
                          >
                            {formErrors.magicEmail}
                          </p>
                        )}
                      </div>
                      <Button
                        type="submit"
                        className="w-full"
                        size="lg"
                        disabled={isSubmitting}
                        aria-label="Send login link to your email"
                      >
                        {isSubmitting && activeTab === "magic" ? (
                          <>
                            <Loader2
                              className="size-4 animate-spin"
                              aria-hidden="true"
                            />
                            Sending link...
                          </>
                        ) : (
                          "Send login link"
                        )}
                      </Button>
                    </form>
                  )}
                </CardContent>
              </TabsContent>
            </Tabs>
          </CardHeader>
        </Card>

        {/* Divider */}
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">
              Or continue with
            </span>
          </div>
        </div>

        {/* Google OAuth button */}
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="w-full"
          onClick={handleGoogleSignIn}
          disabled={isSubmitting}
          aria-label="Sign in with Google"
        >
          {isSubmitting && !["password", "magic"].includes(activeTab) ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <svg
              className="size-5"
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
          )}
          Sign in with Google
        </Button>

        {/* Footer note */}
        <p className="text-center text-xs text-muted-foreground">
          This platform is invite-only. You need an invitation to sign in.
        </p>
      </div>
    </div>
  );
}
