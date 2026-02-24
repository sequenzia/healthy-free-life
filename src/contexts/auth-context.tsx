"use client";

import { createContext, useContext, useMemo } from "react";
import { SessionProvider, useSession } from "next-auth/react";

interface User {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  image?: string | null;
}

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function AuthContextProvider({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const isLoading = status === "loading";

  const value = useMemo<AuthContextValue>(() => {
    if (!session?.user) {
      return { user: null, isLoading, isAdmin: false };
    }

    const user: User = {
      id: session.user.id,
      name: session.user.name ?? "",
      email: session.user.email ?? "",
      role: session.user.role ?? "user",
      image: session.user.image,
    };

    return {
      user,
      isLoading,
      isAdmin: user.role === "admin",
    };
  }, [session, isLoading]);

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <AuthContextProvider>{children}</AuthContextProvider>
    </SessionProvider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
