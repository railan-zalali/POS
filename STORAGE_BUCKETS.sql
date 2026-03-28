-- ============================================================
-- STORAGE BUCKETS SETUP - Supabase Storage
-- Version: 1.0.0
-- ============================================================

-- Note: Run this in Supabase SQL Editor after creating the project
-- Storage buckets must be created via Supabase Dashboard or SQL

-- ============================================================
-- STORAGE BUCKETS
-- ============================================================

-- Product Images Bucket (Public)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  true,
  5242880, -- 5MB limit
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
) ON CONFLICT (id) DO NOTHING;

-- GRN Proofs Bucket (Private, Auth Required)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'grn-proofs',
  'grn-proofs',
  false,
  10485760, -- 10MB limit
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
) ON CONFLICT (id) DO NOTHING;

-- Receipts Bucket (Private, Auth Required)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'receipts',
  'receipts',
  false,
  5242880, -- 5MB limit
  ARRAY['application/pdf']
) ON CONFLICT (id) DO NOTHING;

-- Import Files Bucket (Private, Auth Required, Temporary)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'imports',
  'imports',
  false,
  10485760, -- 10MB limit
  ARRAY['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel']
) ON CONFLICT (id) DO NOTHING;

-- Store Assets Bucket (Public)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'store-assets',
  'store-assets',
  true,
  5242880, -- 5MB limit
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']
) ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- STORAGE POLICIES
-- ============================================================

-- Product Images Bucket Policies (Public Read, Authenticated Write)
-- Anyone can view product images
CREATE POLICY "Public can view product images"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'product-images');

-- Only authenticated users can upload product images
CREATE POLICY "Authenticated can upload product images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'product-images'
  AND auth.uid()::text = (storage.foldername(name))[1]
  AND (
    -- Validate file type
    regexp_match(storage.extension(name), '^(jpg|jpeg|png|webp|gif)$')
  )
);

-- Only uploader or admin can delete product images
CREATE POLICY "Users can delete own product images"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'product-images'
  AND (
    auth.uid()::text = (storage.foldername(name))[1]
    OR EXISTS (
      SELECT 1 FROM user_roles ur
      JOIN roles r ON ur.role_id = r.id
      WHERE ur.user_id = auth.uid()
      AND r.name = 'admin'
    )
  )
);

-- GRN Proofs Bucket Policies (Private, Auth Required)
-- Only authenticated users can upload GRN proofs
CREATE POLICY "Authenticated can upload GRN proofs"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'grn-proofs'
  AND auth.uid()::text = (storage.foldername(name))[1]
  AND (
    regexp_match(storage.extension(name), '^(jpg|jpeg|png|webp|pdf)$')
  )
);

-- Only uploader or admin can view GRN proofs
CREATE POLICY "Users can view own GRN proofs"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'grn-proofs'
  AND (
    auth.uid()::text = (storage.foldername(name))[1]
    OR EXISTS (
      SELECT 1 FROM user_roles ur
      JOIN roles r ON ur.role_id = r.id
      WHERE ur.user_id = auth.uid()
      AND r.name = 'admin'
    )
  )
);

-- Only uploader or admin can delete GRN proofs
CREATE POLICY "Users can delete own GRN proofs"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'grn-proofs'
  AND (
    auth.uid()::text = (storage.foldername(name))[1]
    OR EXISTS (
      SELECT 1 FROM user_roles ur
      JOIN roles r ON ur.role_id = r.id
      WHERE ur.user_id = auth.uid()
      AND r.name = 'admin'
    )
  )
);

-- Receipts Bucket Policies (Private, Auth Required)
-- Only authenticated users can upload receipts
CREATE POLICY "Authenticated can upload receipts"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'receipts'
  AND auth.uid()::text = (storage.foldername(name))[1]
  AND storage.extension(name) = 'pdf'
);

-- Only uploader or admin can view receipts
CREATE POLICY "Users can view own receipts"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'receipts'
  AND (
    auth.uid()::text = (storage.foldername(name))[1]
    OR EXISTS (
      SELECT 1 FROM user_roles ur
      JOIN roles r ON ur.role_id = r.id
      WHERE ur.user_id = auth.uid()
      AND r.name = 'admin'
    )
  )
);

-- Only uploader or admin can delete receipts
CREATE POLICY "Users can delete own receipts"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'receipts'
  AND (
    auth.uid()::text = (storage.foldername(name))[1]
    OR EXISTS (
      SELECT 1 FROM user_roles ur
      JOIN roles r ON ur.role_id = r.id
      WHERE ur.user_id = auth.uid()
      AND r.name = 'admin'
    )
  )
);

-- Import Files Bucket Policies (Private, Auth Required)
-- Only authenticated users can upload import files
CREATE POLICY "Authenticated can upload import files"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'imports'
  AND auth.uid()::text = (storage.foldername(name))[1]
  AND (
    regexp_match(storage.extension(name), '^(xlsx|xls)$')
  )
);

-- Only uploader can view own import files
CREATE POLICY "Users can view own import files"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'imports'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Only uploader can delete own import files
CREATE POLICY "Users can delete own import files"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'imports'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Store Assets Bucket Policies (Public)
-- Anyone can view store assets (logo, etc.)
CREATE POLICY "Public can view store assets"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'store-assets');

-- Only admins can upload store assets
CREATE POLICY "Admins can upload store assets"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'store-assets'
  AND EXISTS (
    SELECT 1 FROM user_roles ur
    JOIN roles r ON ur.role_id = r.id
    WHERE ur.user_id = auth.uid()
    AND r.name = 'admin'
  )
  AND regexp_match(storage.extension(name), '^(jpg|jpeg|png|webp|svg)$')
);

-- Only admins can delete store assets
CREATE POLICY "Admins can delete store assets"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'store-assets'
  AND EXISTS (
    SELECT 1 FROM user_roles ur
    JOIN roles r ON ur.role_id = r.id
    WHERE ur.user_id = auth.uid()
    AND r.name = 'admin'
  )
);

-- ============================================================
-- HELPER FUNCTION FOR FILE VALIDATION
-- ============================================================

CREATE OR REPLACE FUNCTION storage.extension(filename TEXT)
RETURNS TEXT AS $$
BEGIN
  RETURN split_part(filename, '.', 2);
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- END OF STORAGE SETUP
-- ============================================================

-- NOTE: After running this SQL, you need to:
-- 1. Create the storage buckets in Supabase Dashboard (if not created)
-- 2. Upload a default logo to store-assets bucket
-- 3. Test file upload/download functionality from the app
