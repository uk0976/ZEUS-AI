import type { AttachmentCategory, PendingAttachment } from "@/types/zeus";

const DOCUMENT_EXTENSIONS = new Set(["pdf", "docx", "txt", "csv", "xlsx"]);
const IMAGE_EXTENSIONS = new Set(["png", "jpg", "jpeg", "webp"]);
const VIDEO_EXTENSIONS = new Set(["mp4", "mov", "webm"]);

const SIZE_LIMITS: Record<AttachmentCategory, number> = {
  document: 25 * 1024 * 1024, // 25 MB
  image: 10 * 1024 * 1024, // 10 MB
  video: 100 * 1024 * 1024, // 100 MB
};

export const ACCEPTED_FILE_INPUT =
  ".pdf,.docx,.txt,.csv,.xlsx,.png,.jpg,.jpeg,.webp,.mp4,.mov,.webm";

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

function getExtension(fileName: string): string {
  const parts = fileName.toLowerCase().split(".");
  return parts.length > 1 ? parts[parts.length - 1] : "";
}

export function validateAndStageFile(file: File): PendingAttachment {
  const ext = getExtension(file.name);
  let category: AttachmentCategory | null = null;

  if (DOCUMENT_EXTENSIONS.has(ext)) category = "document";
  else if (IMAGE_EXTENSIONS.has(ext)) category = "image";
  else if (VIDEO_EXTENSIONS.has(ext)) category = "video";

  const id = `${file.name}-${file.size}-${crypto.randomUUID().slice(0, 8)}`;

  if (!category) {
    return {
      id,
      file,
      name: file.name,
      size: file.size,
      mimeType: file.type || "application/octet-stream",
      category: "document",
      status: "validation-error",
      errorMessage: `Unsupported file type ".${ext || "unknown"}". Allowed: PDF, DOCX, TXT, CSV, XLSX, PNG, JPG, WebP, MP4, MOV, WebM.`,
    };
  }

  const maxBytes = SIZE_LIMITS[category];
  if (file.size === 0) {
    return {
      id,
      file,
      name: file.name,
      size: file.size,
      mimeType: file.type || "application/octet-stream",
      category,
      status: "validation-error",
      errorMessage: "File is empty (0 B).",
    };
  }

  if (file.size > maxBytes) {
    return {
      id,
      file,
      name: file.name,
      size: file.size,
      mimeType: file.type || "application/octet-stream",
      category,
      status: "validation-error",
      errorMessage: `Exceeds ${formatBytes(maxBytes)} limit for ${category} files.`,
    };
  }

  const previewUrl =
    category === "image" ? URL.createObjectURL(file) : undefined;

  return {
    id,
    file,
    name: file.name,
    size: file.size,
    mimeType: file.type || "application/octet-stream",
    category,
    previewUrl,
    status: "staged-local",
  };
}
