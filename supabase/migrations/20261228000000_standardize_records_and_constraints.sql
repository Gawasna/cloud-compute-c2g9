-- Migration: 20261228000000_standardize_records_and_constraints.sql
-- Description: Standardize SKUs to opaque 8-digit numeric identifiers, align R2 opaque media URLs,
--              clean bilingual product names & movement notes, remove pure-slop archived rows,
--              consolidate duplicate unit 'Chiếc' -> 'Cái', sync system_meta, and enforce hardening constraints/triggers.

-- 1. Idempotent preparation (safe on both fresh and live databases)
DROP TRIGGER IF EXISTS stock_movements_append_only ON public.stock_movements;
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_sku_key;
DROP INDEX IF EXISTS public.products_sku_active_uidx;
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_sku_format_check;
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_name_clean_check;
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_name_en_clean_check;
ALTER TABLE public.categories DROP CONSTRAINT IF EXISTS categories_name_clean_check;
ALTER TABLE public.units DROP CONSTRAINT IF EXISTS units_name_symbol_clean_check;

-- 2. Remove pure-slop soft-deleted products (0 stock, 0 movements, no image)
DELETE FROM public.products
WHERE id IN (
  'e9a5dc50-b239-4ce5-9504-0bd9f9214d60',
  'e4dcc728-f459-47dd-9a75-b84a249e0c73'
)
AND deleted_at IS NOT NULL
AND NOT EXISTS (
  SELECT 1 FROM public.stock_movements sm WHERE sm.product_id = products.id
);

-- 3. Consolidate duplicate unit 'Chiếc' -> 'Cái'
DO $$
DECLARE
  v_cai_id uuid;
  v_chiec_id uuid;
BEGIN
  SELECT id INTO v_cai_id FROM public.units WHERE name = 'Cái' LIMIT 1;
  SELECT id INTO v_chiec_id FROM public.units WHERE name = 'Chiếc' LIMIT 1;
  IF v_cai_id IS NOT NULL AND v_chiec_id IS NOT NULL THEN
    UPDATE public.products SET unit_id = v_cai_id WHERE unit_id = v_chiec_id;
    DELETE FROM public.units
    WHERE id = v_chiec_id
      AND NOT EXISTS (SELECT 1 FROM public.products p WHERE p.unit_id = v_chiec_id);
  END IF;
END $$;

-- 4. Standardize active products (opaque 8-digit SKU, clean VI/EN names, category fix, opaque R2 URL)
UPDATE public.products p
SET
  sku = t.sku,
  name = t.name,
  name_en = t.name_en,
  category_id = COALESCE(t.category_id, p.category_id),
  image_url = COALESCE(t.image_url, p.image_url),
  updated_at = now()
