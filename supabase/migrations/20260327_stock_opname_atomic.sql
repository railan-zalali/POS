-- ============================================================
-- STOCK OPNAME ATOMIC FUNCTION
-- Create opname session and apply stock adjustments atomically
-- ============================================================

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
