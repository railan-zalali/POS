-- ============================================================
-- SEED DATA - Toko Tani Makmur POS
-- ============================================================

-- ============================================================
-- UNITS (Satuan)
-- ============================================================
INSERT INTO units (id, name, symbol, description, is_active) VALUES
(gen_random_uuid(), 'Kilogram', 'Kg', 'Satuan berat kilogram', true),
(gen_random_uuid(), 'Gram', 'g', 'Satuan berat gram', true),
(gen_random_uuid(), 'Liter', 'L', 'Satuan volume liter', true),
(gen_random_uuid(), 'Mililiter', 'mL', 'Satuan volume mililiter', true),
(gen_random_uuid(), 'Pcs', 'Pcs', 'Satuan piece/buah', true),
(gen_random_uuid(), 'Botol', 'Btl', 'Satuan botol', true),
(gen_random_uuid(), 'Karton', 'Ktn', 'Satuan karton', true),
(gen_random_uuid(), 'Sak', 'Sak', 'Satuan zak/karung', true),
(gen_random_uuid(), 'Karung', 'Krg', 'Satuan karung', true),
(gen_random_uuid(), 'Pack', 'Pack', 'Satuan pack', true)
ON CONFLICT DO NOTHING;

-- ============================================================
-- CATEGORIES (Kategori Produk)
-- ============================================================
INSERT INTO categories (id, code, name, description, color, icon, stock_method, is_active) VALUES
(gen_random_uuid(), 'CAT-001', 'Pupuk', 'Berbagai jenis pupuk untuk tanaman', '#16A34A', 'Package', 'FIFO', true),
(gen_random_uuid(), 'CAT-002', 'Pestisida', 'Pestisida dan herbisida', '#DC2626', 'Bug', 'FIFO', true),
(gen_random_uuid(), 'CAT-003', 'Benih', 'Benih tanaman berkualitas', '#7C3AED', 'Sprout', 'FIFO', true),
(gen_random_uuid(), 'CAT-004', 'Obat Tanaman', 'Obat-obatan untuk tanaman', '#0891B2', 'Pill', 'FIFO', true),
(gen_random_uuid(), 'CAT-005', 'Alat Tani', 'Alat-alat pertanian', '#B45309', 'Wrench', 'FIFO', true),
(gen_random_uuid(), 'CAT-006', 'Bibit', 'Bibit tanaman buah dan sayuran', '#059669', 'Leaf', 'FIFO', true),
(gen_random_uuid(), 'CAT-007', 'Nutrisi', 'Nutrisi dan vitamin tanaman', '#4F46E5', 'FlaskConical', 'FIFO', true),
(gen_random_uuid(), 'CAT-008', 'Media Tanam', 'Tanah, kompos, dan media tanam', '#78716C', 'Layers', 'FIFO', true)
ON CONFLICT DO NOTHING;

-- ============================================================
-- SUPPLIERS (Supplier)
-- ============================================================
INSERT INTO suppliers (id, code, name, pic_name, phone, email, address, bank_name, bank_account, bank_account_name, notes, is_active) VALUES
(gen_random_uuid(), 'SUP-001', 'PT Pupuk Indonesia Persero', 'Budi Santoso', '021-1234567', 'info@pupuk-indonesia.co.id', 'Jl. Sudirman No. 1, Jakarta Pusat', 'BNI', '1234567890', 'PT Pupuk Indonesia Persero', 'Supplier utama pupuk urea dan NPK', true),
(gen_random_uuid(), 'SUP-002', 'CV Agro Sejahtera', 'Ahmad Wijaya', '0812-3456789', 'agro@sejahtera.com', 'Jl. Gatot Subroto No. 45, Bandung', 'BRI', '9876543210', 'CV Agro Sejahtera', 'Supplier pestisida dan obat tanaman', true),
(gen_random_uuid(), 'SUP-003', 'Toko Benih Maju Jaya', 'Siti Aminah', '022-7654321', 'benih@majujaya.id', 'Jl. Dago No. 12, Bandung', 'Mandiri', '1122334455', 'Toko Benih Maju Jaya', 'Supplier benih sayuran dan buah', true),
(gen_random_uuid(), 'SUP-004', 'UD Alat Tani Bersama', 'Hendra Gunawan', '0813-9876543', 'alattani@berbagi.com', 'Jl. Braga No. 78, Bandung', 'BCA', '5566778899', 'UD Alat Tani Bersama', 'Supplier alat pertanian', true),
(gen_random_uuid(), 'SUP-005', 'PT Nutri Farm Indonesia', 'Dewi Lestari', '021-9876543', 'nutri@farm.co.id', 'Jl. Kemang No. 90, Jakarta Selatan', 'BNI', '6677889900', 'PT Nutri Farm Indonesia', 'Supplier nutrisi dan vitamin tanaman', true)
ON CONFLICT DO NOTHING;

