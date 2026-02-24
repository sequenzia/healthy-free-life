"use client";

import { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, Plus, Mail, Clock, CheckCircle2, XCircle } from "lucide-react";

interface Invitation {
  id: string;
  email: string;
  token: string;
  status: "pending" | "accepted" | "expired";
  expiresAt: string;
  createdAt: string;
}

type FilterStatus = "all" | "pending" | "accepted" | "expired";

export default function AdminInvitationsPage() {
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<FilterStatus>("all");
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const fetchInvitations = useCallback(async () => {
    try {
      const response = await fetch(
        `/api/admin/invitations?status=${filter}`,
      );
      const data = await response.json();
      setInvitations(data.invitations ?? []);
    } catch {
      setMessage({ type: "error", text: "Failed to load invitations" });
    } finally {
      setIsLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    setIsLoading(true);
    fetchInvitations();
  }, [fetchInvitations]);

  async function handleSendInvitation(e: React.FormEvent) {
    e.preventDefault();
    setIsSending(true);
    setMessage(null);

    try {
      const response = await fetch("/api/admin/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emails: [inviteEmail] }),
      });

      const data = await response.json();

      if (data.sent > 0) {
        setMessage({
          type: "success",
          text: `Invitation sent to ${inviteEmail}`,
        });
        setInviteEmail("");
        setShowInviteForm(false);
        fetchInvitations();
      } else {
        const failedItem = data.invitations?.find(
          (inv: { status: string }) => inv.status === "failed",
        );
        setMessage({
          type: "error",
          text: failedItem?.error ?? "Failed to send invitation",
        });
      }
    } catch {
      setMessage({ type: "error", text: "Failed to send invitation" });
    } finally {
      setIsSending(false);
    }
  }

  const statusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <Clock className="size-4 text-amber-500" />;
      case "accepted":
        return <CheckCircle2 className="size-4 text-green-600" />;
      case "expired":
        return <XCircle className="size-4 text-red-500" />;
      default:
        return null;
    }
  };

  const statusBadge = (status: string) => {
    const classes: Record<string, string> = {
      pending:
        "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
      accepted:
        "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
      expired:
        "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
    };
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${classes[status] ?? ""}`}
      >
        {statusIcon(status)}
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Invitations</h1>
          <p className="mt-1 text-muted-foreground">
            Manage user invitations to the platform.
          </p>
        </div>
        <Button onClick={() => setShowInviteForm(!showInviteForm)}>
          <Plus className="mr-2 size-4" />
          Invite User
        </Button>
      </div>

      {/* Invite form */}
      {showInviteForm && (
        <div className="rounded-lg border border-border p-4">
          <form onSubmit={handleSendInvitation} className="flex gap-3">
            <div className="flex-1">
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="Enter email address"
                required
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              />
            </div>
            <Button type="submit" disabled={isSending}>
              {isSending ? (
                <Loader2 className="mr-2 size-4 animate-spin" />
              ) : (
                <Mail className="mr-2 size-4" />
              )}
              Send Invitation
            </Button>
          </form>
        </div>
      )}

      {/* Status message */}
      {message && (
        <div
          className={`rounded-md border px-4 py-3 text-sm ${
            message.type === "success"
              ? "border-green-200 bg-green-50 text-green-800 dark:border-green-900 dark:bg-green-900/20 dark:text-green-400"
              : "border-destructive/50 bg-destructive/10 text-destructive"
          }`}
          role="alert"
        >
          {message.text}
        </div>
      )}

      {/* Filter tabs */}
      <div className="flex rounded-lg border border-border p-1">
        {(["all", "pending", "accepted", "expired"] as const).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setFilter(status)}
            className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              filter === status
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </button>
        ))}
      </div>

      {/* Invitations list */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : invitations.length === 0 ? (
        <div className="py-12 text-center text-sm text-muted-foreground">
          No invitations found.
        </div>
      ) : (
        <div className="rounded-lg border border-border">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="px-4 py-3 text-left font-medium">Email</th>
                  <th className="px-4 py-3 text-left font-medium">Status</th>
                  <th className="px-4 py-3 text-left font-medium">Sent</th>
                  <th className="px-4 py-3 text-left font-medium">Expires</th>
                </tr>
              </thead>
              <tbody>
                {invitations.map((inv) => (
                  <tr
                    key={inv.id}
                    className="border-b border-border last:border-0"
                  >
                    <td className="px-4 py-3">{inv.email}</td>
                    <td className="px-4 py-3">{statusBadge(inv.status)}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {new Date(inv.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {new Date(inv.expiresAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
