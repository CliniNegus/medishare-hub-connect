DROP POLICY IF EXISTS "Users can view aggregations" ON public.demand_aggregations;
CREATE POLICY "Users can view aggregations"
ON public.demand_aggregations
FOR SELECT
TO authenticated
USING (
  (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  OR (SELECT public.has_role((SELECT auth.uid()), 'hospital'::public.app_role))
  OR (SELECT public.has_role((SELECT auth.uid()), 'manufacturer'::public.app_role))
  OR (SELECT public.has_role((SELECT auth.uid()), 'investor'::public.app_role))
);

DROP POLICY IF EXISTS "Service role can insert deletion requests" ON public.deletion_requests;
CREATE POLICY "Users can submit their own deletion requests"
ON public.deletion_requests
FOR INSERT
TO authenticated
WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Allow public read access to hospitals" ON public.hospitals;
DROP POLICY IF EXISTS "Hospitals public read" ON public.hospitals;
CREATE POLICY "Authenticated accounts can view hospitals"
ON public.hospitals
FOR SELECT
TO authenticated
USING (
  (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  OR (SELECT public.has_role((SELECT auth.uid()), 'hospital'::public.app_role))
  OR (SELECT public.has_role((SELECT auth.uid()), 'manufacturer'::public.app_role))
  OR (SELECT public.has_role((SELECT auth.uid()), 'investor'::public.app_role))
);

DROP POLICY IF EXISTS "Hospital clusters public read" ON public.hospital_clusters;
CREATE POLICY "Authenticated accounts can view hospital clusters"
ON public.hospital_clusters
FOR SELECT
TO authenticated
USING (
  (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  OR (SELECT public.has_role((SELECT auth.uid()), 'hospital'::public.app_role))
  OR (SELECT public.has_role((SELECT auth.uid()), 'manufacturer'::public.app_role))
  OR (SELECT public.has_role((SELECT auth.uid()), 'investor'::public.app_role))
);

DROP POLICY IF EXISTS "Authenticated users can view equipment" ON public.equipment;
CREATE POLICY "Authenticated users can view permitted equipment"
ON public.equipment
FOR SELECT
TO authenticated
USING (public.can_view_equipment(equipment));

DROP POLICY IF EXISTS "Allow uploads for authenticated users" ON storage.objects;
CREATE POLICY "Allow uploads for authenticated users"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'equipment_images' AND owner_id = (SELECT auth.uid()::text));

DROP POLICY IF EXISTS "Allow authenticated uploads to assets" ON storage.objects;
CREATE POLICY "Allow authenticated uploads to assets"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'assets' AND owner_id = (SELECT auth.uid()::text));

DROP POLICY IF EXISTS "Allow authenticated users to upload images" ON storage.objects;
CREATE POLICY "Allow authenticated users to upload images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'equipment_images' AND owner_id = (SELECT auth.uid()::text));

DROP POLICY IF EXISTS "Authenticated users can upload equipment images" ON storage.objects;
CREATE POLICY "Authenticated users can upload equipment images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'equipment-images' AND owner_id = (SELECT auth.uid()::text));

DROP POLICY IF EXISTS "Allow authenticated users to upload logos" ON storage.objects;
CREATE POLICY "Allow authenticated users to upload logos"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'logos' AND owner_id = (SELECT auth.uid()::text));

DROP POLICY IF EXISTS "Authenticated users can upload product images" ON storage.objects;
CREATE POLICY "Authenticated users can upload product images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'product-images' AND owner_id = (SELECT auth.uid()::text));

DROP POLICY IF EXISTS "Allow authenticated users to upload equipment images" ON storage.objects;
CREATE POLICY "Allow authenticated users to upload equipment images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'equipment_images' AND owner_id = (SELECT auth.uid()::text));