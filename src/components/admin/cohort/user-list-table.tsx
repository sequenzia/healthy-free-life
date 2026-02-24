"use client";

import { useState, useMemo } from "react";
import { Search, ArrowUpDown, ExternalLink, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface CohortUser {
  id: string;
  name: string;
  email: string;
  status: "invited" | "active" | "inactive";
  enrolledAt: string | null;
}

interface UserListTableProps {
  users: CohortUser[];
  isLoading: boolean;
}

type SortField = "name" | "email" | "status" | "enrolledAt";
type SortDirection = "asc" | "desc";

function SortableHeader({
  field,
  currentField,
  direction,
  onSort,
  children,
}: {
  field: SortField;
  currentField: SortField;
  direction: SortDirection;
  onSort: (field: SortField) => void;
  children: React.ReactNode;
}) {
  return (
    <TableHead>
      <button
        type="button"
        onClick={() => onSort(field)}
        className="inline-flex items-center gap-1 hover:text-foreground"
        aria-sort={
          currentField === field
            ? direction === "asc"
              ? "ascending"
              : "descending"
            : undefined
        }
      >
        {children}
        <ArrowUpDown className="size-3" />
      </button>
    </TableHead>
  );
}

function statusBadge(status: string) {
  const variants: Record<
    string,
    "default" | "secondary" | "destructive" | "outline"
  > = {
    active: "default",
    invited: "secondary",
    inactive: "destructive",
  };
  return (
    <Badge variant={variants[status] ?? "outline"}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </Badge>
  );
}

export function UserListTable({ users, isLoading }: UserListTableProps) {
  const [search, setSearch] = useState("");
  const [sortField, setSortField] = useState<SortField>("name");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  function toggleSort(field: SortField) {
    if (sortField === field) {
      setSortDirection((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  }

  const filteredAndSorted = useMemo(() => {
    let filtered = users;

    if (search) {
      const lower = search.toLowerCase();
      filtered = filtered.filter(
        (u) =>
          u.name.toLowerCase().includes(lower) ||
          u.email.toLowerCase().includes(lower),
      );
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter((u) => u.status === statusFilter);
    }

    const sorted = [...filtered].sort((a, b) => {
      const dir = sortDirection === "asc" ? 1 : -1;
      switch (sortField) {
        case "name":
          return a.name.localeCompare(b.name) * dir;
        case "email":
          return a.email.localeCompare(b.email) * dir;
        case "status":
          return a.status.localeCompare(b.status) * dir;
        case "enrolledAt": {
          const aDate = a.enrolledAt ?? "";
          const bDate = b.enrolledAt ?? "";
          return aDate.localeCompare(bDate) * dir;
        }
        default:
          return 0;
      }
    });

    return sorted;
  }, [users, search, statusFilter, sortField, sortDirection]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Cohort Users</CardTitle>
        <CardDescription>
          {users.length} user{users.length !== 1 ? "s" : ""} enrolled
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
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
                onClick={() => setStatusFilter(s)}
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
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        ) : filteredAndSorted.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-sm text-muted-foreground">No users found.</p>
            {(search || statusFilter !== "all") && (
              <p className="mt-1 text-xs text-muted-foreground">
                Try adjusting your search or filters.
              </p>
            )}
          </div>
        ) : (
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <SortableHeader
                    field="name"
                    currentField={sortField}
                    direction={sortDirection}
                    onSort={toggleSort}
                  >
                    Name
                  </SortableHeader>
                  <SortableHeader
                    field="email"
                    currentField={sortField}
                    direction={sortDirection}
                    onSort={toggleSort}
                  >
                    Email
                  </SortableHeader>
                  <SortableHeader
                    field="status"
                    currentField={sortField}
                    direction={sortDirection}
                    onSort={toggleSort}
                  >
                    Status
                  </SortableHeader>
                  <SortableHeader
                    field="enrolledAt"
                    currentField={sortField}
                    direction={sortDirection}
                    onSort={toggleSort}
                  >
                    Enrolled
                  </SortableHeader>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAndSorted.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.name}</TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>{statusBadge(user.status)}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {user.enrolledAt
                        ? new Date(user.enrolledAt).toLocaleDateString()
                        : "--"}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        asChild
                      >
                        <a
                          href={`/admin/users?search=${encodeURIComponent(user.email)}`}
                          title="View user profile"
                        >
                          <ExternalLink className="size-4" />
                        </a>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
