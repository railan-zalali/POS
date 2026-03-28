"use client";

import { ExcelImport } from "@/components/shared";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import type {
  CustomerImportRow,
  CustomerParseResult,
} from "@/lib/excel/customerTemplate";

interface CustomerImportSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImport: (rows: CustomerImportRow[]) => Promise<void>;
  parseFunction: (file: File) => Promise<CustomerParseResult>;
  templateDownload: () => void;
  isLoading?: boolean;
}

export function CustomerImportSheet({
  open,
  onOpenChange,
  onImport,
  parseFunction,
  templateDownload,
  isLoading = false,
}: CustomerImportSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-3xl gap-0 p-0" side="right">
        <SheetHeader className="border-b px-6 py-5 pr-14">
          <SheetTitle>Import Excel Pelanggan</SheetTitle>
        </SheetHeader>
        <div className="p-6">
          <ExcelImport<CustomerImportRow>
            title="Import Excel Pelanggan"
            description="Upload template pelanggan untuk melakukan import massal."
            onImport={onImport}
            parseFunction={parseFunction}
            templateDownload={templateDownload}
            isLoading={isLoading}
          />
        </div>
      </SheetContent>
    </Sheet>
  );
}
