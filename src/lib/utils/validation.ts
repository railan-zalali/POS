import { z } from "zod";

// ---------------------------------------------------------------------------
// Primitive helpers
// ---------------------------------------------------------------------------

/**
 * Creates a required string schema with a localized Indonesian error message.
 * @example requiredString('Nama produk') → z.string().min(1, 'Nama produk wajib diisi')
 */
export function requiredString(fieldName: string) {
  return z
    .string({ error: `${fieldName} wajib diisi` })
    .min(1, `${fieldName} wajib diisi`)
    .trim();
}

/**
 * Creates an optional string that coerces empty strings to undefined.
 * Useful for optional text inputs that might submit an empty string.
 */
export function optionalString() {
  return z
    .string()
    .trim()
    .optional()
    .transform((v) => (v === "" ? undefined : v));
}

// ---------------------------------------------------------------------------
// Contact & Identity
// ---------------------------------------------------------------------------

/**
 * Indonesian phone number.
 * Accepts:  08xxxxxxxxx  or  +628xxxxxxxxx  (8-13 digits after prefix).
 */
export const phoneSchema = z
  .string()
  .trim()
  .regex(
    /^(\+62|62|0)8[1-9][0-9]{6,11}$/,
    "Nomor telepon tidak valid. Gunakan format 08xxx atau +628xxx",
  );

/**
 * Optional phone — same rules, but the field can be absent or empty.
 */
export const phoneOptionalSchema = z
  .string()
  .trim()
  .regex(
    /^(\+62|62|0)8[1-9][0-9]{6,11}$/,
    "Nomor telepon tidak valid. Gunakan format 08xxx atau +628xxx",
  )
  .optional()
  .or(z.literal(""))
  .transform((v) => (v === "" ? undefined : v));

/**
 * NIK (Nomor Induk Kependudukan) — exactly 16 numeric digits.
 */
export const nikSchema = z
  .string()
  .trim()
  .regex(/^\d{16}$/, "NIK harus terdiri dari 16 digit angka");

/**
 * Optional NIK.
 */
export const nikOptionalSchema = z
  .string()
  .trim()
  .regex(/^\d{16}$/, "NIK harus terdiri dari 16 digit angka")
  .optional()
  .or(z.literal(""))
  .transform((v) => (v === "" ? undefined : v));

/**
 * Email — standard format validation.
 */
export const emailSchema = z.string().trim().email("Format email tidak valid");

/**
 * Optional email — empty string is treated as absent.
 */
export const emailOptionalSchema = z
  .string()
  .trim()
  .email("Format email tidak valid")
  .optional()
  .or(z.literal(""))
  .transform((v) => (v === "" ? undefined : v));

// ---------------------------------------------------------------------------
// Numbers & Currency
// ---------------------------------------------------------------------------

/**
 * Positive currency / price value (Rupiah). Must be > 0.
 */
export const currencySchema = z
  .number({ error: "Harga harus berupa angka positif" })
  .positive("Harga harus lebih dari 0");

/**
 * Non-negative currency — allows 0 (e.g. discount fields).
 */
export const currencyNonNegativeSchema = z
  .number({ error: "Nilai harus berupa angka" })
  .min(0, "Nilai tidak boleh negatif");

/**
 * Positive integer quantity (e.g. stock, ordered qty).
 */
export const quantitySchema = z
  .number({ error: "Jumlah harus berupa angka" })
  .int("Jumlah harus berupa bilangan bulat")
  .positive("Jumlah harus lebih dari 0");

/**
 * Non-negative integer — useful for minimum stock / initial stock fields.
 */
export const quantityNonNegativeSchema = z
  .number({ error: "Jumlah harus berupa angka" })
  .int("Jumlah harus berupa bilangan bulat")
  .min(0, "Jumlah tidak boleh negatif");

/**
 * Percentage value between 0 and 100.
 */
export const percentSchema = z
  .number({ error: "Persentase harus berupa angka" })
  .min(0, "Persentase minimal 0")
  .max(100, "Persentase maksimal 100");

// ---------------------------------------------------------------------------
// Dates
// ---------------------------------------------------------------------------

/**
 * Date string in ISO format (YYYY-MM-DD or full ISO timestamp).
 * Does NOT coerce — expects an actual string from a date input.
 */
export const dateSchema = z
  .string()
  .trim()
  .min(1, "Tanggal wajib diisi")
  .refine(
    (val) => {
      const d = new Date(val);
      return !isNaN(d.getTime());
    },
    { message: "Format tanggal tidak valid" },
  );

/**
 * Optional date string — empty string treated as undefined.
 */
export const dateOptionalSchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (val === "" || val === null || val === undefined) return true;
      const d = new Date(val);
      return !isNaN(d.getTime());
    },
    { message: "Format tanggal tidak valid" },
  )
  .optional()
  .or(z.literal(""))
  .transform((v) => (v === "" ? undefined : v));

