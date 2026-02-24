"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Plus,
  Loader2,
  GripVertical,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Video,
  FileText,
  Upload,
  X,
  AlertTriangle,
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
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// ---- Types ----

interface CourseModule {
  id: string;
  title: string;
  description: string | null;
  phase: "prepare" | "reboot";
  unlockDayOffset: number;
  sortOrder: number;
  contentBody: string | null;
  videoEmbedCode: string | null;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

interface ModuleResource {
  id: string;
  moduleId: string;
  title: string;
  fileUrl: string;
  fileType: string;
  sortOrder: number;
  createdAt: string;
}

interface ModuleFormData {
  title: string;
  description: string;
  phase: "prepare" | "reboot";
  unlockDayOffset: number;
  contentBody: string;
  videoEmbedCode: string;
  isPublished: boolean;
}

const DEFAULT_FORM: ModuleFormData = {
  title: "",
  description: "",
  phase: "prepare",
  unlockDayOffset: 0,
  contentBody: "",
  videoEmbedCode: "",
  isPublished: false,
};

// ---- Sortable Row ----

function SortableModuleRow({
  module: m,
  onEdit,
  onDelete,
  onTogglePublish,
  onPreview,
  isToggling,
}: {
  module: CourseModule;
  onEdit: (m: CourseModule) => void;
  onDelete: (m: CourseModule) => void;
  onTogglePublish: (m: CourseModule) => void;
  onPreview: (m: CourseModule) => void;
  isToggling: string | null;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: m.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <TableRow ref={setNodeRef} style={style}>
      <TableCell className="w-10">
        <button
          type="button"
          className="cursor-grab touch-none text-muted-foreground hover:text-foreground"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-4" />
        </button>
      </TableCell>
      <TableCell className="font-medium">{m.title}</TableCell>
      <TableCell>
        <Badge variant="secondary">Day {m.unlockDayOffset}</Badge>
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-2">
          {m.videoEmbedCode && (
            <span title="Has video">
              <Video className="size-4 text-blue-500" />
            </span>
          )}
          {m.contentBody && (
            <span title="Has content">
              <FileText className="size-4 text-green-500" />
            </span>
          )}
        </div>
      </TableCell>
      <TableCell>
        <Badge variant={m.isPublished ? "default" : "outline"}>
          {m.isPublished ? "Published" : "Draft"}
        </Badge>
      </TableCell>
      <TableCell className="text-right">
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onPreview(m)}
            title="Preview"
          >
            <Eye className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onTogglePublish(m)}
            disabled={isToggling === m.id}
            title={m.isPublished ? "Unpublish" : "Publish"}
          >
            {isToggling === m.id ? (
              <Loader2 className="size-4 animate-spin" />
            ) : m.isPublished ? (
              <EyeOff className="size-4" />
            ) : (
              <Eye className="size-4 text-green-600" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onEdit(m)}
            title="Edit"
          >
            <Pencil className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onDelete(m)}
            title="Delete"
          >
            <Trash2 className="size-4 text-destructive" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}

// ---- Main Page ----