-- ============================================================
-- PRODUCTS (Produk)
-- ============================================================

-- Get IDs for references
DO $$
DECLARE
  cat_pupuk RECORD;
  cat_pestisida RECORD;
  cat_benih RECORD;
  cat_obat RECORD;
  cat_alat RECORD;
  cat_nutrisi RECORD;
  cat_bibit RECORD;
  cat_media RECORD;
  unit_kg RECORD;
  unit_gram RECORD;
  unit_liter RECORD;
  unit_ml RECORD;
  unit_pcs RECORD;
  unit_btl RECORD;
  unit_ktn RECORD;
  unit_sak RECORD;
  unit_krg RECORD;
  unit_pack RECORD;
  sup_pupuk RECORD;
  sup_pestisida RECORD;
  sup_benih RECORD;
  sup_alat RECORD;
  sup_nutrisi RECORD;
  rec RECORD;
BEGIN
  -- Get category IDs
  SELECT id INTO cat_pupuk FROM categories WHERE name = 'Pupuk' LIMIT 1;
  SELECT id INTO cat_pestisida FROM categories WHERE name = 'Pestisida' LIMIT 1;
  SELECT id INTO cat_benih FROM categories WHERE name = 'Benih' LIMIT 1;
  SELECT id INTO cat_obat FROM categories WHERE name = 'Obat Tanaman' LIMIT 1;
  SELECT id INTO cat_alat FROM categories WHERE name = 'Alat Tani' LIMIT 1;
  SELECT id INTO cat_nutrisi FROM categories WHERE name = 'Nutrisi' LIMIT 1;
  SELECT id INTO cat_bibit FROM categories WHERE name = 'Bibit' LIMIT 1;
  SELECT id INTO cat_media FROM categories WHERE name = 'Media Tanam' LIMIT 1;
  
  -- Get unit IDs
  SELECT id INTO unit_kg FROM units WHERE symbol = 'Kg' LIMIT 1;
  SELECT id INTO unit_gram FROM units WHERE symbol = 'g' LIMIT 1;
  SELECT id INTO unit_liter FROM units WHERE symbol = 'L' LIMIT 1;
  SELECT id INTO unit_ml FROM units WHERE symbol = 'mL' LIMIT 1;
  SELECT id INTO unit_pcs FROM units WHERE symbol = 'Pcs' LIMIT 1;
  SELECT id INTO unit_btl FROM units WHERE symbol = 'Btl' LIMIT 1;
  SELECT id INTO unit_ktn FROM units WHERE symbol = 'Ktn' LIMIT 1;
  SELECT id INTO unit_sak FROM units WHERE symbol = 'Sak' LIMIT 1;
  SELECT id INTO unit_krg FROM units WHERE symbol = 'Krg' LIMIT 1;
  SELECT id INTO unit_pack FROM units WHERE symbol = 'Pack' LIMIT 1;
  
  -- Get supplier IDs
  SELECT id INTO sup_pupuk FROM suppliers WHERE code = 'SUP-001' LIMIT 1;
  SELECT id INTO sup_pestisida FROM suppliers WHERE code = 'SUP-002' LIMIT 1;
  SELECT id INTO sup_benih FROM suppliers WHERE code = 'SUP-003' LIMIT 1;
  SELECT id INTO sup_alat FROM suppliers WHERE code = 'SUP-004' LIMIT 1;
  SELECT id INTO sup_nutrisi FROM suppliers WHERE code = 'SUP-005' LIMIT 1;

  -- ============ PUPUK ============
  INSERT INTO products (id, code, name, description, category_id, barcode, purchase_price, selling_price, current_stock, min_stock, is_active)
  VALUES 
  (gen_random_uuid(), 'PUP-001', 'Pupuk Urea 46-0-0', 'Pupuk nitrogen untuk pertumbuhan daun', cat_pupuk.id, '8991234567890', 115000, 135000, 150, 20, true),
  (gen_random_uuid(), 'PUP-002', 'Pupuk NPK 16-16-16', 'Pupuk lengkap seimbang', cat_pupuk.id, '8991234567891', 95000, 115000, 200, 30, true),
  (gen_random_uuid(), 'PUP-003', 'Pupuk TSP 45-0-0', 'Pupuk fosfat untuk akar', cat_pupuk.id, '8991234567892', 105000, 125000, 100, 15, true),
  (gen_random_uuid(), 'PUP-004', 'Pupuk KCl 0-0-60', 'Pupuk kalium untuk buah', cat_pupuk.id, '8991234567893', 98000, 118000, 80, 10, true),
  (gen_random_uuid(), 'PUP-005', 'Pupuk Organik Granul', 'Pupuk organik jarak', cat_pupuk.id, '8991234567894', 45000, 65000, 50, 10, true),
  (gen_random_uuid(), 'PUP-006', 'PupukZA (Zwavelzure Amoniak)', 'Pupuk nitrogen dengan sulfur', cat_pupuk.id, '8991234567895', 85000, 105000, 120, 20, true),
  (gen_random_uuid(), 'PUP-007', 'Pupuk Dolomit', 'Pupuk kapur pertanian', cat_pupuk.id, '8991234567896', 35000, 50000, 60, 10, true),
  (gen_random_uuid(), 'PUP-008', 'Pupuk Kompos Premium', 'Kompos organik halus', cat_pupuk.id, '8991234567897', 25000, 40000, 40, 5, true)
  ON CONFLICT DO NOTHING;

  -- ============ PESTISIDA ============
  INSERT INTO products (id, code, name, description, category_id, barcode, purchase_price, selling_price, current_stock, min_stock, is_active)
  VALUES 
  (gen_random_uuid(), 'PES-001', 'Roundup 480 SL', 'Herbisida glyphosat', cat_pestisida.id, '8992234567890', 65000, 85000, 75, 10, true),
  (gen_random_uuid(), 'PES-002', 'Dursban 500 EC', 'Insektisida untuk hama', cat_pestisida.id, '8992234567891', 75000, 95000, 60, 10, true),
  (gen_random_uuid(), 'PES-003', 'Antracol 70 WP', 'Fungisida untuk jamur', cat_pestisida.id, '8992234567892', 55000, 75000, 50, 10, true),
  (gen_random_uuid(), 'PES-004', 'Decamethrin 50 EC', 'Insektisida spectrum luas', cat_pestisida.id, '8992234567893', 45000, 65000, 40, 5, true),
  (gen_random_uuid(), 'PES-005', 'Bactoscin 100 WP', 'Bakterisida untuk bakteri', cat_pestisida.id, '8992234567894', 85000, 110000, 30, 5, true)
  ON CONFLICT DO NOTHING;

  -- ============ BENIH ============
  INSERT INTO products (id, code, name, description, category_id, barcode, purchase_price, selling_price, current_stock, min_stock, is_active)
  VALUES 
  (gen_random_uuid(), 'BEN-001', 'Benih Padi IR 64', 'Benih padi berkualitas tinggi', cat_benih.id, '8993234567890', 35000, 50000, 100, 20, true),
  (gen_random_uuid(), 'BEN-002', 'Benih Jagung Bisi 2', 'Benih jagung hibrida', cat_benih.id, '8993234567891', 55000, 75000, 80, 15, true),
  (gen_random_uuid(), 'BEN-003', 'Benih Cabai Rawit', 'Benih cabai rawit merah', cat_benih.id, '8993234567892', 25000, 40000, 150, 30, true),
  (gen_random_uuid(), 'BEN-004', 'Benih Tomat MH-1', 'Benih tomat hibrida', cat_benih.id, '8993234567893', 30000, 45000, 120, 25, true),
  (gen_random_uuid(), 'BEN-005', 'Benih Kacang Panjang', 'Benih kacang panjang lokal', cat_benih.id, '8993234567894', 20000, 35000, 100, 20, true),
  (gen_random_uuid(), 'BEN-006', 'Benih Wortel Yokohama', 'Benih wortel import', cat_benih.id, '8993234567895', 45000, 65000, 60, 10, true)
  ON CONFLICT DO NOTHING;

  -- ============ OBAT TANAMAN ============
  INSERT INTO products (id, code, name, description, category_id, barcode, purchase_price, selling_price, current_stock, min_stock, is_active)
  VALUES 
  (gen_random_uuid(), 'OBT-001', 'Funginex 50 WP', 'Obat jamur tanaman', cat_obat.id, '8994234567890', 48000, 68000, 45, 8, true),
  (gen_random_uuid(), 'OBT-002', 'Bionik 50 WP', 'Obat tanaman sistemik', cat_obat.id, '8994234567891', 52000, 72000, 40, 8, true),
  (gen_random_uuid(), 'OBT-003', 'H + Larvasida', 'Obat membunuh larva', cat_obat.id, '8994234567892', 38000, 55000, 35, 5, true),
  (gen_random_uuid(), 'OBT-004', 'Plantacur 500 EC', 'Obat pencegahan jamur', cat_obat.id, '8994234567893', 62000, 82000, 30, 5, true)
  ON CONFLICT DO NOTHING;

  -- ============ ALAT TANI ============
  INSERT INTO products (id, code, name, description, category_id, barcode, purchase_price, selling_price, current_stock, min_stock, is_active)
  VALUES 
  (gen_random_uuid(), 'ALT-001', 'Cangkul Besi Standard', 'Cangkul untuk menggali', cat_alat.id, '8995234567890', 35000, 55000, 25, 5, true),
  (gen_random_uuid(), 'ALT-002', 'Garpu Tanam Stainless', 'Garpu untuk aerasi tanah', cat_alat.id, '8995234567891', 42000, 65000, 20, 5, true),
  (gen_random_uuid(), 'ALT-003', 'Selang Air 50m', 'Selang irigasi Taman', cat_alat.id, '8995234567892', 85000, 125000, 15, 3, true),
  (gen_random_uuid(), 'ALT-004', 'Sprayer Elektrik 16L', 'Semprotan otomatis', cat_alat.id, '8995234567893', 285000, 385000, 10, 2, true),
  (gen_random_uuid(), 'ALT-005', 'Gunting Tanaman Large', 'Gunting untuk pruning', cat_alat.id, '8995234567894', 55000, 85000, 18, 3, true),
  (gen_random_uuid(), 'ALT-006', 'Terpal 4x6m', 'Terpal plastik kualitas baik', cat_alat.id, '8995234567895', 65000, 95000, 30, 5, true)
  ON CONFLICT DO NOTHING;

  -- ============ NUTRISI ============
  INSERT INTO products (id, code, name, description, category_id, barcode, purchase_price, selling_price, current_stock, min_stock, is_active)
  VALUES 
  (gen_random_uuid(), 'NUT-001', 'Grodocal Plus', 'Kalsium borat untuk buah', cat_nutrisi.id, '8996234567890', 95000, 135000, 25, 5, true),
  (gen_random_uuid(), 'NUT-002', 'Mikal Gold', 'Nutrisi daun semua tanaman', cat_nutrisi.id, '8996234567891', 85000, 115000, 30, 5, true),
  (gen_random_uuid(), 'NUT-003', 'Bayfolan Forte', 'Pupuk daun cair', cat_nutrisi.id, '8996234567892', 35000, 55000, 50, 10, true),
  (gen_random_uuid(), 'NUT-004', 'Vitabloom', 'Vitamin bunga dan buah', cat_nutrisi.id, '8996234567893', 75000, 105000, 20, 3, true),
  (gen_random_uuid(), 'NUT-005', 'Atonik Zat Pengatur Tumbuh', 'ZPT untuk mempercepat tumbuh', cat_nutrisi.id, '8996234567894', 55000, 85000, 35, 8, true)
  ON CONFLICT DO NOTHING;

  -- ============ BIBIT ============
  INSERT INTO products (id, code, name, description, category_id, barcode, purchase_price, selling_price, current_stock, min_stock, is_active)
  VALUES 
  (gen_random_uuid(), 'BIB-001', 'Bibit Cabe Merah Keriting', 'Bibit cabe siap tanam', cat_bibit.id, '8997234567890', 5000, 10000, 200, 50, true),
  (gen_random_uuid(), 'BIB-002', 'Bibit Tomat Mentimun', 'Bibit tomat siap tanam', cat_bibit.id, '8997234567891', 5000, 10000, 180, 40, true),
  (gen_random_uuid(), 'BIB-003', 'Bibit Mangga Harum Manis', 'Bibit mangga okulasi', cat_bibit.id, '8997234567892', 45000, 85000, 15, 3, true),
  (gen_random_uuid(), 'BIB-004', 'Bibit Jeruk Siam', 'Bibit jeruk siam polybag', cat_bibit.id, '8997234567893', 35000, 65000, 20, 5, true),
  (gen_random_uuid(), 'BIB-005', 'Bibit Pisang Cavendish', 'Bibitpisang kultivar Cavendish', cat_bibit.id, '8997234567894', 25000, 45000, 25, 5, true)
  ON CONFLICT DO NOTHING;

  -- ============ MEDIA TANAM ============
  INSERT INTO products (id, code, name, description, category_id, barcode, purchase_price, selling_price, current_stock, min_stock, is_active)
  VALUES 
  (gen_random_uuid(), 'MED-001', 'Tanah Subur Gold', 'Tanah subur pilihan', cat_media.id, '8998234567890', 15000, 30000, 100, 20, true),
  (gen_random_uuid(), 'MED-002', 'Cocopeat 5kg', 'Serat kelapa parut', cat_media.id, '8998234567891', 25000, 45000, 80, 15, true),
  (gen_random_uuid(), 'MED-003', 'Pasir Malaya 20kg', 'Pasir untuk campuran', cat_media.id, '8998234567892', 18000, 35000, 60, 10, true),
  (gen_random_uuid(), 'MED-004', 'Sekam Bakar 20kg', 'Sekam padi bakar', cat_media.id, '8998234567893', 12000, 25000, 70, 15, true),
  (gen_random_uuid(), 'MED-005', 'Pupuk Kandang 10kg', 'Pupuk kandang matang', cat_media.id, '8998234567894', 20000, 38000, 50, 10, true)
  ON CONFLICT DO NOTHING;

