-- ============================================================
-- TOKO TANI MAKMUR POS - SUPABASE DATABASE SCHEMA
-- Version: 1.0.0
-- Database: PostgreSQL (via Supabase)
-- ============================================================

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- ENUMS
-- ============================================================

CREATE TYPE stock_method_enum AS ENUM ('FIFO', 'FEFO');
CREATE TYPE transaction_status_enum AS ENUM ('draft', 'completed', 'cancelled', 'partial');
CREATE TYPE payment_method_enum AS ENUM ('cash', 'transfer', 'credit', 'split');
CREATE TYPE po_status_enum AS ENUM ('draft', 'submitted', 'partial_received', 'fully_received', 'cancelled');
CREATE TYPE grn_status_enum AS ENUM ('partial', 'complete');
CREATE TYPE stock_movement_type_enum AS ENUM ('purchase_in', 'sale_out', 'adjustment_in', 'adjustment_out', 'return_in', 'return_out');
CREATE TYPE batch_status_enum AS ENUM ('active', 'exhausted', 'expired');
CREATE TYPE user_status_enum AS ENUM ('active', 'inactive', 'suspended');

-- ============================================================
-- SETTINGS TABLE
-- ============================================================

CREATE TABLE settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  key VARCHAR(100) UNIQUE NOT NULL,
  value JSONB NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Default settings
INSERT INTO settings (key, value, description) VALUES
  ('store_info', '{"name":"Toko Tani Makmur","address":"","phone":"","email":"","logo_url":"","tax_number":""}', 'Informasi toko'),
  ('invoice_format', '{"prefix":"TTM","separator":"-","include_date":true,"sequence_length":4}', 'Format nomor invoice'),
  ('po_format', '{"prefix":"PO","separator":"-","include_supplier":true,"include_date":true,"sequence_length":4}', 'Format nomor PO'),
  ('grn_format', '{"prefix":"GRN","separator":"-","include_date":true,"sequence_length":4}', 'Format nomor GRN'),
  ('default_stock_method', '"FEFO"', 'Metode stok default: FIFO atau FEFO'),
  ('tax_settings', '{"enabled":false,"rate":11,"label":"PPN"}', 'Pengaturan pajak'),
  ('low_stock_alert', '{"enabled":true,"days_before":0}', 'Alert stok minimum'),
  ('expire_alert', '{"enabled":true,"days_before":30}', 'Alert produk akan expired'),
  ('currency', '{"code":"IDR","symbol":"Rp","decimal_places":0,"thousand_separator":"."}', 'Pengaturan mata uang'),
  ('receipt_settings', '{"print_auto":false,"footer_text":"Terima kasih telah berbelanja!","show_cashier":true}', 'Pengaturan struk');

-- ============================================================
-- ROLES & PERMISSIONS
-- ============================================================

CREATE TABLE roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(50) UNIQUE NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  description TEXT,
  is_system BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE permissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  module VARCHAR(50) NOT NULL,
  action VARCHAR(50) NOT NULL,
  description TEXT,
  UNIQUE(module, action)
);

CREATE TABLE role_permissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  UNIQUE(role_id, permission_id)
);

-- Seed default roles
INSERT INTO roles (name, display_name, description, is_system) VALUES
  ('admin', 'Administrator', 'Akses penuh ke semua fitur', true),
  ('manager', 'Manager', 'Akses ke laporan, produk, dan transaksi', true),
  ('cashier', 'Kasir', 'Akses transaksi penjualan saja', true),
  ('warehouse', 'Gudang', 'Akses pembelian dan stok', true),
  ('accountant', 'Akuntan', 'Akses laporan keuangan', true);

-- Seed permissions
INSERT INTO permissions (module, action, description) VALUES
  -- Dashboard
  ('dashboard', 'view', 'Lihat dashboard'),
  -- Products
  ('products', 'view', 'Lihat produk'),
  ('products', 'create', 'Tambah produk'),
  ('products', 'edit', 'Edit produk'),
  ('products', 'delete', 'Hapus produk'),
  ('products', 'import', 'Import produk Excel'),
  -- Categories
  ('categories', 'view', 'Lihat kategori'),
  ('categories', 'create', 'Tambah kategori'),
  ('categories', 'edit', 'Edit kategori'),
  ('categories', 'delete', 'Hapus kategori'),
  -- Suppliers
  ('suppliers', 'view', 'Lihat supplier'),
  ('suppliers', 'create', 'Tambah supplier'),
  ('suppliers', 'edit', 'Edit supplier'),
  ('suppliers', 'delete', 'Hapus supplier'),
  -- Customers
  ('customers', 'view', 'Lihat pelanggan'),
  ('customers', 'create', 'Tambah pelanggan'),
  ('customers', 'edit', 'Edit pelanggan'),
  ('customers', 'delete', 'Hapus pelanggan'),
  ('customers', 'import', 'Import pelanggan Excel'),
  -- Sales
  ('sales', 'view', 'Lihat transaksi penjualan'),
  ('sales', 'create', 'Buat transaksi penjualan'),
  ('sales', 'edit', 'Edit transaksi penjualan'),
  ('sales', 'cancel', 'Batalkan transaksi'),
  ('sales', 'draft', 'Simpan draft transaksi'),
  -- Purchases
  ('purchases', 'view', 'Lihat PO pembelian'),
  ('purchases', 'create', 'Buat PO pembelian'),
  ('purchases', 'edit', 'Edit PO'),
  ('purchases', 'cancel', 'Batalkan PO'),
  ('purchases', 'receive', 'Terima barang (GRN)'),
  -- Stock
  ('stock', 'view', 'Lihat stok & pergerakan'),
  ('stock', 'adjust', 'Adjustment stok'),
  ('stock', 'opname', 'Stok opname'),
  -- Reports
  ('reports', 'sales', 'Laporan penjualan'),
  ('reports', 'purchases', 'Laporan pembelian'),
  ('reports', 'stock', 'Laporan stok'),
  ('reports', 'profit', 'Laporan laba rugi'),
  ('reports', 'receivables', 'Laporan piutang'),
  ('reports', 'expiry', 'Laporan kadaluarsa'),
  -- Users
  ('users', 'view', 'Lihat pengguna'),
  ('users', 'create', 'Tambah pengguna'),
  ('users', 'edit', 'Edit pengguna'),
  ('users', 'delete', 'Hapus pengguna'),
  -- Roles
  ('roles', 'view', 'Lihat hak akses'),
  ('roles', 'manage', 'Kelola hak akses'),
  -- Settings
  ('settings', 'view', 'Lihat pengaturan'),
  ('settings', 'edit', 'Edit pengaturan');

-- ============================================================
-- USERS (extends Supabase auth.users)
-- ============================================================

CREATE TABLE user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  employee_id VARCHAR(20) UNIQUE,
  full_name VARCHAR(100) NOT NULL,
  phone VARCHAR(20),
  avatar_url TEXT,
  status user_status_enum DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE user_roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  UNIQUE(user_id, role_id)
);

-- ============================================================
-- CATEGORIES
-- ============================================================

CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code VARCHAR(10) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  color VARCHAR(7) DEFAULT '#16a34a',
  icon VARCHAR(50) DEFAULT 'package',
  stock_method stock_method_enum DEFAULT 'FEFO',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed categories for toko tani
INSERT INTO categories (code, name, description, color, stock_method) VALUES
  ('PUPUK', 'Pupuk', 'Pupuk tanaman berbagai jenis', '#16a34a', 'FEFO'),
  ('OBAT', 'Obat-obatan', 'Pestisida, fungisida, herbisida', '#dc2626', 'FEFO'),
  ('BENIH', 'Benih & Bibit', 'Benih tanaman padi, sayuran, dll', '#ca8a04', 'FEFO'),
  ('ALAT', 'Alat Pertanian', 'Cangkul, sprayer, selang, dll', '#2563eb', 'FIFO'),
  ('LAINNYA', 'Lainnya', 'Produk lainnya', '#6b7280', 'FIFO');

