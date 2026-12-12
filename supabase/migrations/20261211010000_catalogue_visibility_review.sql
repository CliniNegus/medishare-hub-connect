-- CATALOGUE VISIBILITY SECURITY PATCH (REVIEW BEFORE APPLYING TO PRODUCTION)
-- NO product records, categories, prices or stock are changed by this migration.
-- Authoritative app roles are in public.user_roles, checked via public.has_role().
-- IMPORTANT: Inspect pg_policies for products and product_variants BEFORE running;
-- this patch removes existing SELECT policies and replaces them with scoped policies.
-- Unexpected FOR ALL policies can still grant SELECT access; the guard below aborts
-- if there are policies other than the previously known administrative ALL policy.

BEGIN;

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;

-- Stop on unforeseen ALL policies rather than silently leaving public data exposed.
DO $$
DECLARE p RECORD;
BEGIN
 FOR p IN SELECT tablename, policyname FROM pg_policies
   WHERE schemaname = 'public' AND tablename IN ('products', 'product_variants')
     AND cmd = 'ALL'
 LOOP
  IF NOT (p.tablename = 'products' AND p.policyname = 'Admins can manage all products') THEN
    RAISE EXCEPTION 'Review unexpected ALL policy on %.% before applying this patch', p.tablename, p.policyname;
  END IF;
 END LOOP;
END $$;

-- Remove every legacy SELECT policy; permissive policies combine with OR,
-- so adding another restrictive-looking permissive policy is not sufficient.
DO $$
DECLARE p RECORD;
BEGIN
 FOR p IN SELECT tablename, policyname FROM pg_policies
   WHERE schemaname = 'public' AND tablename IN ('products', 'product_variants')
     AND cmd = 'SELECT'
 LOOP
  EXECUTE format('DROP POLICY %I ON public.%I', p.policyname, p.tablename);
 END LOOP;
END $$;

CREATE POLICY "Catalogue public visible products" ON public.products
FOR SELECT TO anon, authenticated
USING (visibility_status = 'visible_all');

CREATE POLICY "Catalogue scoped signed in products" ON public.products
FOR SELECT TO authenticated
USING (
  public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  OR manufacturer_id = (SELECT auth.uid())
  OR (
    visibility_status = 'visible_hospitals'
    AND public.has_role((SELECT auth.uid()), 'hospital'::public.app_role)
  )
  OR (
    visibility_status = 'visible_investors'
    AND public.has_role((SELECT auth.uid()), 'investor'::public.app_role)
  )
);

-- Variants must be selectable only if the parent is visible to this caller.
-- Parent's RLS applies to the EXISTS subquery, so a variant for a hidden
-- parent is never public merely because is_active = true.
CREATE POLICY "Catalogue scoped variant reads" ON public.product_variants
FOR SELECT TO anon, authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.products p
    WHERE p.id = product_id
      AND (
        is_active = true
        OR (
          (SELECT auth.uid()) IS NOT NULL
          AND (public.has_role((SELECT auth.uid()), 'admin'::public.app_role) OR p.manufacturer_id = (SELECT auth.uid()))
        )
      )
  )
);

-- Product records are deliberately NOT altered in this security migration.
-- The existing MedCu 20x20 listing requires a separate, explicitly reviewed
-- category/price decision and must not be silently modified here.

COMMIT;