END $$;

-- ============================================================
-- PRODUCT UNITS (Satuan Konversi) - Simplified version
-- ============================================================
DO $$
DECLARE
  cat_pupuk RECORD;
  cat_pestisida RECORD;
  cat_obat RECORD;
  cat_nutrisi RECORD;
  unit_kg RECORD;
  unit_sak RECORD;
  unit_btl RECORD;
  unit_pack RECORD;
  unit_pcs RECORD;
  prod RECORD;
BEGIN
  SELECT id INTO cat_pupuk FROM categories WHERE name = 'Pupuk' LIMIT 1;
  SELECT id INTO cat_pestisida FROM categories WHERE name = 'Pestisida' LIMIT 1;
  SELECT id INTO cat_obat FROM categories WHERE name = 'Obat Tanaman' LIMIT 1;
  SELECT id INTO cat_nutrisi FROM categories WHERE name = 'Nutrisi' LIMIT 1;
  
  SELECT id INTO unit_kg FROM units WHERE symbol = 'Kg' LIMIT 1;
  SELECT id INTO unit_sak FROM units WHERE symbol = 'Sak' LIMIT 1;
  SELECT id INTO unit_btl FROM units WHERE symbol = 'Btl' LIMIT 1;
  SELECT id INTO unit_pack FROM units WHERE symbol = 'Pack' LIMIT 1;
  SELECT id INTO unit_pcs FROM units WHERE symbol = 'Pcs' LIMIT 1;

  -- Pupuk products - add kg and sak units
  FOR prod IN SELECT id FROM products WHERE category_id = cat_pupuk LOOP
    INSERT INTO product_units (id, product_id, unit_id, conversion_factor, is_base_unit, is_selling_unit, is_purchase_unit, purchase_price, selling_price)
    VALUES (gen_random_uuid(), prod.id, unit_kg.id, 1, true, true, true, 0, 0)
    ON CONFLICT DO NOTHING;
    
    INSERT INTO product_units (id, product_id, unit_id, conversion_factor, is_base_unit, is_selling_unit, is_purchase_unit, purchase_price, selling_price)
    VALUES (gen_random_uuid(), prod.id, unit_sak.id, 50, false, true, true, 0, 0)
    ON CONFLICT DO NOTHING;
  END LOOP;

  -- Pestisida products - add btl and pack units
  FOR prod IN SELECT id FROM products WHERE category_id = cat_pestisida LOOP
    INSERT INTO product_units (id, product_id, unit_id, conversion_factor, is_base_unit, is_selling_unit, is_purchase_unit, purchase_price, selling_price)
    VALUES (gen_random_uuid(), prod.id, unit_btl.id, 1, true, true, true, 0, 0)
    ON CONFLICT DO NOTHING;
    
    INSERT INTO product_units (id, product_id, unit_id, conversion_factor, is_base_unit, is_selling_unit, is_purchase_unit, purchase_price, selling_price)
    VALUES (gen_random_uuid(), prod.id, unit_pack.id, 20, false, true, true, 0, 0)
    ON CONFLICT DO NOTHING;
  END LOOP;

  -- Other products - add pcs as default
  FOR prod IN SELECT id FROM products WHERE category_id NOT IN (cat_pupuk.id, cat_pestisida.id) LOOP
    INSERT INTO product_units (id, product_id, unit_id, conversion_factor, is_base_unit, is_selling_unit, is_purchase_unit, purchase_price, selling_price)
    VALUES (gen_random_uuid(), prod.id, unit_pcs.id, 1, true, true, true, 0, 0)
    ON CONFLICT DO NOTHING;
  END LOOP;