-- ============================================================
-- SUPPLIERS
-- ============================================================

CREATE TABLE suppliers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code VARCHAR(20) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  pic_name VARCHAR(100),
  address TEXT,
  phone VARCHAR(20),
  email VARCHAR(100),
  bank_name VARCHAR(50),
  bank_account VARCHAR(50),
  bank_account_name VARCHAR(100),
  notes TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- UNITS
-- ============================================================

CREATE TABLE units (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(50) UNIQUE NOT NULL,  -- Pcs, Kg, Liter, Botol, Karton, Sak, dll
  symbol VARCHAR(10) NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed units
INSERT INTO units (name, symbol, description) VALUES
  ('Pcs', 'pcs', 'Satuan buah/pieces'),
  ('Kilogram', 'kg', 'Satuan berat kilogram'),
  ('Gram', 'g', 'Satuan berat gram'),
  ('Liter', 'L', 'Satuan volume liter'),
  ('Mililiter', 'ml', 'Satuan volume mililiter'),
  ('Botol', 'btl', 'Satuan botol'),
  ('Karton', 'ktn', 'Satuan karton/dus'),
  ('Sak', 'sak', 'Satuan sak/karung'),
  ('Lusin', 'lsn', 'Satuan lusin (12 pcs)'),
  ('Pak', 'pak', 'Satuan pak/bungkus');

-- ============================================================
-- PRODUCTS
-- ============================================================

CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code VARCHAR(30) UNIQUE NOT NULL,
  name VARCHAR(150) NOT NULL,
  description TEXT,
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  base_unit_id UUID REFERENCES units(id) ON DELETE SET NULL,
  purchase_price DECIMAL(15,2) DEFAULT 0,
  selling_price DECIMAL(15,2) DEFAULT 0,
  current_stock DECIMAL(15,3) DEFAULT 0,
  min_stock DECIMAL(15,3) DEFAULT 0,
  image_urls TEXT[] DEFAULT '{}',
  barcode VARCHAR(50),
  is_active BOOLEAN DEFAULT true,
  notes TEXT,
  created_by UUID REFERENCES user_profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Product-Supplier relationship (produk bisa punya multiple supplier)
CREATE TABLE product_suppliers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  supplier_id UUID NOT NULL REFERENCES suppliers(id) ON DELETE CASCADE,
  supplier_product_code VARCHAR(50),
  purchase_price DECIMAL(15,2),
  is_primary BOOLEAN DEFAULT false,
  UNIQUE(product_id, supplier_id)
);

-- Product Units (multiple satuan per produk dengan konversi)
CREATE TABLE product_units (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  unit_id UUID NOT NULL REFERENCES units(id) ON DELETE RESTRICT,
  conversion_factor DECIMAL(15,4) NOT NULL DEFAULT 1,
  purchase_price DECIMAL(15,2) DEFAULT 0,
  selling_price DECIMAL(15,2) DEFAULT 0,
  is_base_unit BOOLEAN DEFAULT false,
  is_purchase_unit BOOLEAN DEFAULT false,
  is_selling_unit BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(product_id, unit_id)
);

-- ============================================================
-- PRODUCT BATCHES (FIFO/FEFO Core)
-- ============================================================

CREATE TABLE product_batches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  batch_number VARCHAR(50) NOT NULL,
  grn_id UUID,  -- FK ke grn setelah tabel dibuat
  received_date DATE NOT NULL DEFAULT CURRENT_DATE,
  expire_date DATE,
  purchase_price DECIMAL(15,2) NOT NULL DEFAULT 0,
  initial_qty DECIMAL(15,3) NOT NULL DEFAULT 0,
  remaining_qty DECIMAL(15,3) NOT NULL DEFAULT 0,
  unit_id UUID REFERENCES units(id),
  status batch_status_enum DEFAULT 'active',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_product_batches_product ON product_batches(product_id);
CREATE INDEX idx_product_batches_status ON product_batches(status);
CREATE INDEX idx_product_batches_received ON product_batches(received_date);
CREATE INDEX idx_product_batches_expire ON product_batches(expire_date);

-- ============================================================
-- CUSTOMERS
-- ============================================================

CREATE TABLE customers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code VARCHAR(20) UNIQUE,
  nik VARCHAR(20),
  name VARCHAR(100) NOT NULL,
  address TEXT,
  village VARCHAR(100),   -- Desa
  district VARCHAR(100),  -- Kecamatan
  regency VARCHAR(100),   -- Kabupaten
  phone VARCHAR(20),
  email VARCHAR(100),
  credit_limit DECIMAL(15,2) DEFAULT 0,
  outstanding_balance DECIMAL(15,2) DEFAULT 0,
  notes TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_customers_name ON customers(name);
CREATE INDEX idx_customers_nik ON customers(nik);
CREATE INDEX idx_customers_phone ON customers(phone);

-- ============================================================
-- INVOICE SEQUENCES
-- ============================================================

CREATE TABLE invoice_sequences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  prefix VARCHAR(20) NOT NULL,
  date_key VARCHAR(10) NOT NULL,  -- YYYYMMDD
  last_sequence INTEGER DEFAULT 0,
  UNIQUE(prefix, date_key)
);

-- Function to generate next sequence
CREATE OR REPLACE FUNCTION get_next_invoice_number(p_prefix VARCHAR, p_length INTEGER DEFAULT 4)
RETURNS VARCHAR AS $$
DECLARE
  v_date_key VARCHAR(10);
  v_sequence INTEGER;
  v_result VARCHAR(50);
BEGIN
  v_date_key := TO_CHAR(NOW(), 'YYYYMMDD');
  
  INSERT INTO invoice_sequences (prefix, date_key, last_sequence)
  VALUES (p_prefix, v_date_key, 1)
  ON CONFLICT (prefix, date_key)
  DO UPDATE SET last_sequence = invoice_sequences.last_sequence + 1
  RETURNING last_sequence INTO v_sequence;
  
  v_result := p_prefix || '-' || v_date_key || '-' || LPAD(v_sequence::TEXT, p_length, '0');
  RETURN v_result;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- SALE DRAFTS
-- ============================================================

CREATE TABLE sale_drafts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  draft_name VARCHAR(100),
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  items JSONB NOT NULL DEFAULT '[]',
  discount_total DECIMAL(15,2) DEFAULT 0,
  notes TEXT,
  created_by UUID REFERENCES user_profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- SALES TRANSACTIONS
-- ============================================================

CREATE TABLE sales_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_number VARCHAR(50) UNIQUE NOT NULL,
  transaction_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  customer_name VARCHAR(100),  -- snapshot nama saat transaksi
  cashier_id UUID NOT NULL REFERENCES user_profiles(id),
  
  -- Totals
  subtotal DECIMAL(15,2) NOT NULL DEFAULT 0,
  discount_amount DECIMAL(15,2) DEFAULT 0,
  tax_amount DECIMAL(15,2) DEFAULT 0,
  total_amount DECIMAL(15,2) NOT NULL DEFAULT 0,
  
  -- Payment
  payment_method payment_method_enum NOT NULL,
  amount_paid DECIMAL(15,2) DEFAULT 0,
  change_amount DECIMAL(15,2) DEFAULT 0,
  payment_reference VARCHAR(100),  -- no. referensi transfer
  payment_proof_url TEXT,
  
  -- Credit
  credit_amount DECIMAL(15,2) DEFAULT 0,
  dp_amount DECIMAL(15,2) DEFAULT 0,
  
  status transaction_status_enum DEFAULT 'completed',
  notes TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_sales_date ON sales_transactions(transaction_date);
CREATE INDEX idx_sales_customer ON sales_transactions(customer_id);
CREATE INDEX idx_sales_cashier ON sales_transactions(cashier_id);
CREATE INDEX idx_sales_invoice ON sales_transactions(invoice_number);

