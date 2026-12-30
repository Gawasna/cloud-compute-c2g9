-- Migration: 20261230000000_add_updated_at_and_time_sort_indexes.sql
-- Description: Add updated_at column and BEFORE UPDATE triggers to public.categories and
--              public.profiles (idempotent), add B-tree indexes for Latest/Oldest time sorting,
--              and sync system_meta schema_version.
--              Note: public.stock_movements is append-only (created_at only) and public.units
--              is an immutable reference table for cloudstock_app.

-- 1. public.categories: add updated_at, backfill from created_at, enforce NOT NULL + trigger
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS updated_at timestamptz;
UPDATE public.categories SET updated_at = created_at WHERE updated_at IS NULL;
ALTER TABLE public.categories
  ALTER COLUMN updated_at SET DEFAULT now(),
  ALTER COLUMN updated_at SET NOT NULL;

DROP TRIGGER IF EXISTS set_categories_updated_at ON public.categories;
CREATE TRIGGER set_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 2. public.profiles: add updated_at, backfill from created_at, enforce NOT NULL + trigger
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS updated_at timestamptz;
UPDATE public.profiles SET updated_at = created_at WHERE updated_at IS NULL;
ALTER TABLE public.profiles
  ALTER COLUMN updated_at SET DEFAULT now(),
  ALTER COLUMN updated_at SET NOT NULL;

DROP TRIGGER IF EXISTS set_profiles_updated_at ON public.profiles;
CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 3. B-tree indexes for Latest (DESC) and Oldest (ASC) sorting
CREATE INDEX IF NOT EXISTS products_active_updated_at_idx
  ON public.products (updated_at DESC, id DESC) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS products_active_created_at_idx
  ON public.products (created_at DESC, id DESC) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS products_archived_deleted_at_idx
  ON public.products (deleted_at DESC, id DESC) WHERE deleted_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS stock_movements_created_id_idx
  ON public.stock_movements (created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS categories_updated_at_idx
  ON public.categories (updated_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS profiles_updated_at_idx
  ON public.profiles (updated_at DESC, id DESC);

-- 4. Sync system_meta schema_version
INSERT INTO public.system_meta (key, value, created_at, updated_at)
VALUES ('schema_version', '20261230000000', now(), now())
ON CONFLICT (key) DO UPDATE
  SET value = EXCLUDED.value,
      updated_at = now();