END $$;

-- ============================================================
-- PRODUCT SUPPLIERS (Relasi Produk-Supplier)
-- ============================================================
DO $$
DECLARE
  cat_pupuk RECORD;
  cat_pestisida RECORD;
  cat_obat RECORD;
  cat_benih RECORD;
  cat_bibit RECORD;
  cat_alat RECORD;
  cat_nutrisi RECORD;
  sup_pupuk RECORD;
  sup_pestisida RECORD;
  sup_benih RECORD;
  sup_alat RECORD;
  sup_nutrisi RECORD;
  prod RECORD;
BEGIN
  SELECT id INTO cat_pupuk FROM categories WHERE name = 'Pupuk' LIMIT 1;
  SELECT id INTO cat_pestisida FROM categories WHERE name = 'Pestisida' LIMIT 1;
  SELECT id INTO cat_obat FROM categories WHERE name = 'Obat Tanaman' LIMIT 1;
  SELECT id INTO cat_benih FROM categories WHERE name = 'Benih' LIMIT 1;
  SELECT id INTO cat_bibit FROM categories WHERE name = 'Bibit' LIMIT 1;
  SELECT id INTO cat_alat FROM categories WHERE name = 'Alat Tani' LIMIT 1;
  SELECT id INTO cat_nutrisi FROM categories WHERE name = 'Nutrisi' LIMIT 1;

  SELECT id INTO sup_pupuk FROM suppliers WHERE code = 'SUP-001' LIMIT 1;
  SELECT id INTO sup_pestisida FROM suppliers WHERE code = 'SUP-002' LIMIT 1;
  SELECT id INTO sup_benih FROM suppliers WHERE code = 'SUP-003' LIMIT 1;
  SELECT id INTO sup_alat FROM suppliers WHERE code = 'SUP-004' LIMIT 1;
  SELECT id INTO sup_nutrisi FROM suppliers WHERE code = 'SUP-005' LIMIT 1;

  -- Pupuk -> SUP-001
  FOR prod IN SELECT id FROM products WHERE category_id = cat_pupuk LOOP
    INSERT INTO product_suppliers (id, product_id, supplier_id, is_primary, purchase_price, supplier_product_code)
    VALUES (gen_random_uuid(), prod.id, sup_pupuk.id, true, 0, NULL)
    ON CONFLICT DO NOTHING;
  END LOOP;

  -- Pestisida & Obat -> SUP-002
  FOR prod IN SELECT id FROM products WHERE category_id IN (cat_pestisida.id, cat_obat.id) LOOP
    INSERT INTO product_suppliers (id, product_id, supplier_id, is_primary, purchase_price, supplier_product_code)
    VALUES (gen_random_uuid(), prod.id, sup_pestisida.id, true, 0, NULL)
    ON CONFLICT DO NOTHING;
  END LOOP;

  -- Benih & Bibit -> SUP-003
  FOR prod IN SELECT id FROM products WHERE category_id IN (cat_benih.id, cat_bibit.id) LOOP
    INSERT INTO product_suppliers (id, product_id, supplier_id, is_primary, purchase_price, supplier_product_code)
    VALUES (gen_random_uuid(), prod.id, sup_benih.id, true, 0, NULL)
    ON CONFLICT DO NOTHING;
  END LOOP;

  -- Alat Tani -> SUP-004
  FOR prod IN SELECT id FROM products WHERE category_id = cat_alat LOOP
    INSERT INTO product_suppliers (id, product_id, supplier_id, is_primary, purchase_price, supplier_product_code)
    VALUES (gen_random_uuid(), prod.id, sup_alat.id, true, 0, NULL)
    ON CONFLICT DO NOTHING;
  END LOOP;

  -- Nutrisi -> SUP-005
  FOR prod IN SELECT id FROM products WHERE category_id = cat_nutrisi LOOP
    INSERT INTO product_suppliers (id, product_id, supplier_id, is_primary, purchase_price, supplier_product_code)
    VALUES (gen_random_uuid(), prod.id, sup_nutrisi.id, true, 0, NULL)
    ON CONFLICT DO NOTHING;
  END LOOP;
