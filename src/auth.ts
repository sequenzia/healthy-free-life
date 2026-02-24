import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import Resend from "next-auth/providers/resend";
import { DrizzleAdapter } from "@auth/drizzle-adapter";

import { db } from "@/db";
import { accounts, sessions, users, verificationTokens } from "@/db/schema";
import { verifyPassword } from "@/lib/auth/passwords";
import {
  checkAccountLockout,
  recordFailedLogin,
  resetFailedLogins,
} from "@/lib/auth/lockout";
import { validateSignIn, validateGoogleSignIn } from "@/lib/auth/validate-sign-in";
import { eq } from "drizzle-orm";

class InvalidCredentialsError extends CredentialsSignin {
  code = "invalid_credentials";
}

class AccountLockedError extends CredentialsSignin {
  code = "account_locked";
}

class EmailNotInvitedError extends CredentialsSignin {
  code = "email_not_invited";
}

const THIRTY_DAYS_IN_SECONDS = 30 * 24 * 60 * 60;

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: DrizzleAdapter(db, {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),
  session: {
    // JWT is required when using the Credentials provider.
    // Auth.js does not support database sessions with Credentials.
    strategy: "jwt",
    maxAge: THIRTY_DAYS_IN_SECONDS,
    updateAge: 24 * 60 * 60, // Refresh session token every 24 hours
  },
  pages: {
    signIn: "/auth/sign-in",
    error: "/auth/error",
    verifyRequest: "/auth/verify-request",
  },
  providers: [
    Credentials({
      id: "credentials",
      name: "Email & Password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = credentials?.email as string | undefined;
        const password = credentials?.password as string | undefined;

        if (!email || !password) {
          throw new InvalidCredentialsError();
        }

        // Check account lockout
        const lockout = await checkAccountLockout(email);
        if (lockout.isLocked) {
          throw new AccountLockedError();
        }

        // Validate the user exists and is allowed to sign in
        const validation = await validateSignIn(email);
        if (!validation.allowed) {
          throw new EmailNotInvitedError();
        }

        // Find user and verify password
        const user = await db.query.users.findFirst({
          where: eq(users.email, email),
        });

        if (!user || !user.passwordHash) {
          await recordFailedLogin(email);
          throw new InvalidCredentialsError();
        }

        const isValid = await verifyPassword(password, user.passwordHash);
        if (!isValid) {
          await recordFailedLogin(email);
          throw new InvalidCredentialsError();
        }

        // Reset failed login counter on successful auth
        await resetFailedLogins(email);

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
        };
      },
    }),
    Resend({
      from: process.env.EMAIL_FROM || "Metabolic Reboot <noreply@healthyfreelife.com>",
    }),
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
      allowDangerousEmailAccountLinking: true,
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (!user.email) {
        return false;
      }

      // For Google OAuth, validate the email is registered/invited
      if (account?.provider === "google") {
        const validation = await validateGoogleSignIn(user.email);
        if (!validation.allowed) {
          return `/auth/error?error=${encodeURIComponent(
            validation.reason || "This email is not associated with an invitation",
          )}`;
        }
      }

      // For email/magic link provider, validate the email is registered/invited
      if (account?.provider === "resend") {
        const validation = await validateSignIn(user.email);
        if (!validation.allowed) {
          return `/auth/error?error=${encodeURIComponent(
            validation.reason || "This email is not associated with an invitation",
          )}`;
        }
      }

      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;

        // Look up the full user record for role info
        const dbUser = await db.query.users.findFirst({
          where: eq(users.email, user.email!),
          columns: {
            id: true,
            role: true,
            status: true,
          },
        });

        if (dbUser) {
          token.id = dbUser.id;
          token.role = dbUser.role;
          token.status = dbUser.status;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as "user" | "admin";
        session.user.status = token.status as "invited" | "active" | "inactive";
      }
      return session;
    },
  },
});
