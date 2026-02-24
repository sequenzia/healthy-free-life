"use client";

import { useCallback, useRef, useState } from "react";
import { AlertTriangle, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";

interface VideoEmbedProps {
  embedCode: string;
  moduleTitle: string;
}

/**
 * Allowlisted iframe attributes for embed sanitization.
 * Only these attributes are preserved when sanitizing embed HTML.
 */
const ALLOWED_IFRAME_ATTRS = new Set([
  "src",
  "width",
  "height",
  "allow",
  "allowfullscreen",
  "frameborder",
  "title",
  "loading",
  "referrerpolicy",
  "sandbox",
  "style",
]);

/**
 * Allowed URL protocols for the iframe src attribute.
 */
const ALLOWED_PROTOCOLS = ["https:"];

/**
 * Sanitizes an HTML embed code string, stripping everything except
 * a single `<iframe>` with allowlisted attributes. This prevents
 * script injection, event handler attributes, and unexpected HTML
 * elements from being rendered.
 *
 * Returns the sanitized iframe HTML string, or null if the embed
 * code does not contain a valid iframe with an HTTPS src.
 */
export function sanitizeEmbedCode(embedCode: string): string | null {
  // Parse the embed code to extract iframe attributes
  const iframeMatch = embedCode.match(/<iframe\s+([^>]*)(?:\/>|>[\s\S]*?<\/iframe>)/i);
  if (!iframeMatch) return null;

  const attrsString = iframeMatch[1];

  // Parse individual attributes using a regex that handles both quoted and boolean attrs
  const attrRegex = /(\w[\w-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|(\S+)))?/g;
  const attrs: Record<string, string> = {};

  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(attrsString)) !== null) {
    const name = match[1].toLowerCase();
    const value = match[2] ?? match[3] ?? match[4] ?? "";
    if (ALLOWED_IFRAME_ATTRS.has(name)) {
      attrs[name] = value;
    }
  }

  // Validate the src attribute has an allowed protocol
  if (!attrs.src) return null;

  try {
    const url = new URL(attrs.src);
    if (!ALLOWED_PROTOCOLS.includes(url.protocol)) return null;
  } catch {
    return null;
  }

  // Rebuild the iframe with only allowlisted attributes
  const sanitizedAttrs = Object.entries(attrs)
    .map(([key, value]) => {
      if (key === "allowfullscreen" && value === "") {
        return key;
      }
      return `${key}="${value.replace(/"/g, "&quot;")}"`;
    })
    .join(" ");

  return `<iframe ${sanitizedAttrs}></iframe>`;
}

/**
 * Extracts the src URL from an embed code string.
 */
export function extractVideoUrl(embedCode: string): string | null {
  const srcMatch = embedCode.match(/src=["']([^"']+)["']/);
  return srcMatch?.[1] ?? null;
}

/**
 * Renders a membership.io / Searchie video embed with sanitization,
 * a loading skeleton, responsive 16:9 container, and error fallback.
 *
 * ## Domain Restriction (membership.io / Searchie)
 *
 * Videos hosted on membership.io (Searchie) support domain-based embed
 * restrictions. To configure:
 *
 * 1. Log in to your membership.io / Searchie dashboard
 * 2. Navigate to the video/media settings
 * 3. Under "Embed Settings" or "Domain Restrictions", add your
 *    production domain(s) (e.g., `healthyfreelife.com`)
 * 4. Enable "Restrict embedding to listed domains only"
 *
 * When domain restriction is active, the iframe will only load on
 * pages served from the allowed domains. On other domains (including
 * localhost during development), the iframe may show a blank screen
 * or an access-denied message from membership.io.
 *
 * For local development, temporarily add `localhost` to the allowed
 * domains list, or disable domain restrictions.
 */
export function VideoEmbed({ embedCode, moduleTitle }: VideoEmbedProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const videoUrl = extractVideoUrl(embedCode);
  const sanitizedHtml = sanitizeEmbedCode(embedCode);

  const handleIframeSetup = useCallback(
    (el: HTMLDivElement | null) => {
      if (!el) return;
      const iframe = el.querySelector("iframe");
      if (iframe) {
        iframe.addEventListener("load", () => setIsLoading(false));
        iframe.addEventListener("error", () => {
          setIsLoading(false);
          setHasError(true);
        });
      } else {
        // No iframe found after sanitization — treat as error
        setIsLoading(false);
        setHasError(true);
      }
    },
    [],
  );

  // If sanitization stripped everything, show error fallback
  if (!sanitizedHtml) {
    return (
      <ErrorFallback
        moduleTitle={moduleTitle}
        videoUrl={videoUrl}
        onRetry={() => {
          // No-op: can't retry with invalid embed code
        }}
      />
    );
  }

  if (hasError) {
    return (
      <ErrorFallback
        moduleTitle={moduleTitle}
        videoUrl={videoUrl}
        onRetry={() => {
          setHasError(false);
          setIsLoading(true);
        }}
      />
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full overflow-hidden rounded-lg"
      style={{ aspectRatio: "16 / 9" }}
    >
      {/* Loading skeleton shown while iframe loads */}
      {isLoading && (
        <div
          className="absolute inset-0 z-10 animate-pulse rounded-lg bg-muted"
          aria-label="Loading video"
          role="status"
        >
          <div className="flex h-full flex-col items-center justify-center gap-3">
            <div className="size-12 rounded-full bg-muted-foreground/20" />
            <div className="h-3 w-32 rounded bg-muted-foreground/20" />
          </div>
        </div>
      )}

      {/* Sanitized iframe embed */}
      <div
        className="absolute inset-0 [&>iframe]:h-full [&>iframe]:w-full [&>iframe]:rounded-lg [&>iframe]:border-0"
        dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
        ref={handleIframeSetup}
      />
    </div>
  );
}

/**
 * Error fallback UI shown when the video fails to load or the embed
 * code is invalid. Offers a direct link to the video when available.
 */
function ErrorFallback({
  moduleTitle,
  videoUrl,
  onRetry,
}: {
  moduleTitle: string;
  videoUrl: string | null;
  onRetry: () => void;
}) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-4 rounded-lg border border-dashed bg-muted/30 px-6 py-12 text-center"
      style={{ aspectRatio: "16 / 9" }}
      role="alert"
    >
      <AlertTriangle className="size-8 text-muted-foreground" aria-hidden="true" />
      <div>
        <p className="font-medium text-foreground">Video failed to load</p>
        <p className="mt-1 text-sm text-muted-foreground">
          The video for &quot;{moduleTitle}&quot; could not be displayed.
        </p>
      </div>
      {videoUrl && (
        <Button variant="outline" size="sm" asChild>
          <a href={videoUrl} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="size-4" />
            Open video directly
          </a>
        </Button>
      )}
      <Button variant="ghost" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