END $$;

-- ============================================================
-- CUSTOMERS (Pelanggan)
-- ============================================================
INSERT INTO customers (id, code, name, phone, email, address, points, is_active) VALUES
(gen_random_uuid(), 'CUS-001', 'Pak Harto', '0812-1111111', 'harto@gmail.com', 'Jl. Sudirman No. 10, Bandung', 150, true),
(gen_random_uuid(), 'CUS-002', 'Bu Siti', '0812-2222222', 'siti@yahoo.com', 'Jl. Dago No. 25, Bandung', 80, true),
(gen_random_uuid(), 'CUS-003', 'Pak Ahmad', '0813-3333333', 'ahmad@hotmail.com', 'Jl. Braga No. 40, Bandung', 200, true),
(gen_random_uuid(), 'CUS-004', 'CV Tani Sejahtera', '022-4444444', 'tani@sejahtera.co.id', 'Jl. Asia Afrika No. 15, Bandung', 500, true),
(gen_random_uuid(), 'CUS-005', 'Toko Maju Lestari', '021-5555555', 'majulestari@gmail.com', 'Jl. Gatot Subroto No. 88, Jakarta', 350, true)
ON CONFLICT DO NOTHING;

-- ============================================================
-- ROLES (Peran)
-- ============================================================
INSERT INTO roles (id, name, description, is_default) VALUES
(gen_random_uuid(), 'admin', 'Administrator dengan akses penuh', false),
(gen_random_uuid(), 'kasir', 'Kasir untuk transaksi penjualan', true),
(gen_random_uuid(), 'gudang', 'Staff gudang untuk manage stok', false),
(gen_random_uuid(), 'manager', 'Manager untuk laporan dan strategis', false)
ON CONFLICT DO NOTHING;

-- ============================================================
-- SETTINGS (Pengaturan Toko)
-- ============================================================
INSERT INTO settings (id, key, value, description) VALUES
(gen_random_uuid(), 'store_name', 'Toko Tani Makmur', 'Nama toko'),
(gen_random_uuid(), 'store_address', 'Jl. Contoh No. 123, Bandung', 'Alamat toko'),
(gen_random_uuid(), 'store_phone', '022-1234567', 'Nomor telepon toko'),
(gen_random_uuid(), 'invoice_prefix', 'TTM', 'Prefix nomor invoice'),
(gen_random_uuid(), 'tax_rate', '0', 'Tarif pajak (%)'),
(gen_random_uuid(), 'low_stock_threshold', '10', 'Batas minimum stok rendah')
ON CONFLICT DO NOTHING;
