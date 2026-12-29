-- Migration: 20261229000000_rls_option_a_app_role.sql
-- Description: Option A database-enforced RLS for Vercel Serverless routes using
--              a dedicated NOLOGIN/NOBYPASSRLS role (cloudstock_app), least-privilege
--              grants, initPlan-optimized RLS policies on all 6 public tables,
--              Decision 1A column-guard trigger for staff stock updates,
--              Decision 2A lockdown of public.system_meta, and trigger search_path hardening.

-- 1. Create or reconcile dedicated non-bypassing application role
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'cloudstock_app') THEN
    CREATE ROLE cloudstock_app NOLOGIN NOBYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE;
  END IF;
  EXECUTE format('GRANT cloudstock_app TO %I', current_user);
END $$;

-- 2. Ensure Row Level Security is enabled on all 6 public tables
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_meta ENABLE ROW LEVEL SECURITY;

-- 3. Lock down PostgREST direct access (Decision 2A + hardening)
REVOKE ALL ON public.categories, public.units, public.products, public.stock_movements FROM anon, authenticated;
REVOKE ALL ON public.system_meta FROM anon, authenticated;
DROP POLICY IF EXISTS "authenticated_read_system_meta" ON public.system_meta;

REVOKE ALL ON public.profiles FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.profiles FROM authenticated;

DROP POLICY IF EXISTS "profile_self_read" ON public.profiles;
CREATE POLICY "profile_self_read"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (id = (SELECT auth.uid()));

-- 4. Least-privilege table grants for cloudstock_app
GRANT USAGE ON SCHEMA public TO cloudstock_app;
REVOKE ALL ON public.categories, public.units, public.products, public.stock_movements, public.profiles, public.system_meta FROM cloudstock_app;

-- Soft-delete only on products: no DELETE grant
GRANT SELECT, INSERT, UPDATE ON public.products TO cloudstock_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO cloudstock_app;
GRANT SELECT, INSERT ON public.units TO cloudstock_app;
-- Append-only ledger: no UPDATE/DELETE grants
GRANT SELECT, INSERT ON public.stock_movements TO cloudstock_app;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO cloudstock_app;
GRANT SELECT ON public.system_meta TO cloudstock_app;

-- 5. Explicit initPlan-optimized RLS policies for cloudstock_app on all 6 public tables

-- 5.1 public.products
DROP POLICY IF EXISTS "products_select_active" ON public.products;
CREATE POLICY "products_select_active"
  ON public.products
  FOR SELECT
  TO cloudstock_app
  USING (
    deleted_at IS NULL
    AND (SELECT current_setting('app.user_role', true)) IN ('admin', 'staff', 'viewer')
  );

DROP POLICY IF EXISTS "products_select_archived_admin" ON public.products;
CREATE POLICY "products_select_archived_admin"
  ON public.products
  FOR SELECT
  TO cloudstock_app
  USING (
    deleted_at IS NOT NULL
    AND (SELECT current_setting('app.user_role', true)) = 'admin'
  );

DROP POLICY IF EXISTS "products_insert_admin" ON public.products;
CREATE POLICY "products_insert_admin"
  ON public.products
  FOR INSERT
  TO cloudstock_app
  WITH CHECK (
    (SELECT current_setting('app.user_role', true)) = 'admin'
  );

DROP POLICY IF EXISTS "products_update_admin" ON public.products;
CREATE POLICY "products_update_admin"
  ON public.products
  FOR UPDATE
  TO cloudstock_app
  USING (
    (SELECT current_setting('app.user_role', true)) = 'admin'
  )
  WITH CHECK (
    (SELECT current_setting('app.user_role', true)) = 'admin'
  );

-- Decision 1A: staff may update stock_quantity only (protected columns guarded by trigger below)
DROP POLICY IF EXISTS "products_update_stock_staff" ON public.products;
CREATE POLICY "products_update_stock_staff"
  ON public.products
  FOR UPDATE
  TO cloudstock_app
  USING (
    deleted_at IS NULL
    AND (SELECT current_setting('app.user_role', true)) = 'staff'
  )
  WITH CHECK (
    deleted_at IS NULL
    AND (SELECT current_setting('app.user_role', true)) = 'staff'
  );

-- 5.2 public.categories
DROP POLICY IF EXISTS "categories_select_all_roles" ON public.categories;
CREATE POLICY "categories_select_all_roles"
  ON public.categories
  FOR SELECT
  TO cloudstock_app
  USING (
    (SELECT current_setting('app.user_role', true)) IN ('admin', 'staff', 'viewer')
  );

DROP POLICY IF EXISTS "categories_insert_admin" ON public.categories;
CREATE POLICY "categories_insert_admin"
  ON public.categories
  FOR INSERT
  TO cloudstock_app
  WITH CHECK (
    (SELECT current_setting('app.user_role', true)) = 'admin'
  );

DROP POLICY IF EXISTS "categories_update_admin" ON public.categories;
CREATE POLICY "categories_update_admin"
  ON public.categories
  FOR UPDATE
  TO cloudstock_app
  USING (
    (SELECT current_setting('app.user_role', true)) = 'admin'
  )
  WITH CHECK (
    (SELECT current_setting('app.user_role', true)) = 'admin'
  );

