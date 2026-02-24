// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

// Mock next-auth/react
const mockSignIn = vi.fn();
vi.mock("next-auth/react", () => ({
  signIn: (...args: unknown[]) => mockSignIn(...args),
}));

// Mock next/navigation
const mockSearchParams = new URLSearchParams();
vi.mock("next/navigation", () => ({
  useSearchParams: () => mockSearchParams,
}));

// Polyfill localStorage.clear for Node v25+ which has a built-in localStorage without clear()
if (typeof globalThis.localStorage !== "undefined" && typeof globalThis.localStorage.clear !== "function") {
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, "localStorage", {
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, String(value)),
      removeItem: (key: string) => store.delete(key),
      clear: () => store.clear(),
      get length() { return store.size; },
      key: (index: number) => [...store.keys()][index] ?? null,
    },
    writable: true,
    configurable: true,
  });
}

// Import after mocks
import SignInPage from "../page";

describe("SignInPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParams.delete("error");
    mockSearchParams.delete("code");
    mockSearchParams.delete("callbackUrl");
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  describe("rendering", () => {
    it("renders the branding header", () => {
      render(<SignInPage />);
      expect(screen.getByText("Welcome back")).toBeDefined();
      expect(
        screen.getByText("Sign in to your Metabolic Reboot account")
      ).toBeDefined();
    });

    it("renders email and password tab trigger", () => {
      render(<SignInPage />);
      expect(
        screen.getByRole("tab", { name: /email and password/i })
      ).toBeDefined();
    });

    it("renders magic link tab trigger", () => {
      render(<SignInPage />);
      expect(
        screen.getByRole("tab", { name: /magic link/i })
      ).toBeDefined();
    });

    it("renders Google OAuth button", () => {
      render(<SignInPage />);
      expect(
        screen.getByRole("button", { name: /sign in with google/i })
      ).toBeDefined();
    });

    it("renders invite-only notice", () => {
      render(<SignInPage />);
      expect(
        screen.getByText(/this platform is invite-only/i)
      ).toBeDefined();
    });

    it("renders email and password form by default", () => {
      render(<SignInPage />);
      expect(screen.getByLabelText("Email")).toBeDefined();
      expect(screen.getByLabelText("Password")).toBeDefined();
      expect(
        screen.getByRole("button", { name: /sign in with email and password/i })
      ).toBeDefined();
    });
  });

  describe("tab switching", () => {
    it("switches to magic link form when magic link tab is clicked", async () => {
      const user = userEvent.setup();
      render(<SignInPage />);

      await user.click(
        screen.getByRole("tab", { name: /magic link/i })
      );

      // Magic link form should now be visible
      expect(
        screen.getByRole("button", { name: /send login link/i })
      ).toBeDefined();
    });

    it("switches back to password form when password tab is clicked", async () => {
      const user = userEvent.setup();
      render(<SignInPage />);

      // Switch to magic link
      await user.click(
        screen.getByRole("tab", { name: /magic link/i })
      );
      // Switch back to password
      await user.click(
        screen.getByRole("tab", { name: /email and password/i })
      );

      expect(screen.getByLabelText("Password")).toBeDefined();
    });

    it("remembers last-used auth method in localStorage", async () => {
      const user = userEvent.setup();
      render(<SignInPage />);

      await user.click(
        screen.getByRole("tab", { name: /magic link/i })
      );

      expect(localStorage.getItem("hfl-auth-method")).toBe("magic");
    });

    it("restores last-used auth method from localStorage", async () => {
      localStorage.setItem("hfl-auth-method", "magic");
      render(<SignInPage />);

      // Wait for the component to mount and read localStorage
      await waitFor(() => {
        const magicTab = screen.getByRole("tab", { name: /magic link/i });
        expect(magicTab.getAttribute("data-state")).toBe("active");
      });
    });
  });

  describe("form validation", () => {
    it("shows error when email is empty on password form", async () => {
      const user = userEvent.setup();
      render(<SignInPage />);

      await user.click(
        screen.getByRole("button", { name: /sign in with email and password/i })
      );

      expect(screen.getByText("Email is required")).toBeDefined();
      expect(mockSignIn).not.toHaveBeenCalled();
    });

    it("shows error for invalid email format on password form", async () => {
      const user = userEvent.setup();
      render(<SignInPage />);

      await user.type(screen.getByLabelText("Email"), "not-an-email");
      await user.type(screen.getByLabelText("Password"), "password123");
      await user.click(
        screen.getByRole("button", { name: /sign in with email and password/i })
      );

      expect(
        screen.getByText("Please enter a valid email address")
      ).toBeDefined();
      expect(mockSignIn).not.toHaveBeenCalled();
    });

    it("shows error when password is empty", async () => {
      const user = userEvent.setup();
      render(<SignInPage />);

      await user.type(screen.getByLabelText("Email"), "test@example.com");
      await user.click(
        screen.getByRole("button", { name: /sign in with email and password/i })
      );

      expect(screen.getByText("Password is required")).toBeDefined();
      expect(mockSignIn).not.toHaveBeenCalled();
    });

    it("shows error when magic link email is empty", async () => {
      const user = userEvent.setup();
      render(<SignInPage />);

      await user.click(
        screen.getByRole("tab", { name: /magic link/i })
      );
      await user.click(
        screen.getByRole("button", { name: /send login link/i })
      );

      expect(screen.getByText("Email is required")).toBeDefined();
      expect(mockSignIn).not.toHaveBeenCalled();
    });

    it("shows error for invalid email format on magic link form", async () => {
      const user = userEvent.setup();
      render(<SignInPage />);

      await user.click(
        screen.getByRole("tab", { name: /magic link/i })
      );

      const emailInput = screen.getByLabelText("Email");
      await user.type(emailInput, "invalid-email");
      await user.click(
        screen.getByRole("button", { name: /send login link/i })
      );

      expect(
        screen.getByText("Please enter a valid email address")
      ).toBeDefined();
      expect(mockSignIn).not.toHaveBeenCalled();
    });

    it("clears email error when user starts typing", async () => {
      const user = userEvent.setup();
      render(<SignInPage />);

      // Submit empty form to trigger error
      await user.click(
        screen.getByRole("button", { name: /sign in with email and password/i })
      );
      expect(screen.getByText("Email is required")).toBeDefined();

      // Start typing in email
      await user.type(screen.getByLabelText("Email"), "t");

      // Error should be cleared
      expect(screen.queryByText("Email is required")).toBeNull();
    });

    it("clears password error when user starts typing", async () => {
      const user = userEvent.setup();
      render(<SignInPage />);

      await user.type(screen.getByLabelText("Email"), "test@example.com");
      await user.click(
        screen.getByRole("button", { name: /sign in with email and password/i })
      );
      expect(screen.getByText("Password is required")).toBeDefined();

      await user.type(screen.getByLabelText("Password"), "p");

      expect(screen.queryByText("Password is required")).toBeNull();
    });
  });

  describe("authentication actions", () => {
    it("calls signIn with credentials on valid form submission", async () => {
      const user = userEvent.setup();
      mockSignIn.mockResolvedValue({ ok: true });
      render(<SignInPage />);

      await user.type(screen.getByLabelText("Email"), "test@example.com");
      await user.type(screen.getByLabelText("Password"), "password123");
      await user.click(
        screen.getByRole("button", { name: /sign in with email and password/i })
      );

      expect(mockSignIn).toHaveBeenCalledWith("credentials", {
        email: "test@example.com",
        password: "password123",
        callbackUrl: "/dashboard",
      });
    });

    it("calls signIn with resend provider for magic link", async () => {
      const user = userEvent.setup();
      mockSignIn.mockResolvedValue({ ok: true });
      render(<SignInPage />);

      await user.click(
        screen.getByRole("tab", { name: /magic link/i })
      );
      const emailInput = screen.getByLabelText("Email");
      await user.type(emailInput, "test@example.com");
      await user.click(
        screen.getByRole("button", { name: /send login link/i })
      );

      expect(mockSignIn).toHaveBeenCalledWith("resend", {
        email: "test@example.com",
        callbackUrl: "/dashboard",
      });
    });

    it("calls signIn with google provider for Google button", async () => {
      const user = userEvent.setup();
      mockSignIn.mockResolvedValue({ ok: true });
      render(<SignInPage />);

      await user.click(
        screen.getByRole("button", { name: /sign in with google/i })
      );

      expect(mockSignIn).toHaveBeenCalledWith("google", {
        callbackUrl: "/dashboard",
      });
    });

    it("uses callbackUrl from search params", async () => {
      mockSearchParams.set("callbackUrl", "/profile");
      const user = userEvent.setup();
      mockSignIn.mockResolvedValue({ ok: true });
      render(<SignInPage />);

      await user.type(screen.getByLabelText("Email"), "test@example.com");
      await user.type(screen.getByLabelText("Password"), "password123");
      await user.click(
        screen.getByRole("button", { name: /sign in with email and password/i })
      );

      expect(mockSignIn).toHaveBeenCalledWith("credentials", {
        email: "test@example.com",
        password: "password123",
        callbackUrl: "/profile",
      });
    });
  });

  describe("magic link confirmation", () => {
    it("shows confirmation message after magic link is sent", async () => {
      const user = userEvent.setup();
      mockSignIn.mockResolvedValue({ ok: true });
      render(<SignInPage />);

      await user.click(
        screen.getByRole("tab", { name: /magic link/i })
      );
      const emailInput = screen.getByLabelText("Email");
      await user.type(emailInput, "test@example.com");
      await user.click(
        screen.getByRole("button", { name: /send login link/i })
      );

      await waitFor(() => {
        expect(screen.getByText("Check your inbox")).toBeDefined();
      });

      expect(screen.getByText(/test@example.com/)).toBeDefined();
      expect(screen.getByText(/expires in 24 hours/i)).toBeDefined();
    });

    it("allows sending another link after confirmation", async () => {
      const user = userEvent.setup();
      mockSignIn.mockResolvedValue({ ok: true });
      render(<SignInPage />);

      await user.click(
        screen.getByRole("tab", { name: /magic link/i })
      );
      const emailInput = screen.getByLabelText("Email");
      await user.type(emailInput, "test@example.com");
      await user.click(
        screen.getByRole("button", { name: /send login link/i })
      );

      await waitFor(() => {
        expect(screen.getByText("Check your inbox")).toBeDefined();
      });

      await user.click(screen.getByText("Send another link"));

      // Form should be back
      expect(
        screen.getByRole("button", { name: /send login link/i })
      ).toBeDefined();
    });
  });

  describe("error display", () => {
    it("displays error from code search param", () => {
      mockSearchParams.set("code", "invalid_credentials");
      render(<SignInPage />);
      expect(
        screen.getByText("Invalid email or password")
      ).toBeDefined();
    });

    it("displays account locked error", () => {
      mockSearchParams.set("code", "account_locked");
      render(<SignInPage />);
      expect(
        screen.getByText(
          "Account temporarily locked. Try again in 15 minutes."
        )
      ).toBeDefined();
    });

    it("displays magic link failure error", () => {
      mockSearchParams.set("code", "EmailSignin");
      render(<SignInPage />);
      expect(
        screen.getByText(
          "Unable to send login link. Please try password login."
        )
      ).toBeDefined();
    });

    it("displays default error for unknown error codes", () => {
      mockSearchParams.set("code", "unknown_error_code");
      render(<SignInPage />);
      expect(
        screen.getByText("An error occurred during sign in. Please try again.")
      ).toBeDefined();
    });

    it("displays error from error search param", () => {
      mockSearchParams.set("error", "CredentialsSignin");
      render(<SignInPage />);
      expect(
        screen.getByText("Invalid email or password")
      ).toBeDefined();
    });

    it("error banner has alert role", () => {
      mockSearchParams.set("code", "invalid_credentials");
      render(<SignInPage />);
      expect(screen.getByRole("alert")).toBeDefined();
    });
  });

  describe("accessibility", () => {
    it("has proper form labels", () => {
      render(<SignInPage />);
      expect(screen.getByLabelText("Email")).toBeDefined();
      expect(screen.getByLabelText("Password")).toBeDefined();
    });

    it("sets aria-invalid on fields with validation errors", async () => {
      const user = userEvent.setup();
      render(<SignInPage />);

      await user.click(
        screen.getByRole("button", { name: /sign in with email and password/i })
      );

      const emailInput = screen.getByLabelText("Email");
      expect(emailInput.getAttribute("aria-invalid")).toBe("true");
    });

    it("has aria-describedby linking to error messages", async () => {
      const user = userEvent.setup();
      render(<SignInPage />);

      await user.click(
        screen.getByRole("button", { name: /sign in with email and password/i })
      );

      const emailInput = screen.getByLabelText("Email");
      expect(emailInput.getAttribute("aria-describedby")).toBe("email-error");
      expect(document.getElementById("email-error")).toBeDefined();
    });

    it("has aria-label on all interactive auth buttons", () => {
      render(<SignInPage />);
      expect(
        screen.getByRole("button", { name: /sign in with email and password/i })
      ).toBeDefined();
      expect(
        screen.getByRole("button", { name: /sign in with google/i })
      ).toBeDefined();
    });

    it("tab list has proper role", () => {
      render(<SignInPage />);
      expect(screen.getByRole("tablist")).toBeDefined();
    });

    it("tabs have proper roles", () => {
      render(<SignInPage />);
      const tabs = screen.getAllByRole("tab");
      expect(tabs.length).toBe(2);
    });

    it("tab panels have proper roles", () => {
      render(<SignInPage />);
      const panels = screen.getAllByRole("tabpanel");
      expect(panels.length).toBeGreaterThanOrEqual(1);
    });
  });
});
