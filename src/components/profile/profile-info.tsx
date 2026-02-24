"use client";

import { useState } from "react";
import { Pencil, Check, X, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

interface ProfileInfoProps {
  name: string;
  email: string;
  enrolledAt: string | null;
  status: string;
  onNameSave: (name: string) => Promise<void>;
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "Not enrolled";
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function getStatusVariant(status: string): "default" | "secondary" | "destructive" | "outline" {
  switch (status) {
    case "active":
      return "default";
    case "invited":
      return "secondary";
    case "inactive":
      return "destructive";
    default:
      return "outline";
  }
}

export function ProfileInfo({
  name,
  email,
  enrolledAt,
  status,
  onNameSave,
}: ProfileInfoProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState(name);
  const [currentName, setCurrentName] = useState(name);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    const trimmed = editedName.trim();
    if (!trimmed) {
      setError("Name is required");
      return;
    }
    if (trimmed.length > 255) {
      setError("Name must be 255 characters or fewer");
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      await onNameSave(trimmed);
      setCurrentName(trimmed);
      setIsEditing(false);
    } catch {
      setError("Failed to save. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  function handleCancel() {
    setEditedName(currentName);
    setIsEditing(false);
    setError(null);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile Information</CardTitle>
        <CardDescription>
          Your personal information and account details.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="profile-name">Name</Label>
          {isEditing ? (
            <div className="flex items-center gap-2">
              <Input
                id="profile-name"
                value={editedName}
                onChange={(e) => {
                  setEditedName(e.target.value);
                  setError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSave();
                  if (e.key === "Escape") handleCancel();
                }}
                disabled={isSaving}
                aria-invalid={!!error}
                aria-describedby={error ? "name-error" : undefined}
              />
              <Button
                size="icon-sm"
                variant="ghost"
                onClick={handleSave}
                disabled={isSaving}
                aria-label="Save name"
              >
                {isSaving ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  <Check />
                )}
              </Button>
              <Button
                size="icon-sm"
                variant="ghost"
                onClick={handleCancel}
                disabled={isSaving}
                aria-label="Cancel editing"
              >
                <X />
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-sm" data-testid="profile-name">
                {currentName}
              </span>
              <Button
                size="icon-sm"
                variant="ghost"
                onClick={() => setIsEditing(true)}
                aria-label="Edit name"
              >
                <Pencil />
              </Button>
            </div>
          )}
          {error && (
            <p id="name-error" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label>Email</Label>
          <p className="text-sm text-muted-foreground" data-testid="profile-email">
            {email}
          </p>
          <p className="text-xs text-muted-foreground">
            Email address cannot be changed as it is tied to your account.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Enrollment Date</Label>
            <p className="text-sm" data-testid="profile-enrolled-at">
              {formatDate(enrolledAt)}
            </p>
          </div>
          <div className="space-y-2">
            <Label>Account Status</Label>
            <div>
              <Badge variant={getStatusVariant(status)} data-testid="profile-status">
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </Badge>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
