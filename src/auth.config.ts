import type { NextAuthConfig } from "next-auth";

const THIRTY_DAYS_IN_SECONDS = 30 * 24 * 60 * 60;

/**
 * Edge-compatible Auth.js configuration.
 *
 * This subset is safe to import in middleware (Edge Runtime) because it
 * contains NO database imports, Node.js-only modules, or heavy providers.
 * The full config in auth.ts spreads this and adds DB adapter + providers.
 */
export const authConfig = {
  session: {
    strategy: "jwt",
    maxAge: THIRTY_DAYS_IN_SECONDS,
    updateAge: 24 * 60 * 60,
  },
  pages: {
    signIn: "/auth/sign-in",
    error: "/auth/error",
    verifyRequest: "/auth/verify-request",
  },
  providers: [],
  callbacks: {
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as "user" | "admin";
        session.user.status = token.status as "invited" | "active" | "inactive";
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