-- Sales Transaction Items
CREATE TABLE sales_transaction_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  transaction_id UUID NOT NULL REFERENCES sales_transactions(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id),
  product_code VARCHAR(30),
  product_name VARCHAR(150),  -- snapshot
  unit_id UUID REFERENCES units(id),
  unit_name VARCHAR(50),
  quantity DECIMAL(15,3) NOT NULL,
  unit_price DECIMAL(15,2) NOT NULL,
  discount_percent DECIMAL(5,2) DEFAULT 0,
  discount_amount DECIMAL(15,2) DEFAULT 0,
  subtotal DECIMAL(15,2) NOT NULL,
  purchase_price DECIMAL(15,2) DEFAULT 0,  -- HPP snapshot
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Sales Item Batch (FIFO/FEFO tracking)
CREATE TABLE sales_item_batches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sale_item_id UUID NOT NULL REFERENCES sales_transaction_items(id) ON DELETE CASCADE,
  batch_id UUID NOT NULL REFERENCES product_batches(id),
  quantity_taken DECIMAL(15,3) NOT NULL
);

-- Split payment detail
CREATE TABLE sale_payment_details (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  transaction_id UUID NOT NULL REFERENCES sales_transactions(id) ON DELETE CASCADE,
  payment_method payment_method_enum NOT NULL,
  amount DECIMAL(15,2) NOT NULL,
  reference VARCHAR(100),
  proof_url TEXT
);

-- ============================================================
-- PURCHASE ORDERS
-- ============================================================

CREATE TABLE purchase_orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  po_number VARCHAR(50) UNIQUE NOT NULL,
  supplier_id UUID NOT NULL REFERENCES suppliers(id),
  supplier_name VARCHAR(100),  -- snapshot
  order_date DATE NOT NULL DEFAULT CURRENT_DATE,
  expected_delivery_date DATE,
  
  subtotal DECIMAL(15,2) DEFAULT 0,
  tax_amount DECIMAL(15,2) DEFAULT 0,
  total_amount DECIMAL(15,2) DEFAULT 0,
  
  status po_status_enum DEFAULT 'draft',
  notes TEXT,
  created_by UUID REFERENCES user_profiles(id),
  approved_by UUID REFERENCES user_profiles(id),
  approved_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_po_supplier ON purchase_orders(supplier_id);
CREATE INDEX idx_po_date ON purchase_orders(order_date);
CREATE INDEX idx_po_status ON purchase_orders(status);

CREATE TABLE purchase_order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  po_id UUID NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id),
  product_code VARCHAR(30),
  product_name VARCHAR(150),  -- snapshot
  unit_id UUID REFERENCES units(id),
  unit_name VARCHAR(50),
  quantity_ordered DECIMAL(15,3) NOT NULL,
  quantity_received DECIMAL(15,3) DEFAULT 0,
  unit_price DECIMAL(15,2) NOT NULL,
  subtotal DECIMAL(15,2) NOT NULL,
  notes TEXT
);

-- ============================================================
-- GOODS RECEIPT NOTES (GRN) - Catatan Penerimaan Barang
-- ============================================================

CREATE TABLE goods_receipt_notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  grn_number VARCHAR(50) UNIQUE NOT NULL,
  po_id UUID REFERENCES purchase_orders(id) ON DELETE SET NULL,
  po_number VARCHAR(50),
  supplier_id UUID REFERENCES suppliers(id),
  supplier_name VARCHAR(100),
  received_date DATE NOT NULL DEFAULT CURRENT_DATE,
  
  total_amount DECIMAL(15,2) DEFAULT 0,
  
  status grn_status_enum DEFAULT 'complete',
  notes TEXT,
  proof_urls TEXT[] DEFAULT '{}',  -- upload bukti penerimaan
  
  received_by UUID REFERENCES user_profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE grn_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  grn_id UUID NOT NULL REFERENCES goods_receipt_notes(id) ON DELETE CASCADE,
  po_item_id UUID REFERENCES purchase_order_items(id),
  product_id UUID NOT NULL REFERENCES products(id),
  product_name VARCHAR(150),
  unit_id UUID REFERENCES units(id),
  unit_name VARCHAR(50),
  quantity_ordered DECIMAL(15,3) DEFAULT 0,
  quantity_received DECIMAL(15,3) NOT NULL,
  unit_price DECIMAL(15,2) NOT NULL,
  subtotal DECIMAL(15,2) NOT NULL,
  expire_date DATE,  -- OPTIONAL, untuk FEFO
  batch_number VARCHAR(50),
  notes TEXT
);

-- Add FK dari product_batches ke grn
ALTER TABLE product_batches ADD CONSTRAINT fk_batch_grn 
  FOREIGN KEY (grn_id) REFERENCES goods_receipt_notes(id);

-- ============================================================
-- STOCK MOVEMENTS (Audit Trail)
-- ============================================================

CREATE TABLE stock_movements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES products(id),
  product_name VARCHAR(150),
  batch_id UUID REFERENCES product_batches(id),
  movement_type stock_movement_type_enum NOT NULL,
  reference_type VARCHAR(50),  -- 'sale', 'purchase', 'adjustment', 'return'
  reference_id UUID,
  reference_number VARCHAR(50),
  quantity DECIMAL(15,3) NOT NULL,
  unit_id UUID REFERENCES units(id),
  stock_before DECIMAL(15,3),
  stock_after DECIMAL(15,3),
  notes TEXT,
  created_by UUID REFERENCES user_profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_stock_movements_product ON stock_movements(product_id);
CREATE INDEX idx_stock_movements_date ON stock_movements(created_at);
CREATE INDEX idx_stock_movements_type ON stock_movements(movement_type);

-- ============================================================
-- STOCK OPNAME
-- ============================================================

CREATE TABLE stock_opnames (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  opname_number VARCHAR(50) UNIQUE NOT NULL,
  opname_date DATE NOT NULL DEFAULT CURRENT_DATE,
  status VARCHAR(20) DEFAULT 'draft',  -- draft, submitted, approved
  notes TEXT,
  created_by UUID REFERENCES user_profiles(id),
  approved_by UUID REFERENCES user_profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE stock_opname_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  opname_id UUID NOT NULL REFERENCES stock_opnames(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id),
  unit_id UUID REFERENCES units(id),
  system_stock DECIMAL(15,3),
  actual_stock DECIMAL(15,3),
  difference DECIMAL(15,3) GENERATED ALWAYS AS (actual_stock - system_stock) STORED,
  notes TEXT
);

-- ============================================================
-- AUDIT LOGS
-- ============================================================

CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES user_profiles(id),
  action VARCHAR(50) NOT NULL,
  table_name VARCHAR(50),
  record_id UUID,
  old_values JSONB,
  new_values JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at);

-- ============================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================

