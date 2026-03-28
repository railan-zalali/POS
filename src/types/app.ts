import type { Database } from "./database";

// Re-export convenient type helpers
export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];

export type TablesInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];

export type TablesUpdate<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];

export type Enums<T extends keyof Database["public"]["Enums"]> =
  Database["public"]["Enums"][T];

// =====================
// App-specific types
// =====================

export interface UserProfile {
  id: string;
  email?: string;
  full_name: string;
  phone?: string | null;
  avatar_url?: string | null;
  employee_id?: string | null;
  status: "active" | "inactive" | "suspended";
  roles: string[];
  permissions: string[];
}

// Cart types for POS
export interface CartItem {
  id: string; // temporary ID for cart
  productId: string;
  productCode: string;
  productName: string;
  unitId: string;
  unitName: string;
  quantity: number;
  baseQuantity?: number;
  unitFactor?: number;
  unitPrice: number;
  discountPercent: number;
  discountAmount: number;
  subtotal: number;
  purchasePrice: number; // for HPP calculation
  imageUrl?: string;
  // FIFO/FEFO tracking
  batchAllocations?: BatchAllocation[];
}

export interface BatchAllocation {
  batchId: string;
  batchNumber: string;
  quantityTaken: number;
  purchasePrice: number;
  expireDate?: string | null;
}

export interface CartState {
  items: CartItem[];
  customerId?: string;
  customerName?: string;
  discountTotal: number;
  discountType: "percent" | "nominal";
  notes?: string;
}

// Payment
export interface PaymentMethod {
  method: "cash" | "transfer" | "credit" | "split";
  amount: number;
  reference?: string;
  proofUrl?: string;
  bankName?: string;
}

export interface SplitPaymentItem {
  method: "cash" | "transfer" | "credit";
  amount: number;
  reference?: string;
  bankName?: string;
}

// Draft
export interface DraftTransaction {
  id: string;
  draftName?: string;
  customerId?: string;
  customerName?: string;
  items: CartItem[];
  discountTotal: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// PO Grouping
export interface POGroup {
  supplierId: string;
  supplierName: string;
  supplierCode: string;
  items: POItem[];
  total: number;
}

export interface POItem {
  productId: string;
  productCode: string;
  productName: string;
  supplierId: string;
  supplierName: string;
  unitId: string;
  unitName: string;
  quantityOrdered: number;
  unitPrice: number;
  subtotal: number;
  notes?: string;
}

export interface PurchaseDraftItem extends POItem {
  imageUrl?: string | null;
  productStock?: number;
}

export interface GRNDraftItem extends PurchaseDraftItem {
  quantityReceived: number;
  batchNumber?: string;
  expireDate?: string;
  poItemId?: string;
}

// Stock Opname
export interface StockOpnameDraftItem {
  productId: string;
  productCode: string;
  productName: string;
  unitId: string;
  unitName: string;
  systemStock: number;
  actualStock: number;
  notes?: string;
}

// Reports
export interface DateRange {
  from: Date;
  to: Date;
}

export interface ReportFilters {
  dateRange?: DateRange;
  categoryId?: string;
  productId?: string;
  supplierId?: string;
  customerId?: string;
  cashierId?: string;
  paymentMethod?: string;
  status?: string;
}

// Stock check result
export interface StockCheckResult {
  productId: string;
  productName: string;
  requestedQty: number;
  availableQty: number;
  isSufficient: boolean;
}

// KPI Data
export interface DashboardKPI {
  todaySales: number;
  todayTransactions: number;
  weekSales: number;
  weekTransactions: number;
  monthSales: number;
  monthGrowthPercent: number;
  totalCustomers: number;
  lowStockCount: number;
  totalReceivables: number;
}

// Settings
export interface StoreInfo {
  name: string;
  address: string;
  phone: string;
  email: string;
  logo_url: string;
  tax_number: string;
}

export interface TaxSettings {
  enabled: boolean;
  rate: number;
  label: string;
}

export interface ReceiptSettings {
  print_auto: boolean;
  footer_text: string;
  show_cashier: boolean;
  show_logo?: boolean;
}

export interface InvoiceFormat {
  prefix: string;
  separator: string;
  include_date: boolean;
  sequence_length: number;
}

// Permission check
export type PermissionModule =
  | "dashboard"
  | "products"
  | "categories"
  | "suppliers"
  | "customers"
  | "sales"
  | "purchases"
  | "stock"
  | "reports"
  | "users"
  | "roles"
  | "settings";

export type PermissionAction =
  | "view"
  | "create"
  | "edit"
  | "delete"
  | "import"
  | "cancel"
  | "draft"
  | "receive"
  | "adjust"
  | "opname"
  | "sales"
  | "purchases"
  | "stock"
  | "profit"
  | "receivables"
  | "expiry"
  | "manage";