FROM (
VALUES
  ('07f562e2-ea75-48b3-bf25-cd65289079e4'::uuid, '48291604', 'Balo laptop 15.6 inch', '15.6-inch Laptop Backpack', NULL::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392477968_65675439.webp'),
  ('90c5790f-fc91-4c75-b137-8a8782e6006c'::uuid, '73915284', 'Túi chống sốc laptop', 'Padded Laptop Sleeve', NULL::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392478664_264ca631.webp'),
  ('142ffd8e-b993-4561-a39c-db8dc17e56bd'::uuid, '61508429', 'Cáp sạc USB-C 1m', '1m USB-C Charging Cable', NULL::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392479547_5fdc9652.webp'),
  ('1982a18f-c9a6-4b5d-ae21-a401fac1daf8'::uuid, '29471835', 'Sạc dự phòng 10,000mAh', '10,000mAh Power Bank', NULL::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392480260_59914041.webp'),
  ('e109bb68-4605-4fa9-afa6-e2af90018b0d'::uuid, '85304172', 'Áo sơ mi nam trắng', 'Men''s White Dress Shirt', NULL::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392481101_d61219e8.webp'),
  ('e7946c8e-9df9-4d5d-8dd7-a6ffba9d0156'::uuid, '34729518', 'Áo thun cotton unisex', 'Unisex Cotton T-Shirt', NULL::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392482518_98b1620b.webp'),
  ('831c53a3-8d2e-45f2-9fce-08ee47e9d997'::uuid, '91642083', 'Quần jeans nữ dáng suông', 'Women''s Straight-Leg Jeans', NULL::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392483620_98c0e22f.webp'),
  ('87dcab7c-4307-4526-9844-a635b8402b32'::uuid, '52817394', 'Áo khoác gió thể thao', 'Sports Windbreaker Jacket', NULL::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392484294_0956ba56.webp'),
  ('76608344-8e8b-42d5-86a5-a6a4dc9f601d'::uuid, '17493625', 'Váy xếp ly nữ', 'Women''s Pleated Skirt', NULL::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392484964_5245ee71.webp'),
  ('dc496a0d-ba0d-481b-9a0d-eb25a6d0aefa'::uuid, '64182937', 'Chuột không dây Logitech G304', 'Logitech G304 Wireless Mouse', NULL::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392485722_c0853512.webp'),
  ('0b967ac8-b5d7-4e5d-bd31-cfb6c7d390af'::uuid, '39527184', 'Bàn phím cơ Keychron K2', 'Keychron K2 Mechanical Keyboard', NULL::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392486314_412f1f43.webp'),
  ('f611e8d7-d4f5-44b0-b5c9-874828d27d8b'::uuid, '82741059', 'Tai nghe Sony WH-CH520', 'Sony WH-CH520 Headphones', NULL::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392486979_1f818326.webp'),
  ('9897087a-b313-4e93-8b73-d117a114b98b'::uuid, '50938416', 'Màn hình Dell 24 inch', 'Dell 24-inch Monitor', NULL::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392487724_35fac7be.webp'),
  ('571d14bd-27aa-4ee6-9323-db31e0cd1447'::uuid, '76319542', 'Ổ cứng SSD Samsung 1TB', 'Samsung 1TB SSD', NULL::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392488360_fc3d5658.webp'),
  ('6813995b-035e-4aa2-89e0-5ca52112cb07'::uuid, '21854693', 'Webcam Logitech C270', 'Logitech C270 Webcam', NULL::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392489114_f879249a.webp'),
  ('5d9c4568-b59c-4a1f-9c76-6b06a11eefb6'::uuid, '94206817', 'Loa Bluetooth JBL Go', 'JBL Go Bluetooth Speaker', NULL::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392489727_9e99a848.webp'),
  ('4734ded9-0aea-4009-a45f-2e3d020ce359'::uuid, '43691285', 'Hub USB-C 6 trong 1', '6-in-1 USB-C Hub', NULL::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392490370_3846db80.webp'),
  ('6b012b12-ad7e-4705-b96b-bd23154c815e'::uuid, '58147293', 'Điện thoại iPhone 16 Pro', 'iPhone 16 Pro', 'a77bd031-5e20-4c0c-8428-de9a0ad68465'::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392463881_4c2775ed.webp'),
  ('0967d5b2-f325-49c7-9b93-498d1a6eac31'::uuid, '31948572', 'Ấm siêu tốc 1.8L', '1.8L Electric Kettle', NULL::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392491064_7cd6b322.webp'),
  ('ba8a4b69-3b31-4c8e-b879-3903dcf3cfac'::uuid, '67420918', 'Nồi cơm điện 1.8L', '1.8L Rice Cooker', NULL::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392491679_78a432ed.webp'),
  ('c171e76a-6b9d-40ca-9b9d-66484137bd0b'::uuid, '84053729', 'Bình giữ nhiệt inox 500ml', '500ml Stainless Steel Insulated Bottle', NULL::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392492321_e8a43772.webp'),
  ('fd4c1e30-ccee-4600-bced-9c028c84deb9'::uuid, '19264835', 'Đèn bàn LED chống cận', 'Eye-Care LED Desk Lamp', NULL::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392493053_780c576a.webp'),
  ('abd2b23f-799b-476f-8570-a596b87e3ab9'::uuid, '75831492', 'Máy xay sinh tố mini', 'Mini Blender', NULL::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392493675_c49b643e.webp'),
  ('8537c109-edd8-4ff1-b74e-57c4cb8107dd'::uuid, '42095618', 'Router Wi-Fi TP-Link AX1800', 'TP-Link AX1800 Wi-Fi Router', NULL::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392494308_7a521f02.webp'),
  ('a6408ca5-bd6c-402a-aaf3-8872bd8e715e'::uuid, '96518342', 'Switch mạng 8 cổng Gigabit', '8-Port Gigabit Network Switch', NULL::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392494892_11ca8a76.webp'),
  ('2614de12-9185-4cce-b94b-2ac4018c6cd7'::uuid, '28374915', 'Cáp mạng Cat6 3m', '3m Cat6 Ethernet Cable', NULL::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392495463_6bf3e4bd.webp'),
  ('4e76811d-de6f-44f6-b6db-4a56bef43626'::uuid, '53719284', 'Sổ tay A5 200 trang', '200-Page A5 Notebook', NULL::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392496051_62b8c966.webp'),
  ('6a34d7f2-c267-4720-bea8-36e0ca025ee3'::uuid, '81462039', 'Giấy in A4 80gsm', '80gsm A4 Printing Paper', NULL::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392496902_1f36a126.webp'),
  ('ac3a75df-a333-4d09-bd64-8115843c225d'::uuid, '36928541', 'Bút bi Thiên Long mực xanh', 'Thien Long Blue Ballpoint Pen Box', NULL::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392497561_1f155659.webp'),
  ('59c7a927-ab8d-4f18-922e-ba3cd7f44586'::uuid, '69284175', 'Bút highlight 6 màu', '6-Color Highlighter Set', NULL::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392498151_433b7c8e.webp'),
  ('4454bee2-f23e-4822-bd55-b5047830d8dc'::uuid, '14852963', 'Kẹp tài liệu A4', 'A4 Document Clip', NULL::uuid, 'https://cc-media-worker.hunglepy05.workers.dev/media/products/1798392498756_d288cd95.webp')
) AS t(id, sku, name, name_en, category_id, image_url)
WHERE p.id = t.id;

-- 5. Standardize existing stock movement notes before enabling append-only trigger
UPDATE public.stock_movements m
SET note = t.note
FROM (
VALUES
  ('077ef876-2b0e-45ab-9af0-ca4315693b91'::uuid, 'Nhập bổ sung hàng tồn kho dưới định mức'),
  ('bacace56-8e48-4dcd-8440-bb532d1480cf'::uuid, 'Xuất kho giao đơn hàng khách lẻ'),
  ('a0ba6553-eb54-4abc-8a4e-774fde49cc1d'::uuid, 'Nhập bổ sung hàng sắp hết tồn kho'),
  ('b23b5910-bec0-4fe6-835f-f15cd0dd3368'::uuid, 'Nhập bổ sung hàng tồn kho thấp'),
  ('f77437e9-e758-4390-a8dd-c08133662707'::uuid, 'Xuất kho giao khách hàng'),
  ('21342a16-7fd0-428e-8361-94326f3a0f8b'::uuid, 'Nhập kho lô đầu tiên'),
  ('910c4156-bb95-48e1-8fef-b1a493dad405'::uuid, 'Nhập bổ sung tồn kho')
) AS t(id, note)
WHERE m.id = t.id;

-- 6. Sync system_meta
INSERT INTO public.system_meta (key, value, created_at, updated_at)
VALUES
  ('schema_version', '20261228000000', now(), now()),
  ('environment', 'production', now(), now()),
  ('app_name', 'cloudstock', now(), now()),
  ('sku_format', 'opaque_8_digit', now(), now())
ON CONFLICT (key) DO UPDATE
  SET value = EXCLUDED.value,
      updated_at = now();

-- 7. Enforce hardening indexes, data-quality CHECK constraints, and triggers
CREATE UNIQUE INDEX IF NOT EXISTS products_sku_active_uidx
  ON public.products (sku) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS products_name_lower_idx
  ON public.products (lower(name));

ALTER TABLE public.products
  ADD CONSTRAINT products_sku_format_check
    CHECK (sku ~ '^[1-9][0-9]{7}$'),
  ADD CONSTRAINT products_name_clean_check
    CHECK (btrim(name) <> '' AND name = btrim(name)),
  ADD CONSTRAINT products_name_en_clean_check
    CHECK (name_en IS NULL OR (btrim(name_en) <> '' AND name_en = btrim(name_en)));

ALTER TABLE public.categories
  ADD CONSTRAINT categories_name_clean_check
    CHECK (btrim(name) <> '' AND name = btrim(name));

ALTER TABLE public.units
  ADD CONSTRAINT units_name_symbol_clean_check
    CHECK (btrim(name) <> '' AND name = btrim(name) AND btrim(symbol) <> '' AND symbol = btrim(symbol));

DROP TRIGGER IF EXISTS set_products_updated_at ON public.products;
CREATE TRIGGER set_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE FUNCTION public.forbid_stock_movement_mutation()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'stock_movements is append-only (% not allowed)', tg_op USING errcode = '42501';
END;
$$;

CREATE TRIGGER stock_movements_append_only
  BEFORE UPDATE OR DELETE ON public.stock_movements
  FOR EACH ROW EXECUTE FUNCTION public.forbid_stock_movement_mutation();
