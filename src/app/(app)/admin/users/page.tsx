"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Search,
  Plus,
  Users,
  UserPlus,
  UserX,
  UserCheck,
  Loader2,
  Mail,
  ChevronLeft,
  ChevronRight,
  Eye,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface UserRow {
  id: string;
  email: string;
  name: string;
  role: "user" | "admin";
  status: "invited" | "active" | "inactive";
  cohortId: string | null;
  cohortName: string | null;
  enrolledAt: string | null;
  createdAt: string;
}

interface Cohort {
  id: string;
  name: string;
  startDate: string;
}

interface InviteResult {
  email: string;
  status: "sent" | "failed" | "queued" | "invalid";
  error?: string;
}

type StatusFilter = "all" | "invited" | "active" | "inactive";

export default function AdminUsersPage() {
  // User list state
  const [users, setUsers] = useState<UserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [pageSize] = useState(20);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  // Cohorts
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [cohortFilter, setCohortFilter] = useState<string>("all");

  // Invite modal state
  const [showInviteDialog, setShowInviteDialog] = useState(false);
  const [inviteMode, setInviteMode] = useState<"single" | "batch">("single");
  const [inviteEmail, setInviteEmail] = useState("");
  const [batchEmails, setBatchEmails] = useState("");
  const [inviteCohortId, setInviteCohortId] = useState<string>("");
  const [isSending, setIsSending] = useState(false);
  const [inviteResults, setInviteResults] = useState<InviteResult[] | null>(
    null,
  );

  // User action modals
  const [selectedUser, setSelectedUser] = useState<UserRow | null>(null);
  const [showStatusDialog, setShowStatusDialog] = useState(false);
  const [showCohortDialog, setShowCohortDialog] = useState(false);
  const [assignCohortId, setAssignCohortId] = useState<string>("");
  const [isUpdating, setIsUpdating] = useState(false);

  // General messages
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Fetch cohorts on mount
  useEffect(() => {
    async function fetchCohorts() {
      try {
        const res = await fetch("/api/admin/users?action=cohorts");
        const data = await res.json();
        setCohorts(data.cohorts ?? []);
      } catch {
        // silently fail - cohorts are optional
      }
    }
    fetchCohorts();
  }, []);

  // Fetch users
  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        pageSize: pageSize.toString(),
        status: statusFilter,
      });
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (cohortFilter && cohortFilter !== "all")
        params.set("cohortId", cohortFilter);

      const res = await fetch(`/api/admin/users?${params.toString()}`);
      const data = await res.json();

      setUsers(data.users ?? []);
      setTotal(data.total ?? 0);
      setTotalPages(data.totalPages ?? 1);
    } catch {
      setMessage({ type: "error", text: "Failed to load users" });
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, statusFilter, debouncedSearch, cohortFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Send invitation(s)
  async function handleSendInvitations(e: React.FormEvent) {
    e.preventDefault();
    setIsSending(true);
    setInviteResults(null);
    setMessage(null);

    const emails =
      inviteMode === "single"
        ? [inviteEmail.trim()]
        : batchEmails
            .split(/[\n,;]+/)
            .map((e) => e.trim())
            .filter(Boolean);

    if (emails.length === 0) {
      setMessage({ type: "error", text: "Please enter at least one email" });
      setIsSending(false);
      return;
    }

    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          emails,
          cohortId: inviteCohortId || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.error ?? "Failed to send invitations",
        });
        setIsSending(false);
        return;
      }

      setInviteResults(data.results ?? []);

      const successCount = data.sent ?? 0;
      const queuedCount = data.queued ?? 0;
      const failedCount = data.failed ?? 0;
      const invalidCount = data.invalidCount ?? 0;

      const parts: string[] = [];
      if (successCount > 0) parts.push(`${successCount} sent`);
      if (queuedCount > 0) parts.push(`${queuedCount} queued for retry`);
      if (failedCount > 0) parts.push(`${failedCount} failed`);
      if (invalidCount > 0) parts.push(`${invalidCount} invalid`);

      setMessage({
        type: failedCount > 0 || invalidCount > 0 ? "error" : "success",
        text: `Invitations: ${parts.join(", ")}`,
      });

      if (successCount > 0 || queuedCount > 0) {
        fetchUsers();
      }
    } catch {
      setMessage({ type: "error", text: "Failed to send invitations" });
    } finally {
      setIsSending(false);
    }
  }

  // Update user status
  async function handleUpdateStatus(
    user: UserRow,
    newStatus: "active" | "inactive",
  ) {
    setIsUpdating(true);
    setMessage(null);

    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, status: newStatus }),
      });

      const data = await res.json();

      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.error ?? "Failed to update user",
        });
        setIsUpdating(false);
        return;
      }

      setMessage({
        type: "success",
        text: `${user.name} has been ${newStatus === "active" ? "reactivated" : "deactivated"}`,
      });
      setShowStatusDialog(false);
      setSelectedUser(null);
      fetchUsers();
    } catch {
      setMessage({ type: "error", text: "Failed to update user status" });
    } finally {
      setIsUpdating(false);
    }
  }

  // Assign cohort
  async function handleAssignCohort() {
    if (!selectedUser || !assignCohortId) return;
    setIsUpdating(true);
    setMessage(null);

    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: selectedUser.id,
          cohortId: assignCohortId === "none" ? null : assignCohortId,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.error ?? "Failed to assign cohort",
        });
        setIsUpdating(false);
        return;
      }

      const cohortName =
        assignCohortId === "none"
          ? "no cohort"
          : cohorts.find((c) => c.id === assignCohortId)?.name ?? "cohort";

      setMessage({
        type: "success",
        text: `${selectedUser.name} assigned to ${cohortName}`,
      });
      setShowCohortDialog(false);
      setSelectedUser(null);
      setAssignCohortId("");
      fetchUsers();
    } catch {
      setMessage({ type: "error", text: "Failed to assign cohort" });
    } finally {
      setIsUpdating(false);
    }
  }

  function resetInviteForm() {
    setInviteEmail("");
    setBatchEmails("");
    setInviteCohortId("");
    setInviteResults(null);
    setInviteMode("single");
  }

  const statusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      active: "default",
      invited: "secondary",
      inactive: "destructive",
    };
    return (
      <Badge variant={variants[status] ?? "outline"}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            User Management
          </h1>
          <p className="mt-1 text-muted-foreground">
            Manage program participants, invitations, and user accounts.
          </p>
        </div>
        <Button
          onClick={() => {
            resetInviteForm();
            setShowInviteDialog(true);
          }}
        >
          <Plus className="mr-2 size-4" />
          Invite Users
        </Button>
      </div>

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

      {/* Search and filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="flex rounded-lg border border-border p-1">
          {(["all", "active", "invited", "inactive"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setStatusFilter(s);
                setPage(1);
              }}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                statusFilter === s
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>

        {cohorts.length > 0 && (
          <Select
            value={cohortFilter}
            onValueChange={(v) => {
              setCohortFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="All Cohorts" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Cohorts</SelectItem>
              {cohorts.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <span className="text-sm text-muted-foreground">
          {total} user{total !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Users table */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : users.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Users className="mb-3 size-10 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">No users found.</p>
          {(search || statusFilter !== "all") && (
            <p className="mt-1 text-xs text-muted-foreground">
              Try adjusting your search or filters.
            </p>
          )}
        </div>
      ) : (
        <>
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Cohort</TableHead>
                  <TableHead>Enrolled</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.name}</TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>{statusBadge(user.status)}</TableCell>
                    <TableCell>
                      {user.cohortName ?? (
                        <span className="text-muted-foreground">--</span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {user.enrolledAt
                        ? new Date(user.enrolledAt).toLocaleDateString()
                        : "--"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          asChild
                          title="View profile"
                        >
                          <Link href={`/admin/users/${user.id}`}>
                            <Eye className="size-4" />
                          </Link>
                        </Button>
                        {user.status === "active" ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedUser(user);
                              setShowStatusDialog(true);
                            }}
                            title="Deactivate user"
                          >
                            <UserX className="size-4" />
                          </Button>
                        ) : user.status === "inactive" ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedUser(user);
                              setShowStatusDialog(true);
                            }}
                            title="Reactivate user"
                          >
                            <UserCheck className="size-4" />
                          </Button>
                        ) : null}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedUser(user);
                            setAssignCohortId(user.cohortId ?? "none");
                            setShowCohortDialog(true);
                          }}
                          title="Assign cohort"
                        >
                          <UserPlus className="size-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Page {page} of {totalPages} ({total} total)
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <ChevronLeft className="mr-1 size-4" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight className="ml-1 size-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Invite Users Dialog */}
      <Dialog
        open={showInviteDialog}
        onOpenChange={(open) => {
          setShowInviteDialog(open);
          if (!open) resetInviteForm();
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Invite Users</DialogTitle>
            <DialogDescription>
              Send invitation emails to new users. They will receive a
              registration link.
            </DialogDescription>
          </DialogHeader>

          {inviteResults ? (
            <div className="space-y-3">
              <h3 className="text-sm font-medium">Invitation Results</h3>
              <div className="max-h-60 overflow-y-auto rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Email</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {inviteResults.map((r, i) => (
                      <TableRow key={i}>
                        <TableCell className="text-sm">{r.email}</TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              r.status === "sent"
                                ? "default"
                                : r.status === "queued"
                                  ? "secondary"
                                  : "destructive"
                            }
                          >
                            {r.status}
                          </Badge>
                          {r.error && (
                            <p className="mt-0.5 text-xs text-destructive">
                              {r.error}
                            </p>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    resetInviteForm();
                  }}
                >
                  Send More
                </Button>
                <Button onClick={() => setShowInviteDialog(false)}>Done</Button>
              </DialogFooter>
            </div>
          ) : (
            <form onSubmit={handleSendInvitations} className="space-y-4">
              {/* Mode toggle */}
              <div className="flex rounded-lg border border-border p-1">
                <button
                  type="button"
                  onClick={() => setInviteMode("single")}
                  className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                    inviteMode === "single"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Mail className="mr-1.5 inline size-3.5" />
                  Single
                </button>
                <button
                  type="button"
                  onClick={() => setInviteMode("batch")}
                  className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                    inviteMode === "batch"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Users className="mr-1.5 inline size-3.5" />
                  Batch
                </button>
              </div>

              {inviteMode === "single" ? (
                <div>
                  <label
                    htmlFor="invite-email"
                    className="mb-1.5 block text-sm font-medium"
                  >
                    Email Address
                  </label>
                  <Input
                    id="invite-email"
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="user@example.com"
                    required
                  />
                </div>
              ) : (
                <div>
                  <label
                    htmlFor="batch-emails"
                    className="mb-1.5 block text-sm font-medium"
                  >
                    Email Addresses
                  </label>
                  <Textarea
                    id="batch-emails"
                    value={batchEmails}
                    onChange={(e) => setBatchEmails(e.target.value)}
                    placeholder="Enter emails separated by commas, semicolons, or new lines..."
                    rows={5}
                    required
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    Separate emails with commas, semicolons, or new lines.
                  </p>
                </div>
              )}

              {cohorts.length > 0 && (
                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Assign to Cohort (optional)
                  </label>
                  <Select
                    value={inviteCohortId}
                    onValueChange={setInviteCohortId}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="No cohort" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No cohort</SelectItem>
                      {cohorts.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowInviteDialog(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSending}>
                  {isSending && (
                    <Loader2 className="mr-2 size-4 animate-spin" />
                  )}
                  Send{" "}
                  {inviteMode === "single"
                    ? "Invitation"
                    : "Invitations"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Deactivate/Reactivate Dialog */}
      <Dialog
        open={showStatusDialog}
        onOpenChange={(open) => {
          setShowStatusDialog(open);
          if (!open) setSelectedUser(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {selectedUser?.status === "active"
                ? "Deactivate User"
                : "Reactivate User"}
            </DialogTitle>
            <DialogDescription>
              {selectedUser?.status === "active"
                ? `This will revoke ${selectedUser?.name}'s access to the platform. Their data will be preserved.`
                : `This will restore ${selectedUser?.name}'s access to the platform.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowStatusDialog(false);
                setSelectedUser(null);
              }}
            >
              Cancel
            </Button>
            <Button
              variant={
                selectedUser?.status === "active" ? "destructive" : "default"
              }
              disabled={isUpdating}
              onClick={() => {
                if (!selectedUser) return;
                handleUpdateStatus(
                  selectedUser,
                  selectedUser.status === "active" ? "inactive" : "active",
                );
              }}
            >
              {isUpdating && <Loader2 className="mr-2 size-4 animate-spin" />}
              {selectedUser?.status === "active"
                ? "Deactivate"
                : "Reactivate"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Assign Cohort Dialog */}
      <Dialog
        open={showCohortDialog}
        onOpenChange={(open) => {
          setShowCohortDialog(open);
          if (!open) {
            setSelectedUser(null);
            setAssignCohortId("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Cohort</DialogTitle>
            <DialogDescription>
              Assign {selectedUser?.name} to a program cohort.
            </DialogDescription>
          </DialogHeader>
          <div>
            <Select value={assignCohortId} onValueChange={setAssignCohortId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a cohort" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No cohort</SelectItem>
                {cohorts.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowCohortDialog(false);
                setSelectedUser(null);
                setAssignCohortId("");
              }}
            >
              Cancel
            </Button>
            <Button disabled={isUpdating || !assignCohortId} onClick={handleAssignCohort}>
              {isUpdating && <Loader2 className="mr-2 size-4 animate-spin" />}
              Assign Cohort
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
