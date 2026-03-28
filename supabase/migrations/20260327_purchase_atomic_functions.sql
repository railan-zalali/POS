-- ============================================================
-- PURCHASE ATOMIC FUNCTIONS
-- Atomic PO and GRN writes to prevent partial persistence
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
  UUID,
  TEXT[]
) TO authenticated;