-- Auto update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to all relevant tables
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['products', 'categories', 'suppliers', 'customers', 
    'sales_transactions', 'purchase_orders', 'goods_receipt_notes', 
    'product_batches', 'settings', 'roles', 'user_profiles', 'stock_opnames']
  LOOP
    EXECUTE format('
      CREATE TRIGGER trg_%s_updated_at
      BEFORE UPDATE ON %s
      FOR EACH ROW EXECUTE FUNCTION update_updated_at();
    ', t, t);
  END LOOP;
END $$;

-- FIFO/FEFO: Function to get available batches for a product
CREATE OR REPLACE FUNCTION get_product_batches_fifo_fefo(
  p_product_id UUID,
  p_quantity DECIMAL,
  p_method VARCHAR DEFAULT 'FEFO'
)
RETURNS TABLE(
  batch_id UUID,
  batch_number VARCHAR,
  available_qty DECIMAL,
  taken_qty DECIMAL,
  purchase_price DECIMAL,
  expire_date DATE
) AS $$
DECLARE
  v_remaining DECIMAL := p_quantity;
  v_batch RECORD;
  v_take DECIMAL;
BEGIN
  FOR v_batch IN
    SELECT pb.*
    FROM product_batches pb
    WHERE pb.product_id = p_product_id
      AND pb.remaining_qty > 0
      AND pb.status = 'active'
    ORDER BY
      CASE WHEN p_method = 'FEFO' AND pb.expire_date IS NOT NULL
           THEN pb.expire_date
           ELSE '9999-12-31'::DATE
      END ASC,
      pb.received_date ASC
  LOOP
    EXIT WHEN v_remaining <= 0;
    
    v_take := LEAST(v_remaining, v_batch.remaining_qty);
    v_remaining := v_remaining - v_take;
    
    batch_id := v_batch.id;
    batch_number := v_batch.batch_number;
    available_qty := v_batch.remaining_qty;
    taken_qty := v_take;
    purchase_price := v_batch.purchase_price;
    expire_date := v_batch.expire_date;
    RETURN NEXT;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Auto update product current_stock when batch changes
CREATE OR REPLACE FUNCTION update_product_stock()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE products
  SET current_stock = (
    SELECT COALESCE(SUM(remaining_qty), 0)
    FROM product_batches
    WHERE product_id = COALESCE(NEW.product_id, OLD.product_id)
      AND status = 'active'
  )
  WHERE id = COALESCE(NEW.product_id, OLD.product_id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_update_product_stock
AFTER INSERT OR UPDATE OR DELETE ON product_batches
FOR EACH ROW EXECUTE FUNCTION update_product_stock();

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================

-- Enable RLS on all tables
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE goods_receipt_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;

-- Helper function: check if user has permission
CREATE OR REPLACE FUNCTION has_permission(p_module VARCHAR, p_action VARCHAR)
RETURNS BOOLEAN AS $$
DECLARE
  v_user_id UUID;
  v_has_perm BOOLEAN;
BEGIN
  v_user_id := auth.uid();
  
  -- Check if user is admin (admin bypasses all)
  SELECT EXISTS (
    SELECT 1 FROM user_roles ur
    JOIN roles r ON ur.role_id = r.id
    WHERE ur.user_id = v_user_id AND r.name = 'admin'
  ) INTO v_has_perm;
  
  IF v_has_perm THEN RETURN true; END IF;
  
  -- Check specific permission
  SELECT EXISTS (
    SELECT 1 FROM user_roles ur
    JOIN role_permissions rp ON ur.role_id = rp.role_id
    JOIN permissions p ON rp.permission_id = p.id
    WHERE ur.user_id = v_user_id
      AND p.module = p_module
      AND p.action = p_action
  ) INTO v_has_perm;
  
  RETURN v_has_perm;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- ATOMIC RPC FUNCTIONS (POS / PO / GRN)
-- Keep in sync with supabase/migrations for fresh installs
-- ============================================================

CREATE OR REPLACE FUNCTION create_purchase_order_atomic(
  p_supplier_id UUID,
  p_created_by UUID,
  p_items JSONB,
  p_supplier_name TEXT DEFAULT NULL,
  p_supplier_code TEXT DEFAULT NULL,
  p_order_date DATE DEFAULT CURRENT_DATE,
  p_expected_delivery_date DATE DEFAULT NULL,
  p_subtotal NUMERIC DEFAULT 0,
  p_tax_amount NUMERIC DEFAULT 0,
  p_total_amount NUMERIC DEFAULT 0,
  p_notes TEXT DEFAULT NULL,
  p_status po_status_enum DEFAULT 'draft'
)
RETURNS TABLE(id UUID, po_number VARCHAR)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_supplier suppliers%ROWTYPE;
  v_prefix TEXT;
  v_po_id UUID;
  v_po_number VARCHAR(50);
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '28000';
  END IF;

  IF p_created_by IS DISTINCT FROM v_user_id THEN
    RAISE EXCEPTION 'created_by harus sesuai user login' USING ERRCODE = '42501';
  END IF;

  IF NOT has_permission('purchases', 'create') THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
  END IF;

  SELECT *
  INTO v_supplier
  FROM suppliers
  WHERE id = p_supplier_id
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Supplier tidak ditemukan' USING ERRCODE = 'P0002';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Minimal satu item PO wajib diisi' USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_to_recordset(p_items) AS item(
      product_id UUID,
      product_name TEXT,
      product_code TEXT,
      unit_id UUID,
      unit_name TEXT,
      quantity_ordered NUMERIC,
      unit_price NUMERIC,
      subtotal NUMERIC,
      notes TEXT
    )
    WHERE product_id IS NULL
      OR COALESCE(quantity_ordered, 0) <= 0
      OR COALESCE(unit_price, 0) < 0
  ) THEN
    RAISE EXCEPTION 'Data item PO tidak valid' USING ERRCODE = '22023';
  END IF;

  v_prefix := 'PO';
  IF p_supplier_code IS NOT NULL AND btrim(p_supplier_code) <> '' THEN
    v_prefix := 'PO-' || regexp_replace(upper(btrim(p_supplier_code)), '[^A-Z0-9]+', '-', 'g');
    v_prefix := trim(both '-' FROM regexp_replace(v_prefix, '-+', '-', 'g'));
  END IF;

  v_po_number := get_next_invoice_number(v_prefix, 4);

  INSERT INTO purchase_orders (
    po_number,
    supplier_id,
    supplier_name,
    order_date,
    expected_delivery_date,
    subtotal,
    tax_amount,
    total_amount,
    status,
    notes,
    created_by
  )
  VALUES (
    v_po_number,
    p_supplier_id,
    COALESCE(NULLIF(p_supplier_name, ''), v_supplier.name),
    p_order_date,
    p_expected_delivery_date,
    COALESCE(p_subtotal, 0),
    COALESCE(p_tax_amount, 0),
    COALESCE(p_total_amount, 0),
    COALESCE(p_status, 'draft'),
    p_notes,
    v_user_id
  )
  RETURNING purchase_orders.id INTO v_po_id;

  INSERT INTO purchase_order_items (
    po_id,
    product_id,
    product_name,
    product_code,
    unit_id,
    unit_name,
    quantity_ordered,
    quantity_received,
    unit_price,
    subtotal,
    notes
  )
  SELECT
    v_po_id,
    item.product_id,
    item.product_name,
    item.product_code,
    item.unit_id,
    item.unit_name,
    item.quantity_ordered,
    0,
    item.unit_price,
    COALESCE(item.subtotal, item.quantity_ordered * item.unit_price),
    item.notes
  FROM jsonb_to_recordset(p_items) AS item(
    product_id UUID,
    product_name TEXT,
    product_code TEXT,
    unit_id UUID,
    unit_name TEXT,
    quantity_ordered NUMERIC,
    unit_price NUMERIC,
    subtotal NUMERIC,
    notes TEXT
  );

  RETURN QUERY SELECT v_po_id, v_po_number;
END;
$$;

GRANT EXECUTE ON FUNCTION create_purchase_order_atomic(
  UUID,
  UUID,
  JSONB,
  TEXT,
  TEXT,
  DATE,
  DATE,
  NUMERIC,
  NUMERIC,
  NUMERIC,
  TEXT,
  po_status_enum
) TO authenticated;

CREATE OR REPLACE FUNCTION update_purchase_order_draft_atomic(
  p_po_id UUID,
  p_updated_by UUID,
  p_items JSONB,
  p_supplier_name TEXT DEFAULT NULL,
  p_order_date DATE DEFAULT CURRENT_DATE,
  p_expected_delivery_date DATE DEFAULT NULL,
  p_subtotal NUMERIC DEFAULT 0,
  p_tax_amount NUMERIC DEFAULT 0,
  p_total_amount NUMERIC DEFAULT 0,
  p_notes TEXT DEFAULT NULL
)
RETURNS TABLE(id UUID, po_number VARCHAR)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_po purchase_orders%ROWTYPE;
  v_computed_subtotal NUMERIC := 0;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '28000';
  END IF;

  IF p_updated_by IS DISTINCT FROM v_user_id THEN
    RAISE EXCEPTION 'updated_by harus sesuai user login' USING ERRCODE = '42501';
  END IF;

  IF NOT has_permission('purchases', 'edit') THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
  END IF;

  SELECT *
  INTO v_po
  FROM purchase_orders
  WHERE id = p_po_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Purchase order tidak ditemukan' USING ERRCODE = 'P0002';
  END IF;

  IF v_po.status <> 'draft' THEN
    RAISE EXCEPTION 'Hanya draft PO yang dapat diedit' USING ERRCODE = 'P0001';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Minimal satu item PO wajib diisi' USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_to_recordset(p_items) AS item(
      product_id UUID,
      product_name TEXT,
      product_code TEXT,
      unit_id UUID,
      unit_name TEXT,
      quantity_ordered NUMERIC,
      unit_price NUMERIC,
      subtotal NUMERIC,
      notes TEXT
    )
    WHERE product_id IS NULL
      OR COALESCE(quantity_ordered, 0) <= 0
      OR COALESCE(unit_price, 0) < 0
  ) THEN
    RAISE EXCEPTION 'Data item PO tidak valid' USING ERRCODE = '22023';
  END IF;

  SELECT COALESCE(
    SUM(COALESCE(item.subtotal, item.quantity_ordered * item.unit_price)),
    0
  )
  INTO v_computed_subtotal
  FROM jsonb_to_recordset(p_items) AS item(
    product_id UUID,
    product_name TEXT,
    product_code TEXT,
    unit_id UUID,
    unit_name TEXT,
    quantity_ordered NUMERIC,
    unit_price NUMERIC,
    subtotal NUMERIC,
    notes TEXT
  );

  UPDATE purchase_orders
  SET supplier_name = COALESCE(NULLIF(p_supplier_name, ''), supplier_name),
      order_date = p_order_date,
      expected_delivery_date = p_expected_delivery_date,
      subtotal = v_computed_subtotal,
      tax_amount = COALESCE(p_tax_amount, 0),
      total_amount = COALESCE(
        NULLIF(p_total_amount, 0),
        v_computed_subtotal + COALESCE(p_tax_amount, 0)
      ),
      notes = p_notes,
      status = 'draft',
      updated_at = NOW()
  WHERE id = p_po_id;

  DELETE FROM purchase_order_items
  WHERE po_id = p_po_id;

  INSERT INTO purchase_order_items (
    po_id,
    product_id,
    product_name,
    product_code,
    unit_id,
    unit_name,
    quantity_ordered,
    quantity_received,
    unit_price,
    subtotal,
    notes
  )
  SELECT
    p_po_id,
    item.product_id,
    item.product_name,
    item.product_code,
    item.unit_id,
    item.unit_name,
    item.quantity_ordered,
    0,
    item.unit_price,
    COALESCE(item.subtotal, item.quantity_ordered * item.unit_price),
    item.notes
  FROM jsonb_to_recordset(p_items) AS item(
    product_id UUID,
    product_name TEXT,
    product_code TEXT,
    unit_id UUID,
    unit_name TEXT,
    quantity_ordered NUMERIC,
    unit_price NUMERIC,
    subtotal NUMERIC,
    notes TEXT
  );

  RETURN QUERY
  SELECT v_po.id, v_po.po_number;