export default function AdminContentPage() {
  // Module list state
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activePhase, setActivePhase] = useState<"prepare" | "reboot">(
    "prepare",
  );

  // CRUD dialog state
  const [showModuleDialog, setShowModuleDialog] = useState(false);
  const [editingModule, setEditingModule] = useState<CourseModule | null>(null);
  const [form, setForm] = useState<ModuleFormData>(DEFAULT_FORM);
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Delete dialog
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CourseModule | null>(null);
  const [deleteProgressCount, setDeleteProgressCount] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  // Preview dialog
  const [showPreviewDialog, setShowPreviewDialog] = useState(false);
  const [previewModule, setPreviewModule] = useState<CourseModule | null>(null);
  const [previewResources, setPreviewResources] = useState<ModuleResource[]>(
    [],
  );

  // Resource upload
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [uploadModuleId, setUploadModuleId] = useState<string | null>(null);
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Publish toggle loading
  const [isToggling, setIsToggling] = useState<string | null>(null);

  // General message
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // File input ref
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Unsaved changes warning
  useEffect(() => {
    function handleBeforeUnload(e: BeforeUnloadEvent) {
      if (hasUnsavedChanges) {
        e.preventDefault();
      }
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  // DnD sensors
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  // ---- Data Fetching ----

  const fetchModules = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/course");
      const data = await res.json();
      setModules(data.modules ?? []);
    } catch {
      setMessage({ type: "error", text: "Failed to load modules" });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchModules();
  }, [fetchModules]);

  // ---- Filtered modules by phase ----

  const phaseModules = modules
    .filter((m) => m.phase === activePhase)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  // ---- Handlers ----

  function updateForm(patch: Partial<ModuleFormData>) {
    setForm((prev) => ({ ...prev, ...patch }));
    setHasUnsavedChanges(true);
  }

  function openCreate() {
    setEditingModule(null);
    setForm({ ...DEFAULT_FORM, phase: activePhase });
    setHasUnsavedChanges(false);
    setShowModuleDialog(true);
  }

  function openEdit(m: CourseModule) {
    setEditingModule(m);
    setForm({
      title: m.title,
      description: m.description ?? "",
      phase: m.phase,
      unlockDayOffset: m.unlockDayOffset,
      contentBody: m.contentBody ?? "",
      videoEmbedCode: m.videoEmbedCode ?? "",
      isPublished: m.isPublished,
    });
    setHasUnsavedChanges(false);
    setShowModuleDialog(true);
  }

  function handleCloseModuleDialog(open: boolean) {
    if (!open && hasUnsavedChanges) {
      const confirmed = window.confirm(
        "You have unsaved changes. Discard them?",
      );
      if (!confirmed) return;
    }
    setShowModuleDialog(open);
    if (!open) {
      setEditingModule(null);
      setForm(DEFAULT_FORM);
      setHasUnsavedChanges(false);
    }
  }

  async function handleSaveModule(e: React.FormEvent) {
    e.preventDefault();
    setIsSaving(true);
    setMessage(null);

    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        phase: form.phase,
        unlockDayOffset: form.unlockDayOffset,
        contentBody: form.contentBody.trim() || null,
        videoEmbedCode: form.videoEmbedCode.trim() || null,
        isPublished: form.isPublished,
      };

      let res: Response;
      if (editingModule) {
        res = await fetch(`/api/admin/course/${editingModule.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        res = await fetch("/api/admin/course", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      const data = await res.json();

      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.error ?? "Failed to save module",
        });
        setIsSaving(false);
        return;
      }

      setMessage({
        type: "success",
        text: editingModule
          ? `"${form.title}" updated successfully`
          : `"${form.title}" created successfully`,
      });
      setShowModuleDialog(false);
      setEditingModule(null);
      setForm(DEFAULT_FORM);
      setHasUnsavedChanges(false);
      fetchModules();
    } catch {
      setMessage({ type: "error", text: "Failed to save module" });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleTogglePublish(m: CourseModule) {
    setIsToggling(m.id);
    setMessage(null);

    try {
      const res = await fetch(`/api/admin/course/${m.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "togglePublish" }),
      });

      if (!res.ok) {
        const data = await res.json();
        setMessage({
          type: "error",
          text: data.error ?? "Failed to toggle publish",
        });
        return;
      }

      // Optimistic update
      setModules((prev) =>
        prev.map((mod) =>
          mod.id === m.id ? { ...mod, isPublished: !mod.isPublished } : mod,
        ),
      );

      setMessage({
        type: "success",
        text: `"${m.title}" ${m.isPublished ? "unpublished" : "published"}`,
      });
    } catch {
      setMessage({ type: "error", text: "Failed to toggle publish" });
    } finally {
      setIsToggling(null);
    }
  }

  async function openDelete(m: CourseModule) {
    setDeleteTarget(m);
    setIsDeleting(false);

    // Check progress count
    try {
      const res = await fetch(`/api/admin/course/${m.id}`);
      const data = await res.json();
      setDeleteProgressCount(data.progressCount ?? 0);
    } catch {
      setDeleteProgressCount(0);
    }

    setShowDeleteDialog(true);
  }

  async function handleDeleteModule() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setMessage(null);

    try {
      const confirmParam =
        deleteProgressCount > 0 ? "?confirm=true" : "";
      const res = await fetch(
        `/api/admin/course/${deleteTarget.id}${confirmParam}`,
        { method: "DELETE" },
      );

      const data = await res.json();

      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.error ?? "Failed to delete module",
        });
        setIsDeleting(false);
        return;
      }

      setMessage({
        type: "success",
        text: `"${deleteTarget.title}" deleted${data.progressDeleted > 0 ? ` (${data.progressDeleted} progress record(s) removed)` : ""}`,
      });
      setShowDeleteDialog(false);
      setDeleteTarget(null);
      fetchModules();
    } catch {
      setMessage({ type: "error", text: "Failed to delete module" });
    } finally {
      setIsDeleting(false);
    }
  }

  async function openPreview(m: CourseModule) {
    setPreviewModule(m);
    setPreviewResources([]);
    setShowPreviewDialog(true);

    try {
      const res = await fetch(`/api/admin/course/${m.id}/resources`);
      const data = await res.json();
      setPreviewResources(data.resources ?? []);
    } catch {
      // Resources may fail to load but preview still shows
    }
  }

  // ---- Drag & Drop Reorder ----

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;

    if (!over || active.id === over.id) return;

    const oldIndex = phaseModules.findIndex((m) => m.id === active.id);
    const newIndex = phaseModules.findIndex((m) => m.id === over.id);

    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(phaseModules, oldIndex, newIndex);

    // Optimistic update
    const reorderItems = reordered.map((m, i) => ({
      ...m,
      sortOrder: i,
    }));

    setModules((prev) => {
      const otherPhase = prev.filter((m) => m.phase !== activePhase);
      return [...otherPhase, ...reorderItems].sort((a, b) => {
        if (a.phase !== b.phase) return a.phase < b.phase ? -1 : 1;
        return a.sortOrder - b.sortOrder;
      });
    });

    // Persist reorder
    try {
      await fetch("/api/admin/course", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: reorderItems.map((m) => ({
            id: m.id,
            sortOrder: m.sortOrder,
          })),
        }),
      });
    } catch {
      setMessage({ type: "error", text: "Failed to save reorder" });
      fetchModules(); // revert to server state
    }
  }

  // ---- Resource Upload ----

  function openUpload(moduleId: string) {
    setUploadModuleId(moduleId);
    setUploadTitle("");
    setUploadFile(null);
    setUploadError(null);
    setShowUploadDialog(true);
  }

  async function handleUploadResource(e: React.FormEvent) {
    e.preventDefault();
    if (!uploadModuleId || !uploadFile) return;

    setIsUploading(true);
    setUploadError(null);

    const formData = new FormData();
    formData.append("file", uploadFile);
    formData.append("moduleId", uploadModuleId);
    formData.append("title", uploadTitle.trim() || uploadFile.name);

    try {
      const res = await fetch("/api/admin/resources/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        setUploadError(data.error ?? "Upload failed");
        setIsUploading(false);
        return;
      }

      setMessage({ type: "success", text: "Resource uploaded successfully" });
      setShowUploadDialog(false);
      fetchModules();
    } catch {
      setUploadError("Upload failed. Please try again.");
    } finally {
      setIsUploading(false);
    }
  }

  async function handleDeleteResource(resourceId: string, moduleId: string) {
    try {
      const res = await fetch(
        `/api/admin/course/${moduleId}/resources?resourceId=${resourceId}`,
        { method: "DELETE" },
      );

      if (!res.ok) {
        const data = await res.json();
        setMessage({
          type: "error",
          text: data.error ?? "Failed to delete resource",
        });
        return;
      }

      setPreviewResources((prev) => prev.filter((r) => r.id !== resourceId));
      setMessage({ type: "success", text: "Resource deleted" });
    } catch {
      setMessage({ type: "error", text: "Failed to delete resource" });
    }
  }

  // ---- Render ----

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Content Management
          </h1>
          <p className="mt-1 text-muted-foreground">
            Manage course modules, resources, and program content.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="mr-2 size-4" />
          New Module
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

      {/* Phase Tabs */}
      <Tabs
        value={activePhase}
        onValueChange={(v) => setActivePhase(v as "prepare" | "reboot")}
      >
        <TabsList>
          <TabsTrigger value="prepare">
            Prepare Phase (
            {modules.filter((m) => m.phase === "prepare").length})
          </TabsTrigger>
          <TabsTrigger value="reboot">
            Reboot Phase ({modules.filter((m) => m.phase === "reboot").length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value={activePhase} className="mt-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : phaseModules.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <FileText className="mb-3 size-10 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                No modules in this phase yet.
              </p>
              <Button variant="outline" className="mt-3" onClick={openCreate}>
                <Plus className="mr-2 size-4" />
                Create First Module
              </Button>
            </div>
          ) : (
            <div className="rounded-lg border">
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={phaseModules.map((m) => m.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-10"></TableHead>
                        <TableHead>Title</TableHead>
                        <TableHead>Unlock</TableHead>
                        <TableHead>Content</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {phaseModules.map((m) => (
                        <SortableModuleRow
                          key={m.id}
                          module={m}
                          onEdit={openEdit}
                          onDelete={openDelete}
                          onTogglePublish={handleTogglePublish}
                          onPreview={openPreview}
                          isToggling={isToggling}
                        />
                      ))}
                    </TableBody>
                  </Table>
                </SortableContext>
              </DndContext>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Create/Edit Module Dialog */}
      <Dialog open={showModuleDialog} onOpenChange={handleCloseModuleDialog}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingModule ? "Edit Module" : "Create Module"}
            </DialogTitle>
            <DialogDescription>
              {editingModule
                ? "Update module content and settings."
                : "Add a new course module."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveModule} className="space-y-4">
            {/* Title */}
            <div>
              <Label htmlFor="module-title">Title</Label>
              <Input
                id="module-title"
                value={form.title}
                onChange={(e) => updateForm({ title: e.target.value })}
                placeholder="Module title"
                required
              />
            </div>

            {/* Description */}
            <div>
              <Label htmlFor="module-description">Description</Label>
              <Textarea
                id="module-description"
                value={form.description}
                onChange={(e) => updateForm({ description: e.target.value })}
                placeholder="Brief description..."
                rows={2}
              />
            </div>

            {/* Phase + Unlock Day */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Phase</Label>
                <Select
                  value={form.phase}
                  onValueChange={(v) =>
                    updateForm({ phase: v as "prepare" | "reboot" })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="prepare">Prepare</SelectItem>
                    <SelectItem value="reboot">Reboot</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="unlock-day">Unlock Day Offset</Label>
                <Input
                  id="unlock-day"
                  type="number"
                  min={0}
                  value={form.unlockDayOffset}
                  onChange={(e) =>
                    updateForm({
                      unlockDayOffset: parseInt(e.target.value, 10) || 0,
                    })
                  }
                />
              </div>
            </div>

            {/* Video Embed */}
            <div>
              <Label htmlFor="video-embed">Video Embed Code</Label>
              <Textarea
                id="video-embed"
                value={form.videoEmbedCode}
                onChange={(e) => updateForm({ videoEmbedCode: e.target.value })}
                placeholder='<iframe src="..." ...></iframe>'
                rows={3}
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Paste the full embed code from YouTube, Vimeo, etc.
              </p>
            </div>

            {/* Content Body */}
            <div>
              <Label htmlFor="content-body">Content Body</Label>
              <Textarea
                id="content-body"
                value={form.contentBody}
                onChange={(e) => updateForm({ contentBody: e.target.value })}
                placeholder="Module content (supports basic text)..."
                rows={8}
                className="font-mono text-sm"
              />
            </div>

            {/* Publish Toggle */}
            <div className="flex items-center gap-3">
              <Switch
                id="is-published"
                checked={form.isPublished}
                onCheckedChange={(checked) =>
                  updateForm({ isPublished: checked })
                }
              />
              <Label htmlFor="is-published">
                {form.isPublished ? "Published" : "Draft"}
              </Label>
            </div>

            {/* Resources section (edit mode only) */}
            {editingModule && (
              <div className="border-t pt-4">
                <div className="mb-2 flex items-center justify-between">
                  <Label>Resources</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openUpload(editingModule.id)}
                  >
                    <Upload className="mr-1.5 size-3.5" />
                    Upload
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Upload PDF resources from the preview panel or use the upload
                  button.
                </p>
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleCloseModuleDialog(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="mr-2 size-4 animate-spin" />}
                {editingModule ? "Save Changes" : "Create Module"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={showDeleteDialog}
        onOpenChange={(open) => {
          setShowDeleteDialog(open);
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Module</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &quot;{deleteTarget?.title}
              &quot;? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          {deleteProgressCount > 0 && (
            <div className="flex items-start gap-3 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-900/20 dark:text-amber-400">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <div>
                <p className="font-medium">User progress will be deleted</p>
                <p className="mt-0.5">
                  {deleteProgressCount} user(s) have progress records on this
                  module. All progress data will be permanently removed.
                </p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowDeleteDialog(false);
                setDeleteTarget(null);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={isDeleting}
              onClick={handleDeleteModule}
            >
              {isDeleting && <Loader2 className="mr-2 size-4 animate-spin" />}
              Delete Module
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog
        open={showPreviewDialog}
        onOpenChange={(open) => {
          setShowPreviewDialog(open);
          if (!open) {
            setPreviewModule(null);
            setPreviewResources([]);
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Preview: {previewModule?.title}</DialogTitle>
            <DialogDescription>
              <span className="inline-flex items-center gap-2">
                <Badge variant="secondary">
                  {previewModule?.phase === "prepare" ? "Prepare" : "Reboot"}{" "}
                  Phase
                </Badge>
                <Badge variant="outline">
                  Day {previewModule?.unlockDayOffset}
                </Badge>
                <Badge
                  variant={
                    previewModule?.isPublished ? "default" : "secondary"
                  }
                >
                  {previewModule?.isPublished ? "Published" : "Draft"}
                </Badge>
              </span>
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Description */}
            {previewModule?.description && (
              <div>
                <h3 className="mb-1 text-sm font-medium text-muted-foreground">
                  Description
                </h3>
                <p className="text-sm">{previewModule.description}</p>
              </div>
            )}

            {/* Video */}
            {previewModule?.videoEmbedCode && (
              <div>
                <h3 className="mb-2 text-sm font-medium text-muted-foreground">
                  Video
                </h3>
                <div
                  className="aspect-video overflow-hidden rounded-lg border bg-muted"
                  dangerouslySetInnerHTML={{
                    __html: previewModule.videoEmbedCode,
                  }}
                />
              </div>
            )}

            {/* Content Body */}
            {previewModule?.contentBody && (
              <div>
                <h3 className="mb-1 text-sm font-medium text-muted-foreground">
                  Content
                </h3>
                <div className="whitespace-pre-wrap rounded-lg border bg-muted/50 p-4 text-sm">
                  {previewModule.contentBody}
                </div>
              </div>
            )}

            {/* Resources */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-medium text-muted-foreground">
                  Resources ({previewResources.length})
                </h3>
                {previewModule && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openUpload(previewModule.id)}
                  >
                    <Upload className="mr-1.5 size-3.5" />
                    Upload Resource
                  </Button>
                )}
              </div>

              {previewResources.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No resources attached.
                </p>
              ) : (
                <div className="space-y-2">
                  {previewResources.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between rounded-md border px-3 py-2"
                    >
                      <div className="flex items-center gap-2">
                        <FileText className="size-4 text-muted-foreground" />
                        <a
                          href={r.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-medium hover:underline"
                        >
                          {r.title}
                        </a>
                        <Badge variant="outline" className="text-xs">
                          {r.fileType}
                        </Badge>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          handleDeleteResource(r.id, r.moduleId)
                        }
                      >
                        <Trash2 className="size-3.5 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => previewModule && openEdit(previewModule)}
            >
              <Pencil className="mr-2 size-4" />
              Edit Module
            </Button>
            <Button onClick={() => setShowPreviewDialog(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Upload Resource Dialog */}
      <Dialog
        open={showUploadDialog}
        onOpenChange={(open) => {
          setShowUploadDialog(open);
          if (!open) {
            setUploadModuleId(null);
            setUploadTitle("");
            setUploadFile(null);
            setUploadError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload Resource</DialogTitle>
            <DialogDescription>
              Upload a PDF or document file as a module resource.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUploadResource} className="space-y-4">
            <div>
              <Label htmlFor="resource-title">Title</Label>
              <Input
                id="resource-title"
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
                placeholder="Resource title (defaults to filename)"
              />
            </div>

            <div>
              <Label>File</Label>
              <div className="mt-1">
                {uploadFile ? (
                  <div className="flex items-center gap-2 rounded-md border px-3 py-2">
                    <FileText className="size-4 text-muted-foreground" />
                    <span className="flex-1 truncate text-sm">
                      {uploadFile.name}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {(uploadFile.size / 1024 / 1024).toFixed(1)} MB
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setUploadFile(null);
                        if (fileInputRef.current) {
                          fileInputRef.current.value = "";
                        }
                      }}
                    >
                      <X className="size-3.5" />
                    </Button>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="mr-2 size-4" />
                    Choose File
                  </Button>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.xls,.xlsx"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setUploadFile(file);
                      if (!uploadTitle) {
                        setUploadTitle(
                          file.name.replace(/\.[^/.]+$/, ""),
                        );
                      }
                    }
                  }}
                />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Supported: PDF, DOC, DOCX, XLS, XLSX (max 50 MB)
              </p>
            </div>

            {uploadError && (
              <div className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {uploadError}
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowUploadDialog(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isUploading || !uploadFile}>
                {isUploading && (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                )}
                Upload
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
