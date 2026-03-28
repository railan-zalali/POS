-- Storage Buckets Setup
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('product-images', 'product-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('grn-proofs', 'grn-proofs', false, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('receipts', 'receipts', false, 5242880, ARRAY['application/pdf'])
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('imports', 'imports', false, 10485760, ARRAY['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel'])
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('store-assets', 'store-assets', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'])
ON CONFLICT (id) DO NOTHING;

-- Product Images Policies
CREATE POLICY "Public can view product images" ON storage.objects FOR SELECT TO public USING (bucket_id = 'product-images');
CREATE POLICY "Authenticated can upload product images" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'product-images');
CREATE POLICY "Users can delete own product images" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'product-images');

-- GRN Proofs Policies
CREATE POLICY "Authenticated can upload GRN proofs" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'grn-proofs');
CREATE POLICY "Users can view own GRN proofs" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'grn-proofs');
CREATE POLICY "Users can delete own GRN proofs" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'grn-proofs');

-- Receipts Policies
CREATE POLICY "Authenticated can upload receipts" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'receipts');
CREATE POLICY "Users can view own receipts" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'receipts');
CREATE POLICY "Users can delete own receipts" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'receipts');

-- Import Files Policies
CREATE POLICY "Authenticated can upload import files" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'imports');
CREATE POLICY "Users can view own import files" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'imports');
CREATE POLICY "Users can delete own import files" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'imports');

-- Store Assets Policies
CREATE POLICY "Public can view store assets" ON storage.objects FOR SELECT TO public USING (bucket_id = 'store-assets');
CREATE POLICY "Admins can upload store assets" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'store-assets');
CREATE POLICY "Admins can delete store assets" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'store-assets');