END;
$$;

GRANT EXECUTE ON FUNCTION update_purchase_order_draft_atomic(
  UUID,
  UUID,
  JSONB,
  TEXT,
  DATE,
  DATE,
  NUMERIC,
  NUMERIC,
  NUMERIC,
  TEXT
) TO authenticated;

CREATE OR REPLACE FUNCTION create_grn_atomic(
  p_supplier_id UUID,
  p_received_by UUID,
  p_items JSONB,
  p_po_id UUID DEFAULT NULL,
  p_po_number TEXT DEFAULT NULL,
  p_supplier_name TEXT DEFAULT NULL,
  p_received_date DATE DEFAULT CURRENT_DATE,
  p_total_amount NUMERIC DEFAULT 0,
  p_notes TEXT DEFAULT NULL,
  p_proof_urls TEXT[] DEFAULT '{}'
)
RETURNS TABLE(id UUID, grn_number VARCHAR)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_supplier suppliers%ROWTYPE;
  v_po purchase_orders%ROWTYPE;
  v_grn_id UUID;
  v_grn_number VARCHAR(50);
  v_grn_status grn_status_enum := 'complete';
  v_item RECORD;
  v_po_item purchase_order_items%ROWTYPE;
  v_current_stock NUMERIC;
  v_stock_after NUMERIC;
  v_batch_number TEXT;
  v_batch_id UUID;
  v_ordered_qty NUMERIC;
  v_received_qty NUMERIC;
  v_po_total_ordered NUMERIC := 0;
  v_po_total_received NUMERIC := 0;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '28000';
  END IF;

  IF p_received_by IS DISTINCT FROM v_user_id THEN
    RAISE EXCEPTION 'received_by harus sesuai user login' USING ERRCODE = '42501';
  END IF;

  IF NOT has_permission('purchases', 'receive') THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
  END IF;

  SELECT *
  INTO v_supplier
  FROM suppliers
  WHERE id = p_supplier_id
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Supplier tidak ditemukan' USING ERRCODE = 'P0002';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Minimal satu item GRN wajib diisi' USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_to_recordset(p_items) AS item(
      product_id UUID,
      product_name TEXT,
      product_code TEXT,
      unit_id UUID,
      unit_name TEXT,
      quantity_ordered NUMERIC,
      quantity_received NUMERIC,
      unit_price NUMERIC,
      subtotal NUMERIC,
      batch_number TEXT,
      expire_date DATE,
      notes TEXT,
      po_item_id UUID
    )
    WHERE product_id IS NULL
      OR COALESCE(quantity_received, 0) <= 0
      OR COALESCE(unit_price, 0) < 0
  ) THEN
    RAISE EXCEPTION 'Data item GRN tidak valid' USING ERRCODE = '22023';
  END IF;

  IF p_po_id IS NOT NULL THEN
    SELECT *
    INTO v_po
    FROM purchase_orders
    WHERE id = p_po_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Purchase order tidak ditemukan' USING ERRCODE = 'P0002';
    END IF;

    IF v_po.status = 'cancelled' THEN
      RAISE EXCEPTION 'Purchase order sudah dibatalkan' USING ERRCODE = 'P0001';
    END IF;

    IF v_po.supplier_id <> p_supplier_id THEN
      RAISE EXCEPTION 'Supplier GRN tidak sesuai dengan PO' USING ERRCODE = '22023';
    END IF;
  END IF;

  v_grn_number := get_next_invoice_number('GRN', 4);

  INSERT INTO goods_receipt_notes (
    grn_number,
    po_id,
    po_number,
    supplier_id,
    supplier_name,
    received_date,
    total_amount,
    status,
    notes,
    proof_urls,
    received_by
  )
  VALUES (
    v_grn_number,
    p_po_id,
    COALESCE(NULLIF(p_po_number, ''), v_po.po_number),
    p_supplier_id,
    COALESCE(NULLIF(p_supplier_name, ''), v_supplier.name),
    p_received_date,
    COALESCE(p_total_amount, 0),
    'complete',
    p_notes,
    COALESCE(p_proof_urls, '{}'::text[]),
    v_user_id
  )
  RETURNING goods_receipt_notes.id INTO v_grn_id;

  FOR v_item IN
    SELECT *
    FROM jsonb_to_recordset(p_items) AS item(
      product_id UUID,
      product_name TEXT,
      product_code TEXT,
      unit_id UUID,
      unit_name TEXT,
      quantity_ordered NUMERIC,
      quantity_received NUMERIC,
      unit_price NUMERIC,
      subtotal NUMERIC,
      batch_number TEXT,
      expire_date DATE,
      notes TEXT,
      po_item_id UUID
    )
  LOOP
    v_received_qty := COALESCE(v_item.quantity_received, 0);

    IF v_received_qty <= 0 THEN
      RAISE EXCEPTION 'Quantity received harus lebih besar dari 0' USING ERRCODE = '22023';
    END IF;

    v_ordered_qty := COALESCE(v_item.quantity_ordered, 0);

    IF p_po_id IS NOT NULL AND v_item.po_item_id IS NOT NULL THEN
      SELECT *
      INTO v_po_item
      FROM purchase_order_items
      WHERE id = v_item.po_item_id
      FOR UPDATE;

      IF NOT FOUND THEN
        RAISE EXCEPTION 'Item PO tidak ditemukan' USING ERRCODE = 'P0002';
      END IF;

      IF v_po_item.po_id <> p_po_id THEN
        RAISE EXCEPTION 'Item PO tidak sesuai dengan PO yang dipilih' USING ERRCODE = '22023';
      END IF;

      v_ordered_qty := COALESCE(v_po_item.quantity_ordered, v_ordered_qty);

      IF COALESCE(v_po_item.quantity_received, 0) + v_received_qty > v_ordered_qty THEN
        RAISE EXCEPTION 'Qty diterima melebihi qty PO' USING ERRCODE = '22023';
      END IF;
    END IF;

    IF v_ordered_qty > 0 AND v_received_qty < v_ordered_qty THEN
      v_grn_status := 'partial';
    END IF;

    SELECT current_stock
    INTO v_current_stock
    FROM products
    WHERE id = v_item.product_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Produk tidak ditemukan' USING ERRCODE = 'P0002';
    END IF;

    v_stock_after := COALESCE(v_current_stock, 0) + v_received_qty;

    v_batch_number := COALESCE(
      NULLIF(v_item.batch_number, ''),
      'BATCH-' || v_grn_number || '-' || LEFT(
        regexp_replace(
          upper(COALESCE(NULLIF(v_item.product_code, ''), NULLIF(v_item.product_name, ''), v_item.product_id::text)),
          '[^A-Z0-9]+',
          '-',
          'g'
        ),
        20
      )
    );

    INSERT INTO grn_items (
      grn_id,
      product_id,
      product_name,
      unit_id,
      unit_name,
      quantity_ordered,
      quantity_received,
      unit_price,
      subtotal,
      batch_number,
      expire_date,
      notes,
      po_item_id
    )
    VALUES (
      v_grn_id,
      v_item.product_id,
      v_item.product_name,
      v_item.unit_id,
      v_item.unit_name,
      NULLIF(v_ordered_qty, 0),
      v_received_qty,
      v_item.unit_price,
      COALESCE(v_item.subtotal, v_received_qty * v_item.unit_price),
      v_batch_number,
      v_item.expire_date,
      v_item.notes,
      v_item.po_item_id
    );

    INSERT INTO product_batches (
      product_id,
      batch_number,
      grn_id,
      received_date,
      expire_date,
      purchase_price,
      initial_qty,
      remaining_qty,
      unit_id,
      status
    )
    VALUES (
      v_item.product_id,
      v_batch_number,
      v_grn_id,
      p_received_date,
      v_item.expire_date,
      v_item.unit_price,
      v_received_qty,
      v_received_qty,
      v_item.unit_id,
      'active'
    )
    RETURNING id INTO v_batch_id;

    UPDATE products
    SET current_stock = v_stock_after,
        updated_at = NOW()
    WHERE id = v_item.product_id;

    INSERT INTO stock_movements (
      product_id,
      product_name,
      batch_id,
      movement_type,
      reference_type,
      reference_id,
      reference_number,
      quantity,
      unit_id,
      stock_before,
      stock_after,
      notes,
      created_by
    )
    VALUES (
      v_item.product_id,
      v_item.product_name,
      v_batch_id,
      'purchase_in',
      'grn',
      v_grn_id,
      v_grn_number,
      v_received_qty,
      v_item.unit_id,
      v_current_stock,
      v_stock_after,
      'Penerimaan barang: ' || v_grn_number || COALESCE(' (PO: ' || COALESCE(NULLIF(p_po_number, ''), v_po.po_number) || ')', ''),
      v_user_id
    );

    IF p_po_id IS NOT NULL AND v_item.po_item_id IS NOT NULL THEN
      UPDATE purchase_order_items
      SET quantity_received = COALESCE(quantity_received, 0) + v_received_qty
      WHERE id = v_item.po_item_id;
    END IF;
  END LOOP;

  IF p_po_id IS NOT NULL THEN
    SELECT
      COALESCE(SUM(quantity_ordered), 0),
      COALESCE(SUM(quantity_received), 0)
    INTO v_po_total_ordered, v_po_total_received
    FROM purchase_order_items
    WHERE po_id = p_po_id;

    UPDATE purchase_orders
    SET status = CASE
      WHEN v_po_total_received >= v_po_total_ordered THEN 'fully_received'
      ELSE 'partial_received'
    END,
    updated_at = NOW()
    WHERE id = p_po_id;

    IF v_po_total_received < v_po_total_ordered THEN
      v_grn_status := 'partial';
    END IF;
  END IF;

  UPDATE goods_receipt_notes
  SET status = v_grn_status,
      updated_at = NOW()
  WHERE id = v_grn_id;

  RETURN QUERY SELECT v_grn_id, v_grn_number;
