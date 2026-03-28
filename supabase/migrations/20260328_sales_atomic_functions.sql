-- ============================================================
-- SALES ATOMIC FUNCTION
-- Atomic sale write to prevent partial persistence
-- ============================================================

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
      -- No batch allocation; fallback to direct stock decrement (for legacy/non-batch stock).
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