/**
 * Date that must be in the future (used for expiry dates).
 */
export const futureDateSchema = z
  .string()
  .trim()
  .min(1, "Tanggal wajib diisi")
  .refine(
    (val) => {
      const d = new Date(val);
      return !isNaN(d.getTime());
    },
    { message: "Format tanggal tidak valid" },
  )
  .refine((val) => new Date(val) > new Date(), {
    message: "Tanggal harus di masa mendatang",
  });

// ---------------------------------------------------------------------------
// Product & Inventory codes
// ---------------------------------------------------------------------------

/**
 * Product code: alphanumeric characters, dashes, and underscores only.
 * Maximum 20 characters.
 */
export const productCodeSchema = z
  .string()
  .trim()
  .min(1, "Kode produk wajib diisi")
  .max(20, "Kode produk maksimal 20 karakter")
  .regex(
    /^[A-Za-z0-9_-]+$/,
    "Kode produk hanya boleh mengandung huruf, angka, tanda hubung (-), dan underscore (_)",
  );

/**
 * Optional product code.
 */
export const productCodeOptionalSchema = z
  .string()
  .trim()
  .max(20, "Kode maksimal 20 karakter")
  .regex(
    /^[A-Za-z0-9_-]*$/,
    "Kode hanya boleh mengandung huruf, angka, tanda hubung (-), dan underscore (_)",
  )
  .optional()
  .or(z.literal(""))
  .transform((v) => (v === "" ? undefined : v));

/**
 * Batch number — alphanumeric, dashes, slashes, max 50 chars.
 */
export const batchNumberSchema = z
  .string()
  .trim()
  .min(1, "Nomor batch wajib diisi")
  .max(50, "Nomor batch maksimal 50 karakter");

/**
 * Generic name — used for category, unit, supplier, customer names.
 * Min 2 chars, max 100 chars.
 */
export const nameSchema = z
  .string()
  .trim()
  .min(2, "Nama minimal 2 karakter")
  .max(100, "Nama maksimal 100 karakter");

// ---------------------------------------------------------------------------
// UUID
// ---------------------------------------------------------------------------

/**
 * UUID v4 string.
 */
export const uuidSchema = z.string().uuid("ID tidak valid");

/**
 * Optional UUID.
 */
export const uuidOptionalSchema = z.string().uuid("ID tidak valid").optional();

// ---------------------------------------------------------------------------
// Common composite schemas
// ---------------------------------------------------------------------------

/**
 * Address block — used in forms that capture Indonesian address hierarchy.
 */
export const addressSchema = z.object({
  street: optionalString(),
  village: optionalString(), // kelurahan / desa
  district: optionalString(), // kecamatan
  regency: optionalString(), // kabupaten / kota
  province: optionalString(),
  postal_code: z
    .string()
    .trim()
    .regex(/^\d{5}$/, "Kode pos harus 5 digit")
    .optional()
    .or(z.literal(""))
    .transform((v) => (v === "" ? undefined : v)),
});

export type AddressData = z.infer<typeof addressSchema>;

// ---------------------------------------------------------------------------
// Settings schemas
// ---------------------------------------------------------------------------

export const storeInfoSchema = z.object({
  name: requiredString("Nama toko").max(100, "Nama toko maksimal 100 karakter"),
  address: requiredString("Alamat toko").max(
    255,
    "Alamat maksimal 255 karakter",
  ),
  phone: phoneSchema,
  email: emailOptionalSchema,
  tax_number: z
    .string()
    .trim()
    .max(30, "NPWP maksimal 30 karakter")
    .optional()
    .or(z.literal(""))
    .transform((v) => (v === "" ? undefined : v)),
});

export type StoreInfoFormData = z.infer<typeof storeInfoSchema>;

export const taxSettingsSchema = z.object({
  enabled: z.boolean(),
  rate: percentSchema,
  label: z
    .string()
    .trim()
    .max(20, "Label pajak maksimal 20 karakter")
    .default("PPN"),
});

export type TaxSettingsFormData = z.infer<typeof taxSettingsSchema>;

// ---------------------------------------------------------------------------
// Product schemas
// ---------------------------------------------------------------------------

export const productFormSchema = z
  .object({
    code: productCodeSchema,
    name: requiredString("Nama produk").max(
      200,
      "Nama produk maksimal 200 karakter",
    ),
    description: optionalString(),
    category_id: uuidSchema,
    default_unit_id: uuidSchema,
    purchase_price: currencySchema,
    selling_price: currencySchema,
    min_stock: quantityNonNegativeSchema,
    is_active: z.boolean().default(true),
  })
  .refine((data) => data.selling_price >= data.purchase_price, {
    message: "Harga jual tidak boleh lebih rendah dari harga beli",
    path: ["selling_price"],
  });