END;
$$;

GRANT EXECUTE ON FUNCTION create_grn_atomic(
  UUID,
  UUID,
  JSONB,
  UUID,
  TEXT,
  TEXT,
  DATE,
  NUMERIC,
  TEXT,
  TEXT[]
) TO authenticated;

CREATE OR REPLACE FUNCTION create_sale_atomic(
  p_customer_id UUID DEFAULT NULL,
  p_customer_name TEXT DEFAULT NULL,
  p_items JSONB,
  p_subtotal NUMERIC DEFAULT 0,
  p_discount_amount NUMERIC DEFAULT 0,
  p_tax_amount NUMERIC DEFAULT 0,
  p_total_amount NUMERIC DEFAULT 0,
  p_payment_method payment_method_enum,
  p_amount_paid NUMERIC DEFAULT NULL,
  p_change_amount NUMERIC DEFAULT 0,
  p_payment_reference TEXT DEFAULT NULL,
  p_payment_proof_url TEXT DEFAULT NULL,
  p_dp_amount NUMERIC DEFAULT NULL,
  p_credit_amount NUMERIC DEFAULT NULL,
  p_split_payments JSONB DEFAULT '[]'::jsonb,
  p_cashier_id UUID,
  p_notes TEXT DEFAULT NULL
)
RETURNS TABLE(id UUID, invoice_number VARCHAR)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_invoice_number VARCHAR(50);
  v_tx_id UUID;
  v_item RECORD;
  v_sale_item_id UUID;
  v_alloc RECORD;
  v_batch product_batches%ROWTYPE;
  v_base_qty NUMERIC;
  v_alloc_total NUMERIC;
  v_split_total NUMERIC := 0;
  v_credit_amt NUMERIC := 0;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '28000';
  END IF;

  IF p_cashier_id IS DISTINCT FROM v_user_id THEN
    RAISE EXCEPTION 'cashier_id harus sesuai user login' USING ERRCODE = '42501';
  END IF;

  IF NOT has_permission('sales', 'create') THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Minimal satu item penjualan wajib diisi' USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_to_recordset(p_items) AS item(
      product_id UUID,
      product_name TEXT,
      product_code TEXT,
      unit_id UUID,
      unit_name TEXT,
      quantity NUMERIC,
      base_quantity NUMERIC,
      unit_price NUMERIC,
      discount_percent NUMERIC,
      discount_amount NUMERIC,
      purchase_price NUMERIC,
      subtotal NUMERIC,
      batch_allocations JSONB
    )
    WHERE product_id IS NULL
      OR COALESCE(quantity, 0) <= 0
      OR COALESCE(unit_price, 0) < 0
      OR COALESCE(subtotal, 0) < 0
  ) THEN
    RAISE EXCEPTION 'Data item penjualan tidak valid' USING ERRCODE = '22023';
  END IF;

  IF p_payment_method = 'credit' AND p_customer_id IS NULL THEN
    RAISE EXCEPTION 'Pelanggan wajib dipilih untuk transaksi kredit' USING ERRCODE = '22023';
  END IF;

  IF p_payment_method = 'cash' AND COALESCE(p_amount_paid, 0) < COALESCE(p_total_amount, 0) THEN
    RAISE EXCEPTION 'Pembayaran tunai kurang dari total transaksi' USING ERRCODE = '22023';
  END IF;

  IF p_payment_method = 'split' THEN
    IF p_split_payments IS NULL OR jsonb_typeof(p_split_payments) <> 'array' OR jsonb_array_length(p_split_payments) = 0 THEN
      RAISE EXCEPTION 'Split payment wajib diisi' USING ERRCODE = '22023';
    END IF;

    SELECT COALESCE(SUM(COALESCE(sp.amount, 0)), 0)
    INTO v_split_total
    FROM jsonb_to_recordset(p_split_payments) AS sp(
      payment_method TEXT,
      amount NUMERIC,
      reference TEXT,
      proof_url TEXT
    );

    IF ABS(v_split_total - COALESCE(p_total_amount, 0)) > 0.01 THEN
      RAISE EXCEPTION 'Total split payment harus sama dengan total transaksi' USING ERRCODE = '22023';
    END IF;
  END IF;

  IF p_payment_method = 'credit' THEN
    IF COALESCE(p_dp_amount, 0) < 0 THEN
      RAISE EXCEPTION 'DP tidak valid' USING ERRCODE = '22023';
    END IF;
    IF COALESCE(p_dp_amount, 0) > COALESCE(p_total_amount, 0) THEN
      RAISE EXCEPTION 'DP melebihi total transaksi' USING ERRCODE = '22023';
    END IF;
    v_credit_amt := COALESCE(p_credit_amount, COALESCE(p_total_amount, 0) - COALESCE(p_dp_amount, 0));
    IF v_credit_amt < 0 THEN
      RAISE EXCEPTION 'Credit amount tidak valid' USING ERRCODE = '22023';
    END IF;
  END IF;

  v_invoice_number := get_next_invoice_number('INV', 6);

  INSERT INTO sales_transactions (
    invoice_number,
    transaction_date,
    customer_id,
    customer_name,
    cashier_id,
    subtotal,
    discount_amount,
    tax_amount,
    total_amount,
    payment_method,
    amount_paid,
    change_amount,
    payment_reference,
    payment_proof_url,
    credit_amount,
    dp_amount,
    status,
    notes
  )
  VALUES (
    v_invoice_number,
    NOW(),
    p_customer_id,
    p_customer_name,
    v_user_id,
    COALESCE(p_subtotal, 0),
    COALESCE(p_discount_amount, 0),
    COALESCE(p_tax_amount, 0),
    COALESCE(p_total_amount, 0),
    p_payment_method,
    CASE
      WHEN p_payment_method = 'split' THEN v_split_total
      WHEN p_payment_method = 'credit' THEN COALESCE(p_dp_amount, 0)
      ELSE COALESCE(p_amount_paid, COALESCE(p_total_amount, 0))
    END,
    CASE
      WHEN p_payment_method = 'split' THEN 0
      ELSE COALESCE(p_change_amount, 0)
    END,
    p_payment_reference,
    p_payment_proof_url,
    CASE
      WHEN p_payment_method = 'credit' THEN v_credit_amt
      ELSE 0
    END,
    CASE
      WHEN p_payment_method = 'credit' THEN COALESCE(p_dp_amount, 0)
      ELSE 0
    END,
    'completed',
    p_notes
  )
  RETURNING sales_transactions.id INTO v_tx_id;

  FOR v_item IN
    SELECT *
    FROM jsonb_to_recordset(p_items) AS item(
      product_id UUID,
      product_name TEXT,
      product_code TEXT,
      unit_id UUID,
      unit_name TEXT,
      quantity NUMERIC,
      base_quantity NUMERIC,
      unit_price NUMERIC,
      discount_percent NUMERIC,
      discount_amount NUMERIC,
      purchase_price NUMERIC,
      subtotal NUMERIC,
      batch_allocations JSONB
    )
  LOOP
    v_base_qty := COALESCE(v_item.base_quantity, v_item.quantity);

    INSERT INTO sales_transaction_items (
      transaction_id,
      product_id,
      product_name,
      product_code,
      unit_id,
      unit_name,
      quantity,
      unit_price,
      discount_percent,
      discount_amount,
      purchase_price,
      subtotal
    )
    VALUES (
      v_tx_id,
      v_item.product_id,
      v_item.product_name,
      v_item.product_code,
      v_item.unit_id,
      v_item.unit_name,
      v_item.quantity,
      COALESCE(v_item.unit_price, 0),
      COALESCE(v_item.discount_percent, 0),
      COALESCE(v_item.discount_amount, 0),
      COALESCE(v_item.purchase_price, 0),
      COALESCE(v_item.subtotal, COALESCE(v_item.quantity, 0) * COALESCE(v_item.unit_price, 0))
    )
    RETURNING sales_transaction_items.id INTO v_sale_item_id;

    IF v_item.batch_allocations IS NOT NULL AND jsonb_typeof(v_item.batch_allocations) = 'array' AND jsonb_array_length(v_item.batch_allocations) > 0 THEN
      SELECT COALESCE(SUM(COALESCE(a.quantity_taken, 0)), 0)
      INTO v_alloc_total
      FROM jsonb_to_recordset(v_item.batch_allocations) AS a(
        batch_id UUID,
        quantity_taken NUMERIC
      );

      IF ABS(COALESCE(v_alloc_total, 0) - COALESCE(v_base_qty, 0)) > 0.0001 THEN
        RAISE EXCEPTION 'Total batch allocation tidak sama dengan kebutuhan item' USING ERRCODE = '22023';
      END IF;

      FOR v_alloc IN
        SELECT *
        FROM jsonb_to_recordset(v_item.batch_allocations) AS alloc(
          batch_id UUID,
          quantity_taken NUMERIC
        )
      LOOP
        IF v_alloc.batch_id IS NULL OR COALESCE(v_alloc.quantity_taken, 0) <= 0 THEN
          RAISE EXCEPTION 'Batch allocation tidak valid' USING ERRCODE = '22023';
        END IF;

        SELECT *
        INTO v_batch
        FROM product_batches
        WHERE id = v_alloc.batch_id
        FOR UPDATE;

        IF NOT FOUND THEN
          RAISE EXCEPTION 'Batch tidak ditemukan' USING ERRCODE = 'P0002';
        END IF;

        IF v_batch.product_id <> v_item.product_id THEN
          RAISE EXCEPTION 'Batch tidak sesuai dengan produk' USING ERRCODE = '22023';
        END IF;

        IF COALESCE(v_batch.remaining_qty, 0) < v_alloc.quantity_taken THEN
          RAISE EXCEPTION 'Qty batch tidak cukup' USING ERRCODE = '22023';
        END IF;

        INSERT INTO sales_item_batches (
          sale_item_id,
          batch_id,
          quantity_taken
        )
        VALUES (
          v_sale_item_id,
          v_alloc.batch_id,
          v_alloc.quantity_taken
        );

        UPDATE product_batches
        SET remaining_qty = GREATEST(0, remaining_qty - v_alloc.quantity_taken),
            status = CASE
              WHEN (remaining_qty - v_alloc.quantity_taken) <= 0 THEN 'exhausted'
              ELSE 'active'
            END,
            updated_at = NOW()
        WHERE id = v_alloc.batch_id;

        INSERT INTO stock_movements (
          product_id,
          product_name,
          batch_id,
          movement_type,
          reference_type,
          reference_id,
          reference_number,
          quantity,
          unit_id,
          notes,
          created_by
        )
        VALUES (
          v_item.product_id,
          v_item.product_name,
          v_alloc.batch_id,
          'sale_out',
          'sale',
          v_tx_id,
          v_invoice_number,
          v_alloc.quantity_taken,
          v_item.unit_id,
          'Penjualan: ' || v_invoice_number,
          v_user_id
        );
      END LOOP;
    ELSE
      UPDATE products
      SET current_stock = GREATEST(0, COALESCE(current_stock, 0) - COALESCE(v_base_qty, 0)),
          updated_at = NOW()
      WHERE id = v_item.product_id;

      IF NOT FOUND THEN
        RAISE EXCEPTION 'Produk tidak ditemukan' USING ERRCODE = 'P0002';
      END IF;

      INSERT INTO stock_movements (
        product_id,
        product_name,
        movement_type,
        reference_type,
        reference_id,
        reference_number,
        quantity,
        unit_id,
        notes,
        created_by
      )
      VALUES (
        v_item.product_id,
        v_item.product_name,
        'sale_out',
        'sale',
        v_tx_id,
        v_invoice_number,
        COALESCE(v_base_qty, 0),
        v_item.unit_id,
        'Penjualan: ' || v_invoice_number,
        v_user_id
      );
    END IF;
  END LOOP;

  IF p_payment_method = 'credit' AND p_customer_id IS NOT NULL THEN
    UPDATE customers
    SET outstanding_balance = COALESCE(outstanding_balance, 0) + v_credit_amt,
        updated_at = NOW()
    WHERE id = p_customer_id;
  END IF;

  IF p_payment_method = 'split' THEN
    INSERT INTO sale_payment_details (
      transaction_id,
      payment_method,
      amount,
      reference,
      proof_url
    )
    SELECT
      v_tx_id,
      sp.payment_method::payment_method_enum,
      COALESCE(sp.amount, 0),
      sp.reference,
      sp.proof_url
    FROM jsonb_to_recordset(p_split_payments) AS sp(
      payment_method TEXT,
      amount NUMERIC,
      reference TEXT,
      proof_url TEXT
    );
  END IF;

  RETURN QUERY SELECT v_tx_id, v_invoice_number;
