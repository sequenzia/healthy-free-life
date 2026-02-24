"use client";

import { Download, FileText, FileSpreadsheet, File } from "lucide-react";

export interface ResourceItem {
  id: string;
  title: string;
  fileType: string;
  fileUrl: string;
}

function FileTypeIcon({ fileType }: { fileType: string }) {
  const type = fileType.toUpperCase();
  if (type === "PDF") {
    return <FileText className="size-4 text-red-500" aria-hidden="true" />;
  }
  if (type === "XLS" || type === "XLSX") {
    return <FileSpreadsheet className="size-4 text-green-600" aria-hidden="true" />;
  }
  if (type === "DOC" || type === "DOCX") {
    return <FileText className="size-4 text-blue-500" aria-hidden="true" />;
  }
  return <File className="size-4 text-muted-foreground" aria-hidden="true" />;
}

export function ResourceList({ resources }: { resources: ResourceItem[] }) {
  if (resources.length === 0) {
    return null;
  }

  return (
    <section aria-label="Module Resources">
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        Resources
      </h3>
      <ul className="space-y-2">
        {resources.map((resource) => (
          <li key={resource.id}>
            <a
              href={`/api/resources/${resource.id}/download`}
              className="flex items-center gap-3 rounded-md border px-3 py-2.5 transition-colors hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              download
            >
              <FileTypeIcon fileType={resource.fileType} />
              <span className="min-w-0 flex-1 truncate text-sm font-medium">
                {resource.title}
              </span>
              <span className="flex-shrink-0 text-xs text-muted-foreground uppercase">
                {resource.fileType}
              </span>
              <Download className="size-4 flex-shrink-0 text-muted-foreground" aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
