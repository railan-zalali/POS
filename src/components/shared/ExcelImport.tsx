"use client";

import { useState, useCallback } from "react";
import { useDropzone, type FileRejection } from "react-dropzone";
import {
  Upload,
  FileSpreadsheet,
  Download,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export interface ImportError {
  row: number;
  field: string;
  message: string;
}

interface ExcelImportProps<T extends object> {
  onImport: (data: T[]) => Promise<void>;
  parseFunction: (file: File) => Promise<{ valid: T[]; errors: ImportError[] }>;
  templateDownload: () => void;
  title?: string;
  description?: string;
  isLoading?: boolean;
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

type Step = "upload" | "preview" | "confirm";

const STEPS: { key: Step; label: string; number: number }[] = [
  { key: "upload", label: "Upload", number: 1 },
  { key: "preview", label: "Preview", number: 2 },
  { key: "confirm", label: "Konfirmasi", number: 3 },
];

function getStepIndex(step: Step): number {
  return STEPS.findIndex((s) => s.key === step);
}

// ---------------------------------------------------------------------------
// StepIndicator sub-component
// ---------------------------------------------------------------------------

function StepIndicator({ current }: { current: Step }) {
  const currentIdx = getStepIndex(current);

  return (
    <nav aria-label="Import steps" className="flex items-center gap-2">
      {STEPS.map((step, idx) => {
        const isPast = idx < currentIdx;
        const isActive = idx === currentIdx;

        return (
          <div key={step.key} className="flex items-center gap-2">
            {/* Circle */}
            <div className="flex items-center gap-2">
              <div
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : isPast
                      ? "bg-green-500 text-white"
                      : "bg-muted text-muted-foreground",
                )}
              >
                {isPast ? <CheckCircle2 className="h-4 w-4" /> : step.number}
              </div>

              {/* Label */}
              <span
                className={cn(
                  "text-sm",
                  isActive
                    ? "font-semibold text-foreground"
                    : isPast
                      ? "font-medium text-green-600"
                      : "text-muted-foreground",
                )}
              >
                {step.label}
              </span>
            </div>

            {/* Connector */}
            {idx < STEPS.length - 1 && (
              <div
                className={cn(
                  "h-px w-8 transition-colors",
                  isPast ? "bg-green-400" : "bg-border",
                )}
              />
            )}
          </div>
        );
      })}
    </nav>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function ExcelImport<T extends object>({
  onImport,
  parseFunction,
  templateDownload,
  title = "Import Excel",
  description = "Upload file Excel untuk mengimpor data secara massal.",
  isLoading = false,
}: ExcelImportProps<T>) {
  const [step, setStep] = useState<Step>("upload");
  const [file, setFile] = useState<File | null>(null);
  const [validData, setValidData] = useState<T[]>([]);
  const [errors, setErrors] = useState<ImportError[]>([]);
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  // ── Step 1: handle file drop ──────────────────────────────────────────────

  const onDrop = useCallback(
    async (acceptedFiles: File[], rejectedFiles: FileRejection[]) => {
      if (rejectedFiles.length > 0) {
        const first = rejectedFiles[0];
        const errMsg =
          first.errors[0]?.code === "file-invalid-type"
            ? "Format file tidak didukung. Gunakan .xlsx atau .xls."
            : (first.errors[0]?.message ?? "File tidak valid.");
        setParseError(errMsg);
        return;
      }

      const f = acceptedFiles[0];
      if (!f) return;

      setFile(f);
      setParseError(null);
      setIsParsing(true);

      try {
        const result = await parseFunction(f);
        setValidData(result.valid);
        setErrors(result.errors);
        setStep("preview");
      } catch (err) {
        setParseError(
          err instanceof Error
            ? err.message
            : "Gagal membaca file. Pastikan format file benar.",
        );
      } finally {
        setIsParsing(false);
      }
    },
    [parseFunction],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [
        ".xlsx",
      ],
      "application/vnd.ms-excel": [".xls"],
    },
    maxFiles: 1,
    disabled: isParsing,
  });

  // ── Step 3: run import ────────────────────────────────────────────────────

  const handleImport = async () => {
    await onImport(validData);
  };

  // ── Derived preview data ──────────────────────────────────────────────────

  const previewColumns =
    validData.length > 0 ? Object.keys(validData[0] as Record<string, unknown>) : [];
  const previewRows = validData.slice(0, 10) as Array<Record<string, unknown>>;
  const hasErrors = errors.length > 0;

  // ── Helpers ───────────────────────────────────────────────────────────────

  const resetToUpload = () => {
    setStep("upload");
    setFile(null);
    setValidData([]);
    setErrors([]);
    setParseError(null);
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
      </div>

      {/* Step indicator */}
      <StepIndicator current={step} />

      {/* ═══════════════════════════════════════════════════════════════════
          STEP 1 — Upload
      ═══════════════════════════════════════════════════════════════════ */}
      {step === "upload" && (
        <div className="space-y-4">
          {/* Drop zone */}
          <div
            {...getRootProps()}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-10 text-center transition-colors",
              isDragActive
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50 hover:bg-muted/30",
              isParsing && "pointer-events-none opacity-60",
            )}
          >
            <input {...getInputProps()} />

            <div className="flex flex-col items-center gap-3">
              {isParsing ? (
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
              ) : (
                <FileSpreadsheet className="h-10 w-10 text-muted-foreground" />
              )}

              <div>
                <p className="font-medium text-sm">
                  {isParsing
                    ? "Membaca file, mohon tunggu…"
                    : isDragActive
                      ? "Lepaskan file Excel di sini"
                      : "Seret & lepas file Excel, atau klik untuk pilih"}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Format yang didukung: .xlsx, .xls
                </p>
              </div>
            </div>
          </div>

          {/* Parse error */}
          {parseError && (
            <div className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
              <p className="text-sm text-destructive">{parseError}</p>
            </div>
          )}

          {/* Template download hint */}
          <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 p-3">
            <div className="flex items-start gap-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
              <p className="text-xs text-muted-foreground">
                Gunakan template resmi agar format kolom sesuai dan tidak
                terjadi error saat import.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                templateDownload();
              }}
              className="ml-4 shrink-0 gap-2"
            >
              <Download className="h-4 w-4" />
              Download Template
            </Button>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════
          STEP 2 — Preview
      ═══════════════════════════════════════════════════════════════════ */}
      {step === "preview" && (
        <div className="space-y-4">
          {/* Summary badges */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-1.5">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <span className="text-sm font-medium text-green-700">
                {validData.length} baris valid
              </span>
            </div>

            {hasErrors && (
              <div className="flex items-center gap-2 rounded-lg border border-yellow-200 bg-yellow-50 px-3 py-1.5">
                <AlertCircle className="h-4 w-4 text-yellow-600" />
                <span className="text-sm font-medium text-yellow-700">
                  {errors.length} baris error
                </span>
              </div>
            )}

            {file && (
              <span className="ml-auto text-xs text-muted-foreground">
                File: <span className="font-medium">{file.name}</span>
              </span>
            )}
          </div>

          {/* Preview table */}
          {previewColumns.length > 0 ? (
            <div className="rounded-xl border border-border overflow-hidden">
              <ScrollArea className="w-full">
                <div className="max-h-[360px] overflow-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/30 hover:bg-muted/30">
                        <TableHead className="w-12 text-center">#</TableHead>
                        {previewColumns.map((col) => (
                          <TableHead key={col} className="whitespace-nowrap">
                            {col}
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {previewRows.map((row, idx) => (
                        <TableRow key={idx}>
                          <TableCell className="text-center text-muted-foreground tabular-nums text-xs">
                            {idx + 1}
                          </TableCell>
                          {previewColumns.map((col) => (
                            <TableCell
                              key={col}
                              className="whitespace-nowrap text-sm"
                            >
                              {row[col] !== undefined && row[col] !== null ? (
                                String(row[col])
                              ) : (
                                <span className="text-muted-foreground/50 italic text-xs">
                                  —
                                </span>
                              )}
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </ScrollArea>

              {validData.length > 10 && (
                <div className="border-t bg-muted/20 px-4 py-2 text-center text-xs text-muted-foreground">
                  Menampilkan 10 dari{" "}
                  <span className="font-medium">{validData.length}</span> baris
                  valid
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 py-12 text-center">
              <AlertCircle className="mb-2 h-8 w-8 text-muted-foreground" />
              <p className="text-sm font-medium">
                Tidak ada data valid ditemukan
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Periksa kembali file Excel Anda atau unduh template.
              </p>
            </div>
          )}

          {/* Error detail panel */}
          {hasErrors && (
            <div className="rounded-xl border border-yellow-200 bg-yellow-50">
              <div className="flex items-center gap-2 border-b border-yellow-200 px-4 py-2.5">
                <AlertCircle className="h-4 w-4 text-yellow-600" />
                <p className="text-sm font-semibold text-yellow-800">
                  Baris yang tidak valid — akan diabaikan saat import
                </p>
              </div>

              <ScrollArea>
                <ul className="max-h-40 divide-y divide-yellow-100 overflow-auto">
                  {errors.map((err, i) => (
                    <li key={i} className="flex items-start gap-3 px-4 py-2">
                      <span className="mt-0.5 shrink-0 rounded bg-yellow-200 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-yellow-800">
                        Baris {err.row}
                      </span>
                      <span className="text-xs text-yellow-700">
                        <span className="font-medium">[{err.field}]</span>{" "}
                        {err.message}
                      </span>
                    </li>
                  ))}
                </ul>
              </ScrollArea>
            </div>
          )}

          {/* Navigation */}
          <div className="flex items-center gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={resetToUpload}
              className="gap-1.5"
            >
              <ChevronLeft className="h-4 w-4" />
              Kembali
            </Button>

            <Button
              type="button"
              disabled={validData.length === 0}
              onClick={() => setStep("confirm")}
              className="gap-1.5"
            >
              Lanjutkan
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════
          STEP 3 — Confirm
      ═══════════════════════════════════════════════════════════════════ */}
      {step === "confirm" && (
        <div className="space-y-4">
          {/* Summary card */}
          <div className="rounded-xl border border-border bg-card">
            <div className="border-b border-border px-5 py-3">
              <h3 className="font-semibold">Ringkasan Import</h3>
            </div>

            <dl className="divide-y divide-border">
              {/* File name */}
              <div className="flex items-center justify-between px-5 py-3 text-sm">
                <dt className="text-muted-foreground">File</dt>
                <dd className="max-w-[260px] truncate font-medium">
                  {file?.name ?? "-"}
                </dd>
              </div>

              {/* Valid rows */}
              <div className="flex items-center justify-between px-5 py-3 text-sm">
                <dt className="flex items-center gap-1.5 text-muted-foreground">
                  <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                  Data yang akan diimport
                </dt>
                <dd className="font-semibold text-green-600">
                  {validData.length} baris
                </dd>
              </div>

              {/* Error rows */}
              {hasErrors && (
                <div className="flex items-center justify-between px-5 py-3 text-sm">
                  <dt className="flex items-center gap-1.5 text-muted-foreground">
                    <AlertCircle className="h-3.5 w-3.5 text-yellow-500" />
                    Data yang diabaikan (error)
                  </dt>
                  <dd className="font-semibold text-yellow-600">
                    {errors.length} baris
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {/* Warning notice */}
          <div className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/40 p-4">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Klik <strong className="text-foreground">Import</strong> untuk
              mengimpor{" "}
              <strong className="text-foreground">{validData.length}</strong>{" "}
              baris data ke dalam sistem. Proses ini{" "}
              <strong className="text-foreground">
                tidak dapat dibatalkan
              </strong>
              .
            </p>
          </div>

          {/* Navigation */}
          <div className="flex items-center gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => setStep("preview")}
              disabled={isLoading}
              className="gap-1.5"
            >
              <ChevronLeft className="h-4 w-4" />
              Kembali
            </Button>

            <Button
              type="button"
              onClick={handleImport}
              disabled={isLoading || validData.length === 0}
              className="gap-1.5"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Mengimpor…
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4" />
                  Import {validData.length} Data
                </>
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
