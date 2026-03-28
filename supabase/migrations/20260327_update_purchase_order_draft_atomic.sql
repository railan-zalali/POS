-- ============================================================
-- UPDATE PURCHASE ORDER DRAFT ATOMIC
-- Replace PO draft header + items in a single transaction-safe function
-- ============================================================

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
