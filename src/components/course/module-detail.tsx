"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { VideoEmbed } from "./video-embed";
import { ResourceList, type ResourceItem } from "./resource-list";

export interface ModuleDetailData {
  id: string;
  title: string;
  description: string | null;
  phase: "prepare" | "reboot";
  contentBody: string | null;
  videoEmbedCode: string | null;
  resources: ResourceItem[];
  viewedAt: string | null;
  completedAt: string | null;
}

export interface AdjacentModule {
  id: string;
  title: string;
}

interface ModuleDetailProps {
  module: ModuleDetailData;
  previousModule: AdjacentModule | null;
  nextModule: AdjacentModule | null;
}

export function ModuleDetail({
  module,
  previousModule,
  nextModule,
}: ModuleDetailProps) {
  const [isCompleted, setIsCompleted] = useState(!!module.completedAt);
  const [isMarking, setIsMarking] = useState(false);

  async function handleMarkComplete() {
    setIsMarking(true);
    try {
      const res = await fetch(`/api/course/modules/${module.id}/progress`, {
        method: "POST",
      });
      if (res.ok) {
        setIsCompleted(true);
      }
    } catch {
      // Silently fail -- user can retry
    } finally {
      setIsMarking(false);
    }
  }

  const phaseLabel = module.phase === "prepare" ? "Prepare" : "Reboot";

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <div className="mb-2 flex items-center gap-2">
          <Link
            href="/course"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Course
          </Link>
          <span className="text-sm text-muted-foreground">/</span>
          <Badge variant="outline" className="text-xs">
            {phaseLabel}
          </Badge>
        </div>
        <h1 className="text-2xl font-bold tracking-tight">{module.title}</h1>
        {module.description && (
          <p className="mt-2 text-muted-foreground">{module.description}</p>
        )}
      </div>

      {/* Video Embed */}
      {module.videoEmbedCode && (
        <section aria-label="Module Video">
          <VideoEmbed
            embedCode={module.videoEmbedCode}
            moduleTitle={module.title}
          />
        </section>
      )}

      {/* Content Body */}
      {module.contentBody && (
        <section aria-label="Module Content">
          <div
            className="prose prose-sm max-w-none dark:prose-invert"
            dangerouslySetInnerHTML={{ __html: module.contentBody }}
          />
        </section>
      )}

      {/* No content fallback */}
      {!module.videoEmbedCode && !module.contentBody && (
        <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed py-12 text-center">
          <p className="text-sm text-muted-foreground">
            This module has no content yet. Check back later.
          </p>
        </div>
      )}

      {/* Resources */}
      {module.resources.length > 0 && (
        <ResourceList resources={module.resources} />
      )}

      {/* Mark as Complete */}
      <div className="flex items-center justify-between rounded-lg border bg-card px-4 py-3">
        <div className="flex items-center gap-2">
          {isCompleted ? (
            <>
              <CheckCircle2 className="size-5 text-emerald-600" />
              <span className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
                Module completed
              </span>
            </>
          ) : (
            <span className="text-sm text-muted-foreground">
              Mark this module as complete when you are finished.
            </span>
          )}
        </div>
        {!isCompleted && (
          <Button
            onClick={handleMarkComplete}
            disabled={isMarking}
            size="sm"
          >
            {isMarking ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <CheckCircle2 className="size-4" />
                Mark Complete
              </>
            )}
          </Button>
        )}
      </div>

      {/* Navigation */}
      <nav
        className="flex items-center justify-between border-t pt-6"
        aria-label="Module navigation"
      >
        {previousModule ? (
          <Button variant="ghost" size="sm" asChild>
            <Link href={`/course/${previousModule.id}`}>
              <ArrowLeft className="size-4" />
              <span className="hidden sm:inline">{previousModule.title}</span>
              <span className="sm:hidden">Previous</span>
            </Link>
          </Button>
        ) : (
          <div />
        )}
        {nextModule ? (
          <Button variant="ghost" size="sm" asChild>
            <Link href={`/course/${nextModule.id}`}>
              <span className="hidden sm:inline">{nextModule.title}</span>
              <span className="sm:hidden">Next</span>
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        ) : (
          <div />
        )}
      </nav>
    </div>
  );
}