DROP POLICY IF EXISTS "categories_delete_admin" ON public.categories;
CREATE POLICY "categories_delete_admin"
  ON public.categories
  FOR DELETE
  TO cloudstock_app
  USING (
    (SELECT current_setting('app.user_role', true)) = 'admin'
  );

-- 5.3 public.units
DROP POLICY IF EXISTS "units_select_all_roles" ON public.units;
CREATE POLICY "units_select_all_roles"
  ON public.units
  FOR SELECT
  TO cloudstock_app
  USING (
    (SELECT current_setting('app.user_role', true)) IN ('admin', 'staff', 'viewer')
  );

DROP POLICY IF EXISTS "units_insert_admin" ON public.units;
CREATE POLICY "units_insert_admin"
  ON public.units
  FOR INSERT
  TO cloudstock_app
  WITH CHECK (
    (SELECT current_setting('app.user_role', true)) = 'admin'
  );

-- 5.4 public.stock_movements
DROP POLICY IF EXISTS "stock_movements_select_all_roles" ON public.stock_movements;
CREATE POLICY "stock_movements_select_all_roles"
  ON public.stock_movements
  FOR SELECT
  TO cloudstock_app
  USING (
    (SELECT current_setting('app.user_role', true)) IN ('admin', 'staff', 'viewer')
  );

DROP POLICY IF EXISTS "stock_movements_insert_ops" ON public.stock_movements;
CREATE POLICY "stock_movements_insert_ops"
  ON public.stock_movements
  FOR INSERT
  TO cloudstock_app
  WITH CHECK (
    (SELECT current_setting('app.user_role', true)) IN ('admin', 'staff')
    AND performed_by = (SELECT NULLIF(current_setting('app.user_id', true), '')::uuid)
  );

-- 5.5 public.profiles
DROP POLICY IF EXISTS "profiles_select_self" ON public.profiles;
CREATE POLICY "profiles_select_self"
  ON public.profiles
  FOR SELECT
  TO cloudstock_app
  USING (
    id = (SELECT NULLIF(current_setting('app.user_id', true), '')::uuid)
  );

DROP POLICY IF EXISTS "profiles_select_directory" ON public.profiles;
CREATE POLICY "profiles_select_directory"
  ON public.profiles
  FOR SELECT
  TO cloudstock_app
  USING (
    (SELECT current_setting('app.user_role', true)) IN ('admin', 'staff')
  );

DROP POLICY IF EXISTS "profiles_insert_admin" ON public.profiles;
CREATE POLICY "profiles_insert_admin"
  ON public.profiles
  FOR INSERT
  TO cloudstock_app
  WITH CHECK (
    (SELECT current_setting('app.user_role', true)) = 'admin'
  );

DROP POLICY IF EXISTS "profiles_update_admin" ON public.profiles;
CREATE POLICY "profiles_update_admin"
  ON public.profiles
  FOR UPDATE
  TO cloudstock_app
  USING (
    (SELECT current_setting('app.user_role', true)) = 'admin'
  )
  WITH CHECK (
    (SELECT current_setting('app.user_role', true)) = 'admin'
  );

-- 5.6 public.system_meta (keeps existing service_role_manage_system_meta policy)
DROP POLICY IF EXISTS "system_meta_select_admin" ON public.system_meta;
CREATE POLICY "system_meta_select_admin"
  ON public.system_meta
  FOR SELECT
  TO cloudstock_app
  USING (
    (SELECT current_setting('app.user_role', true)) = 'admin'
  );

-- 6. Decision 1A: Column-guard BEFORE UPDATE trigger on public.products for non-admin cloudstock_app callers
CREATE OR REPLACE FUNCTION public.guard_staff_product_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF current_user = 'cloudstock_app'
     AND COALESCE(current_setting('app.user_role', true), '') <> 'admin' THEN
    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.name IS DISTINCT FROM OLD.name
       OR NEW.name_en IS DISTINCT FROM OLD.name_en
       OR NEW.sku IS DISTINCT FROM OLD.sku
       OR NEW.category_id IS DISTINCT FROM OLD.category_id
       OR NEW.unit_id IS DISTINCT FROM OLD.unit_id
       OR NEW.cost_price IS DISTINCT FROM OLD.cost_price
       OR NEW.minimum_stock IS DISTINCT FROM OLD.minimum_stock
       OR NEW.image_url IS DISTINCT FROM OLD.image_url
       OR NEW.created_at IS DISTINCT FROM OLD.created_at
       OR NEW.deleted_at IS DISTINCT FROM OLD.deleted_at THEN
      RAISE EXCEPTION 'staff role may only update stock_quantity on active products'
        USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_staff_product_update ON public.products;
CREATE TRIGGER guard_staff_product_update
  BEFORE UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_staff_product_update();

-- 7. Harden existing trigger functions with immutable search_path
ALTER FUNCTION public.handle_updated_at() SET search_path = '';
ALTER FUNCTION public.forbid_stock_movement_mutation() SET search_path = '';

-- 8. Sync system_meta schema_version
INSERT INTO public.system_meta (key, value, created_at, updated_at)
VALUES ('schema_version', '20261229000000', now(), now())
ON CONFLICT (key) DO UPDATE
  SET value = EXCLUDED.value,
      updated_at = now();