export type ProductFormData = z.infer<typeof productFormSchema>;

// ---------------------------------------------------------------------------
// Customer schemas
// ---------------------------------------------------------------------------

export const customerFormSchema = z.object({
  nik: nikOptionalSchema,
  name: requiredString("Nama pelanggan").max(100, "Nama maksimal 100 karakter"),
  phone: phoneOptionalSchema,
  email: emailOptionalSchema,
  address: optionalString(),
  village: optionalString(),
  district: optionalString(),
  regency: optionalString(),
  credit_limit: currencyNonNegativeSchema.optional().default(0),
  notes: optionalString(),
});

export type CustomerFormData = z.infer<typeof customerFormSchema>;

// ---------------------------------------------------------------------------
// Supplier schemas
// ---------------------------------------------------------------------------

export const supplierFormSchema = z.object({
  code: productCodeSchema,
  name: requiredString("Nama supplier").max(100, "Nama maksimal 100 karakter"),
  pic_name: optionalString(),
  phone: phoneOptionalSchema,
  email: emailOptionalSchema,
  address: optionalString(),
  notes: optionalString(),
  is_active: z.boolean().default(true),
});

export type SupplierFormData = z.infer<typeof supplierFormSchema>;

// ---------------------------------------------------------------------------
// Sales / POS schemas
// ---------------------------------------------------------------------------

export const salePaymentSchema = z.object({
  method: z.enum(["cash", "transfer", "credit", "split"]),
  amount: currencySchema,
  reference: optionalString(),
  bank_name: optionalString(),
});

export type SalePaymentFormData = z.infer<typeof salePaymentSchema>;

// ---------------------------------------------------------------------------
// Purchase Order schemas
// ---------------------------------------------------------------------------

export const purchaseOrderItemSchema = z.object({
  product_id: uuidSchema,
  unit_id: uuidSchema,
  quantity_ordered: quantitySchema,
  unit_price: currencySchema,
  notes: optionalString(),
});

export const purchaseOrderFormSchema = z.object({
  supplier_id: uuidSchema,
  order_date: dateSchema,
  expected_delivery_date: dateOptionalSchema,
  notes: optionalString(),
  items: z
    .array(purchaseOrderItemSchema)
    .min(1, "Minimal 1 item dalam purchase order"),
});

export type PurchaseOrderFormData = z.infer<typeof purchaseOrderFormSchema>;

// ---------------------------------------------------------------------------
// GRN schemas
// ---------------------------------------------------------------------------

export const grnItemSchema = z.object({
  po_item_id: uuidOptionalSchema,
  product_id: uuidSchema,
  unit_id: uuidSchema,
  quantity_received: quantitySchema,
  batch_number: batchNumberSchema,
  received_date: dateSchema,
  expire_date: dateOptionalSchema,
  purchase_price: currencySchema,
  notes: optionalString(),
});

export const grnFormSchema = z.object({
  po_id: uuidOptionalSchema,
  supplier_id: uuidSchema,
  received_date: dateSchema,
  notes: optionalString(),
  items: z
    .array(grnItemSchema)
    .min(1, "Minimal 1 item dalam penerimaan barang"),
});

export type GRNFormData = z.infer<typeof grnFormSchema>;

// ---------------------------------------------------------------------------
// Stock opname schemas
// ---------------------------------------------------------------------------

export const stockOpnameItemSchema = z.object({
  product_id: uuidSchema,
  unit_id: uuidSchema,
  system_stock: z.number(),
  actual_stock: quantityNonNegativeSchema,
  notes: optionalString(),
});

export const stockOpnameFormSchema = z.object({
  opname_date: dateSchema,
  notes: optionalString(),
  items: z
    .array(stockOpnameItemSchema)
    .min(1, "Minimal 1 item dalam stock opname"),
});

export type StockOpnameFormData = z.infer<typeof stockOpnameFormSchema>;

// ---------------------------------------------------------------------------
// Role & User schemas
// ---------------------------------------------------------------------------

export const userFormSchema = z.object({
  full_name: requiredString("Nama lengkap").max(100),
  email: emailSchema,
  phone: phoneOptionalSchema,
  employee_id: optionalString(),
  role_ids: z.array(uuidSchema).min(1, "Pilih minimal 1 role"),
});

export type UserFormData = z.infer<typeof userFormSchema>;

export const changePasswordSchema = z
  .object({
    current_password: requiredString("Password lama"),
    new_password: z
      .string()
      .min(8, "Password minimal 8 karakter")
      .max(72, "Password maksimal 72 karakter"),
    confirm_password: requiredString("Konfirmasi password"),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: "Konfirmasi password tidak cocok",
    path: ["confirm_password"],
  });

export type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;