END;
$$;

GRANT EXECUTE ON FUNCTION create_sale_atomic(
  UUID,
  TEXT,
  JSONB,
  NUMERIC,
  NUMERIC,
  NUMERIC,
  NUMERIC,
  payment_method_enum,
  NUMERIC,
  NUMERIC,
  TEXT,
  TEXT,
  NUMERIC,
  NUMERIC,
  JSONB,
  UUID,
  TEXT
) TO authenticated;

CREATE OR REPLACE FUNCTION create_stock_opname_atomic(
  p_opname_date DATE DEFAULT CURRENT_DATE,
  p_created_by UUID,
  p_items JSONB,
  p_notes TEXT DEFAULT NULL
)
RETURNS TABLE(id UUID, opname_number VARCHAR)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_opname_id UUID;
  v_opname_number VARCHAR(50);
  v_item RECORD;
  v_product products%ROWTYPE;
  v_current_stock NUMERIC;
  v_system_stock NUMERIC;
  v_actual_stock NUMERIC;
  v_difference NUMERIC;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '28000';
  END IF;

  IF p_created_by IS DISTINCT FROM v_user_id THEN
    RAISE EXCEPTION 'created_by harus sesuai user login' USING ERRCODE = '42501';
  END IF;

  IF NOT has_permission('stock', 'opname') THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Minimal satu item opname wajib diisi' USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_to_recordset(p_items) AS item(
      product_id UUID,
      unit_id UUID,
      system_stock NUMERIC,
      actual_stock NUMERIC,
      notes TEXT
    )
    WHERE product_id IS NULL
      OR COALESCE(actual_stock, 0) < 0
      OR COALESCE(system_stock, 0) < 0
  ) THEN
    RAISE EXCEPTION 'Data item opname tidak valid' USING ERRCODE = '22023';
  END IF;

  v_opname_number := get_next_invoice_number('OPN', 4);

  INSERT INTO stock_opnames (
    opname_number,
    opname_date,
    status,
    notes,
    created_by,
    approved_by
  )
  VALUES (
    v_opname_number,
    p_opname_date,
    'approved',
    p_notes,
    v_user_id,
    v_user_id
  )
  RETURNING id INTO v_opname_id;

  FOR v_item IN
    SELECT *
    FROM jsonb_to_recordset(p_items) AS item(
      product_id UUID,
      unit_id UUID,
      system_stock NUMERIC,
      actual_stock NUMERIC,
      notes TEXT
    )
  LOOP
    SELECT *
    INTO v_product
    FROM products
    WHERE id = v_item.product_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Produk tidak ditemukan' USING ERRCODE = 'P0002';
    END IF;

    v_current_stock := COALESCE(v_product.current_stock, 0);
    v_system_stock := COALESCE(v_item.system_stock, v_current_stock);
    v_actual_stock := COALESCE(v_item.actual_stock, 0);

    IF v_system_stock <> v_current_stock THEN
      RAISE EXCEPTION 'Stok sistem sudah berubah untuk produk %', v_product.name
        USING ERRCODE = '40001';
    END IF;

    v_difference := v_actual_stock - v_current_stock;

    INSERT INTO stock_opname_items (
      opname_id,
      product_id,
      unit_id,
      system_stock,
      actual_stock,
      notes
    )
    VALUES (
      v_opname_id,
      v_product.id,
      v_item.unit_id,
      v_system_stock,
      v_actual_stock,
      v_item.notes
    );

    UPDATE products
    SET current_stock = v_actual_stock,
        updated_at = NOW()
    WHERE id = v_product.id;

    IF v_difference <> 0 THEN
      INSERT INTO stock_movements (
        product_id,
        product_name,
        movement_type,
        reference_type,
        reference_id,
        reference_number,
        quantity,
        unit_id,
        stock_before,
        stock_after,
        notes,
        created_by
      )
      VALUES (
        v_product.id,
        v_product.name,
        CASE
          WHEN v_difference > 0 THEN 'adjustment_in'
          ELSE 'adjustment_out'
        END,
        'opname',
        v_opname_id,
        v_opname_number,
        ABS(v_difference),
        v_item.unit_id,
        v_current_stock,
        v_actual_stock,
        COALESCE(v_item.notes, p_notes),
        v_user_id
      );
    END IF;
  END LOOP;

  RETURN QUERY SELECT v_opname_id, v_opname_number;
END;
$$;

GRANT EXECUTE ON FUNCTION create_stock_opname_atomic(
  DATE,
  UUID,
  JSONB,
  TEXT
) TO authenticated;

-- RLS Policies (example for products)
CREATE POLICY "products_select" ON products
  FOR SELECT USING (has_permission('products', 'view'));

CREATE POLICY "products_insert" ON products
  FOR INSERT WITH CHECK (has_permission('products', 'create'));

CREATE POLICY "products_update" ON products
  FOR UPDATE USING (has_permission('products', 'edit'));

CREATE POLICY "products_delete" ON products
  FOR DELETE USING (has_permission('products', 'delete'));

-- ============================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================

CREATE INDEX idx_products_name ON products USING gin(to_tsvector('indonesian', name));
CREATE INDEX idx_products_code ON products(code);
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_active ON products(is_active);
CREATE INDEX idx_sale_items_transaction ON sales_transaction_items(transaction_id);
CREATE INDEX idx_sale_items_product ON sales_transaction_items(product_id);
CREATE INDEX idx_grn_items_grn ON grn_items(grn_id);
CREATE INDEX idx_po_items_po ON purchase_order_items(po_id);
