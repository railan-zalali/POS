"use client";

import { useState, useCallback } from "react";
import { useDropzone, type FileRejection } from "react-dropzone";
import {
  ArrowLeft,
  ArrowRight,
  X,
  Upload,
  Loader2,
  AlertCircle,
  ImageIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

interface ImageUploadProps {
  value?: string[];
  onChange: (urls: string[]) => void;
  bucket: string;
  folder?: string;
  maxFiles?: number;
  maxSizeMB?: number;
  accept?: Record<string, string[]>;
  disabled?: boolean;
  className?: string;
}

interface UploadItem {
  id: string;
  file: File;
  progress: number;
  error?: string;
  done: boolean;
}

function generateId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function ImageUpload({
  value = [],
  onChange,
  bucket,
  folder = "",
  maxFiles = 5,
  maxSizeMB = 5,
  accept = {
    "image/png": [".png"],
    "image/jpeg": [".jpg", ".jpeg"],
    "image/webp": [".webp"],
    "image/gif": [".gif"],
  },
  disabled = false,
  className,
}: ImageUploadProps) {
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [dropErrors, setDropErrors] = useState<string[]>([]);

  const maxBytes = maxSizeMB * 1024 * 1024;
  const remainingSlots = maxFiles - value.length;
  const isAtLimit = remainingSlots <= 0;

  // ── Upload a single file to Supabase Storage ────────────────────────────────
  const uploadFile = useCallback(
    async (item: UploadItem): Promise<string> => {
      const supabase = createClient();
      const ext = item.file.name.split(".").pop() ?? "jpg";
      const timestamp = Date.now();
      const randomSuffix = Math.random().toString(36).slice(2, 8);
      const fileName = `${timestamp}-${randomSuffix}.${ext}`;
      const storagePath = folder ? `${folder}/${fileName}` : fileName;

      const { data, error } = await supabase.storage
        .from(bucket)
        .upload(storagePath, item.file, { upsert: false });

      if (error) throw new Error(error.message);

      const { data: urlData } = supabase.storage
        .from(bucket)
        .getPublicUrl(data.path);

      return urlData.publicUrl;
    },
    [bucket, folder],
  );

  // ── Process dropped / selected files ────────────────────────────────────────
  const onDrop = useCallback(
    async (acceptedFiles: File[], rejectedFiles: FileRejection[]) => {
      // Collect rejection messages
      const newDropErrors: string[] = [];
      for (const { file, errors } of rejectedFiles) {
        for (const err of errors) {
          if (err.code === "file-too-large") {
            newDropErrors.push(
              `"${file.name}" melebihi ukuran maksimum ${maxSizeMB} MB.`,
            );
          } else if (err.code === "file-invalid-type") {
            newDropErrors.push(
              `"${file.name}" bukan format gambar yang didukung.`,
            );
          } else {
            newDropErrors.push(`"${file.name}": ${err.message}`);
          }
        }
      }

      // Enforce slot limit
      const filesToProcess = acceptedFiles.slice(0, remainingSlots);
      if (acceptedFiles.length > remainingSlots) {
        newDropErrors.push(
          `Hanya ${remainingSlots} slot tersisa. ${acceptedFiles.length - remainingSlots} file diabaikan.`,
        );
      }

      setDropErrors(newDropErrors);
      if (filesToProcess.length === 0) return;

      // Build upload queue
      const newItems: UploadItem[] = filesToProcess.map((file) => ({
        id: generateId(),
        file,
        progress: 0,
        done: false,
      }));

      setUploads((prev) => [...prev, ...newItems]);

      // Upload sequentially to avoid overwhelming the connection
      const uploadedUrls: string[] = [];
      for (const item of newItems) {
        // Mark as in-progress
        setUploads((prev) =>
          prev.map((u) => (u.id === item.id ? { ...u, progress: 40 } : u)),
        );

        try {
          const url = await uploadFile(item);
          uploadedUrls.push(url);
          setUploads((prev) =>
            prev.map((u) =>
              u.id === item.id ? { ...u, progress: 100, done: true } : u,
            ),
          );
        } catch (err) {
          const message =
            err instanceof Error ? err.message : "Gagal mengunggah";
          setUploads((prev) =>
            prev.map((u) =>
              u.id === item.id
                ? { ...u, progress: 0, error: message, done: true }
                : u,
            ),
          );
          newDropErrors.push(`"${item.file.name}": ${message}`);
          setDropErrors([...newDropErrors]);
        }
      }

      // Merge successful URLs into value
      if (uploadedUrls.length > 0) {
        onChange([...value, ...uploadedUrls]);
      }

      // Clear completed upload indicators after a short delay
      setTimeout(() => {
        setUploads((prev) => prev.filter((u) => !u.done));
      }, 1500);
    },
    [value, onChange, uploadFile, remainingSlots, maxSizeMB],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept,
    maxSize: maxBytes,
    multiple: true,
    disabled: disabled || isAtLimit,
  });

  // ── Remove an already-uploaded image ────────────────────────────────────────
  const handleRemove = (urlToRemove: string) => {
    onChange(value.filter((u) => u !== urlToRemove));
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= value.length) return;

    const nextValue = [...value];
    [nextValue[index], nextValue[targetIndex]] = [
      nextValue[targetIndex],
      nextValue[index],
    ];
    onChange(nextValue);
  };

  const isUploading = uploads.some((u) => !u.done);

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <div className={cn("space-y-3", className)}>
      {/* Drop zone — hide when limit reached */}
      {!isAtLimit && (
        <div
          {...getRootProps()}
          className={cn(
            "relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition-colors",
            isDragActive
              ? "border-primary bg-primary/5"
              : "border-border hover:border-primary/40 hover:bg-muted/30",
            (disabled || isUploading) && "pointer-events-none opacity-60",
            "cursor-pointer",
          )}
        >
          <input {...getInputProps()} />

          <div className="flex flex-col items-center gap-2">
            {isUploading ? (
              <Loader2 className="h-9 w-9 animate-spin text-primary" />
            ) : (
              <Upload className="h-9 w-9 text-muted-foreground" />
            )}

            <div>
              <p className="text-sm font-medium">
                {isDragActive
                  ? "Lepaskan gambar di sini…"
                  : isUploading
                    ? "Sedang mengunggah…"
                    : "Seret & lepas gambar, atau klik untuk pilih"}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                PNG, JPG, WEBP, GIF · Maks {maxSizeMB} MB per file ·{" "}
                {remainingSlots} slot tersisa dari {maxFiles}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Per-file upload progress rows */}
      {uploads.length > 0 && (
        <ul className="space-y-2">
          {uploads.map((u) => (
            <li
              key={u.id}
              className="flex items-center gap-3 rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm"
            >
              {u.error ? (
                <AlertCircle className="h-4 w-4 shrink-0 text-destructive" />
              ) : u.done ? (
                <div className="h-4 w-4 shrink-0 rounded-full bg-green-500 flex items-center justify-center">
                  <svg
                    className="h-2.5 w-2.5 text-white"
                    viewBox="0 0 12 12"
                    fill="none"
                  >
                    <path
                      d="M2 6l3 3 5-5"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              ) : (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" />
              )}

              <span className="flex-1 truncate text-muted-foreground">
                {u.file.name}
              </span>

              {u.error ? (
                <span className="shrink-0 text-xs text-destructive">
                  {u.error}
                </span>
              ) : (
                <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                  {u.done ? "100%" : `${u.progress}%`}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* Drop / rejection errors */}
      {dropErrors.length > 0 && (
        <ul className="space-y-1">
          {dropErrors.map((err, idx) => (
            <li
              key={idx}
              className="flex items-start gap-1.5 text-xs text-destructive"
            >
              <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" />
              {err}
            </li>
          ))}
        </ul>
      )}

      {/* Uploaded image previews */}
      {value.length > 0 && (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5">
          {value.map((url, idx) => (
            <div key={url} className="group relative aspect-square">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`Gambar ${idx + 1}`}
                className="h-full w-full rounded-lg border border-border object-cover"
                loading="lazy"
                onError={(e) => {
                  // Fallback when image fails to load
                  const target = e.currentTarget;
                  target.style.display = "none";
                  const parent = target.parentElement;
                  if (parent) {
                    const fallback = parent.querySelector(
                      "[data-fallback]",
                    ) as HTMLElement | null;
                    if (fallback) fallback.style.display = "flex";
                  }
                }}
              />

              {/* Error fallback placeholder */}
              <div
                data-fallback=""
                className="hidden h-full w-full items-center justify-center rounded-lg border border-border bg-muted"
              >
                <ImageIcon className="h-6 w-6 text-muted-foreground" />
              </div>

              {/* Remove button */}
              {!disabled && (
                <button
                  type="button"
                  aria-label={`Hapus gambar ${idx + 1}`}
                  onClick={() => handleRemove(url)}
                  className={cn(
                    "absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full",
                    "bg-destructive text-destructive-foreground shadow",
                    "opacity-0 transition-opacity group-hover:opacity-100",
                    "focus:opacity-100 focus:outline-none focus:ring-2 focus:ring-destructive/50",
                  )}
                >
                  <X className="h-3 w-3" />
                </button>
              )}

              {/* Reorder controls */}
              {!disabled && value.length > 1 && (
                <div className="absolute left-1 top-1 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                  <button
                    type="button"
                    aria-label={`Pindahkan gambar ${idx + 1} ke kiri`}
                    onClick={() => handleMove(idx, -1)}
                    disabled={idx === 0}
                    className={cn(
                      "flex h-5 w-5 items-center justify-center rounded-full shadow",
                      "bg-black/55 text-white backdrop-blur",
                      "hover:bg-black/70 focus:outline-none focus:ring-2 focus:ring-primary/40",
                      idx === 0 && "cursor-not-allowed opacity-40 hover:bg-black/55",
                    )}
                  >
                    <ArrowLeft className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Pindahkan gambar ${idx + 1} ke kanan`}
                    onClick={() => handleMove(idx, 1)}
                    disabled={idx === value.length - 1}
                    className={cn(
                      "flex h-5 w-5 items-center justify-center rounded-full shadow",
                      "bg-black/55 text-white backdrop-blur",
                      "hover:bg-black/70 focus:outline-none focus:ring-2 focus:ring-primary/40",
                      idx === value.length - 1 &&
                        "cursor-not-allowed opacity-40 hover:bg-black/55",
                    )}
                  >
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              )}

              {/* Image index badge */}
              <span className="pointer-events-none absolute bottom-1 left-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-black/50 px-1 text-[10px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
                {idx + 1}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
