-- ============================================================================
-- Sample seed data for local development / demos.
-- Run AFTER all migrations. Does not include an admin user — create one with
-- `npm run create-admin` (see scripts/createAdmin.ts) so the password is
-- hashed correctly rather than hardcoded here.
-- ============================================================================

insert into categories (id, slug, title) values
  ('11111111-1111-1111-1111-111111111111', 'tees', 'Tees'),
  ('22222222-2222-2222-2222-222222222222', 'sweats', 'Sweats & Fleece'),
  ('33333333-3333-3333-3333-333333333333', 'outerwear', 'Outerwear');

insert into collections (id, slug, title, description, is_active, sort_order) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'origins', 'Origins', 'The Origins collection — where it all began.', true, 1);

insert into collection_sections (id, collection_id, title, sort_order) values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Origins Tees', 1),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Origins Sweats', 2);

insert into products (id, title, slug, description, brand, base_price, category_id, status, tags, featured_rank) values
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'Origins Box Logo Tee', 'origins-box-logo-tee',
   'A heavyweight cotton tee featuring the Origins box logo across the chest.',
   'Origins', 58.00, '11111111-1111-1111-1111-111111111111', 'active', array['tee','logo','bestseller'], 1),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'Origins Crewneck Sweatshirt', 'origins-crewneck-sweatshirt',
   'Midweight fleece crewneck with an embroidered Origins wordmark.',
   'Origins', 128.00, '22222222-2222-2222-2222-222222222222', 'active', array['sweatshirt','fleece'], 2);

insert into product_collections (product_id, collection_id, section_id) values
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cccccccc-cccc-cccc-cccc-cccccccccccc');

insert into product_variants (product_id, sku, size, color, stock_quantity, image_urls) values
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'OBLT-BLK-S', 'S', 'Black', 25, array['https://picsum.photos/seed/oblt-blk-s/800/1000']),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'OBLT-BLK-M', 'M', 'Black', 40, array['https://picsum.photos/seed/oblt-blk-m/800/1000']),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'OBLT-BLK-L', 'L', 'Black', 30, array['https://picsum.photos/seed/oblt-blk-l/800/1000']),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'OBLT-WHT-M', 'M', 'White', 0, array['https://picsum.photos/seed/oblt-wht-m/800/1000']),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'OCS-GRY-M', 'M', 'Grey', 15, array['https://picsum.photos/seed/ocs-gry-m/800/1000']),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'OCS-GRY-L', 'L', 'Grey', 12, array['https://picsum.photos/seed/ocs-gry-l/800/1000']);

-- ============================================================================
-- Women / Men / Kids demo catalog expansion.
-- Existing rows above are untouched. New IDs use fresh repeated-hex-digit
-- blocks (4/5/6/7/8/9) that don't collide with the 1/2/3/a/b/c/d/e blocks
-- already used above.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- CATEGORIES — three departments, each with Tops/Bottoms/Outerwear children
-- ---------------------------------------------------------------------------
insert into categories (id, slug, title, parent_id) values
  ('44444444-4444-4444-4444-444444444401', 'women', 'Women', null),
  ('44444444-4444-4444-4444-444444444402', 'women-tops', 'Women''s Tops', '44444444-4444-4444-4444-444444444401'),
  ('44444444-4444-4444-4444-444444444403', 'women-bottoms', 'Women''s Bottoms', '44444444-4444-4444-4444-444444444401'),
  ('44444444-4444-4444-4444-444444444404', 'women-outerwear', 'Women''s Outerwear', '44444444-4444-4444-4444-444444444401'),
  ('55555555-5555-5555-5555-555555555501', 'men', 'Men', null),
  ('55555555-5555-5555-5555-555555555502', 'men-tops', 'Men''s Tops', '55555555-5555-5555-5555-555555555501'),
  ('55555555-5555-5555-5555-555555555503', 'men-bottoms', 'Men''s Bottoms', '55555555-5555-5555-5555-555555555501'),
  ('55555555-5555-5555-5555-555555555504', 'men-outerwear', 'Men''s Outerwear', '55555555-5555-5555-5555-555555555501'),
  ('66666666-6666-6666-6666-666666666601', 'kids', 'Kids', null),
  ('66666666-6666-6666-6666-666666666602', 'kids-tops', 'Kids'' Tops', '66666666-6666-6666-6666-666666666601'),
  ('66666666-6666-6666-6666-666666666603', 'kids-bottoms', 'Kids'' Bottoms', '66666666-6666-6666-6666-666666666601'),
  ('66666666-6666-6666-6666-666666666604', 'kids-outerwear', 'Kids'' Outerwear', '66666666-6666-6666-6666-666666666601');

-- ---------------------------------------------------------------------------
-- COLLECTIONS — 'men' and 'kids' match the nav links already hardcoded in
-- components/layout/Header.tsx (PRIMARY_LINKS), so no frontend change is
-- needed for /collections/men and /collections/kids to start working.
-- Women continues to use the existing 'origins' collection (its nav link
-- already points to /collections/origins) — new Women's products are added
-- to that collection below rather than creating a redundant duplicate.
-- ---------------------------------------------------------------------------
insert into collections (id, slug, title, description, hero_image_url, is_active, sort_order) values
  ('77777777-7777-7777-7777-777777777701', 'men', 'Men', 'Origins menswear — essentials built for everyday wear.', 'https://picsum.photos/seed/origins-men-hero/1600/900', true, 2),
  ('77777777-7777-7777-7777-777777777702', 'kids', 'Kids', 'Origins for kids — durable staples, sized down.', 'https://picsum.photos/seed/origins-kids-hero/1600/900', true, 3);

insert into collection_sections (id, collection_id, title, sort_order) values
  ('88888888-8888-8888-8888-888888888801', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Origins New Arrivals', 3),
  ('88888888-8888-8888-8888-888888888802', '77777777-7777-7777-7777-777777777701', 'Men Tees & Fleece', 1),
  ('88888888-8888-8888-8888-888888888803', '77777777-7777-7777-7777-777777777701', 'Men Outerwear & Bottoms', 2),
  ('88888888-8888-8888-8888-888888888804', '77777777-7777-7777-7777-777777777702', 'Kids Essentials', 1);

-- ---------------------------------------------------------------------------
-- PRODUCTS — 4 Women's, 5 Men's, 4 Kids'. All 'active' so they're visible
-- on the storefront immediately. featured_rank continues the existing
-- sequence (1, 2 already used) so GET /products?sort=featured returns a
-- realistic cross-department mix for the homepage's perPage=8 grid.
-- ---------------------------------------------------------------------------
insert into products (id, title, slug, description, brand, base_price, category_id, status, tags, featured_rank) values
  ('99999999-9999-9999-9999-999999999901', 'Origins Cropped Hoodie', 'origins-cropped-hoodie',
   'A cropped fleece hoodie with a relaxed shoulder and ribbed hem.', 'Origins', 98.00,
   '44444444-4444-4444-4444-444444444402', 'active', array['hoodie','fleece','women'], 3),
  ('99999999-9999-9999-9999-999999999902', 'Origins Wide-Leg Trouser', 'origins-wide-leg-trouser',
   'Sand-toned wide-leg trouser in a soft brushed twill.', 'Origins', 118.00,
   '44444444-4444-4444-4444-444444444403', 'active', array['trouser','women'], null),
  ('99999999-9999-9999-9999-999999999903', 'Origins Bomber Jacket', 'origins-bomber-jacket',
   'Olive bomber jacket with ribbed collar and cuffs.', 'Origins', 210.00,
   '44444444-4444-4444-4444-444444444404', 'active', array['jacket','outerwear','women'], 5),
  ('99999999-9999-9999-9999-999999999904', 'Origins Ribbed Tank', 'origins-ribbed-tank',
   'Fitted ribbed tank in a midweight cotton blend.', 'Origins', 48.00,
   '44444444-4444-4444-4444-444444444402', 'active', array['tank','women'], null),

  ('99999999-9999-9999-9999-999999999905', 'Origins Heavyweight Tee', 'origins-heavyweight-tee',
   'A boxy heavyweight tee in 100% combed cotton.', 'Origins', 52.00,
   '55555555-5555-5555-5555-555555555502', 'active', array['tee','men'], 4),
  ('99999999-9999-9999-9999-999999999906', 'Origins Track Pant', 'origins-track-pant',
   'Tapered track pant with side stripe detail.', 'Origins', 88.00,
   '55555555-5555-5555-5555-555555555503', 'active', array['pant','men'], null),
  ('99999999-9999-9999-9999-999999999907', 'Origins Coach Jacket', 'origins-coach-jacket',
   'Navy coach jacket with snap closure and packable hood.', 'Origins', 175.00,
   '55555555-5555-5555-5555-555555555504', 'active', array['jacket','outerwear','men'], 6),
  ('99999999-9999-9999-9999-999999999908', 'Origins Fleece Half-Zip', 'origins-fleece-half-zip',
   'Midweight fleece half-zip pullover in heather grey.', 'Origins', 118.00,
   '55555555-5555-5555-5555-555555555502', 'active', array['fleece','men'], null),
  ('99999999-9999-9999-9999-999999999909', 'Origins Cargo Short', 'origins-cargo-short',
   'Relaxed cargo short in washed khaki twill.', 'Origins', 68.00,
   '55555555-5555-5555-5555-555555555503', 'active', array['short','men'], null),

  ('99999999-9999-9999-9999-999999999910', 'Origins Kids Logo Tee', 'origins-kids-logo-tee',
   'Soft cotton tee with the Origins logo, sized for kids.', 'Origins', 32.00,
   '66666666-6666-6666-6666-666666666602', 'active', array['tee','kids'], 7),
  ('99999999-9999-9999-9999-999999999911', 'Origins Kids Jogger', 'origins-kids-jogger',
   'Elastic-waist jogger in brushed fleece, built to move.', 'Origins', 42.00,
   '66666666-6666-6666-6666-666666666603', 'active', array['jogger','kids'], null),
  ('99999999-9999-9999-9999-999999999912', 'Origins Kids Hoodie', 'origins-kids-hoodie',
   'Navy pullover hoodie with kangaroo pocket.', 'Origins', 58.00,
   '66666666-6666-6666-6666-666666666602', 'active', array['hoodie','kids'], 8),
  ('99999999-9999-9999-9999-999999999913', 'Origins Kids Puffer Vest', 'origins-kids-puffer-vest',
   'Lightweight insulated puffer vest in red.', 'Origins', 64.00,
   '66666666-6666-6666-6666-666666666604', 'active', array['vest','outerwear','kids'], null);

-- ---------------------------------------------------------------------------
-- PRODUCT <-> COLLECTION LINKS — required for products to appear on their
-- collection detail page (GET /collections/:slug/products).
-- ---------------------------------------------------------------------------
insert into product_collections (product_id, collection_id, section_id) values
  ('99999999-9999-9999-9999-999999999901', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '88888888-8888-8888-8888-888888888801'),
  ('99999999-9999-9999-9999-999999999902', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '88888888-8888-8888-8888-888888888801'),
  ('99999999-9999-9999-9999-999999999903', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '88888888-8888-8888-8888-888888888801'),
  ('99999999-9999-9999-9999-999999999904', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '88888888-8888-8888-8888-888888888801'),

  ('99999999-9999-9999-9999-999999999905', '77777777-7777-7777-7777-777777777701', '88888888-8888-8888-8888-888888888802'),
  ('99999999-9999-9999-9999-999999999906', '77777777-7777-7777-7777-777777777701', '88888888-8888-8888-8888-888888888803'),
  ('99999999-9999-9999-9999-999999999907', '77777777-7777-7777-7777-777777777701', '88888888-8888-8888-8888-888888888803'),
  ('99999999-9999-9999-9999-999999999908', '77777777-7777-7777-7777-777777777701', '88888888-8888-8888-8888-888888888802'),
  ('99999999-9999-9999-9999-999999999909', '77777777-7777-7777-7777-777777777701', '88888888-8888-8888-8888-888888888803'),

  ('99999999-9999-9999-9999-999999999910', '77777777-7777-7777-7777-777777777702', '88888888-8888-8888-8888-888888888804'),
  ('99999999-9999-9999-9999-999999999911', '77777777-7777-7777-7777-777777777702', '88888888-8888-8888-8888-888888888804'),
  ('99999999-9999-9999-9999-999999999912', '77777777-7777-7777-7777-777777777702', '88888888-8888-8888-8888-888888888804'),
  ('99999999-9999-9999-9999-999999999913', '77777777-7777-7777-7777-777777777702', '88888888-8888-8888-8888-888888888804');

-- ---------------------------------------------------------------------------
-- VARIANTS — sizes/colors/stock per product. image_urls follow the exact
-- same picsum.photos convention already used above (reliable, publicly
-- accessible, deterministic per seed string).
-- ---------------------------------------------------------------------------
insert into product_variants (product_id, sku, size, color, stock_quantity, image_urls) values
  -- Origins Cropped Hoodie
  ('99999999-9999-9999-9999-999999999901', 'OCH-BLK-S', 'S', 'Black', 20, array['https://picsum.photos/seed/och-blk-s/800/1000']),
  ('99999999-9999-9999-9999-999999999901', 'OCH-BLK-M', 'M', 'Black', 28, array['https://picsum.photos/seed/och-blk-m/800/1000']),
  ('99999999-9999-9999-9999-999999999901', 'OCH-BLK-L', 'L', 'Black', 14, array['https://picsum.photos/seed/och-blk-l/800/1000']),
  -- Origins Wide-Leg Trouser
  ('99999999-9999-9999-9999-999999999902', 'OWLT-SND-XS', 'XS', 'Sand', 10, array['https://picsum.photos/seed/owlt-snd-xs/800/1000']),
  ('99999999-9999-9999-9999-999999999902', 'OWLT-SND-S', 'S', 'Sand', 18, array['https://picsum.photos/seed/owlt-snd-s/800/1000']),
  ('99999999-9999-9999-9999-999999999902', 'OWLT-SND-M', 'M', 'Sand', 16, array['https://picsum.photos/seed/owlt-snd-m/800/1000']),
  -- Origins Bomber Jacket
  ('99999999-9999-9999-9999-999999999903', 'OBJ-OLV-S', 'S', 'Olive', 9, array['https://picsum.photos/seed/obj-olv-s/800/1000']),
  ('99999999-9999-9999-9999-999999999903', 'OBJ-OLV-M', 'M', 'Olive', 13, array['https://picsum.photos/seed/obj-olv-m/800/1000']),
  ('99999999-9999-9999-9999-999999999903', 'OBJ-OLV-L', 'L', 'Olive', 7, array['https://picsum.photos/seed/obj-olv-l/800/1000']),
  -- Origins Ribbed Tank
  ('99999999-9999-9999-9999-999999999904', 'ORT-WHT-XS', 'XS', 'White', 22, array['https://picsum.photos/seed/ort-wht-xs/800/1000']),
  ('99999999-9999-9999-9999-999999999904', 'ORT-WHT-S', 'S', 'White', 25, array['https://picsum.photos/seed/ort-wht-s/800/1000']),
  ('99999999-9999-9999-9999-999999999904', 'ORT-BLK-S', 'S', 'Black', 20, array['https://picsum.photos/seed/ort-blk-s/800/1000']),

  -- Origins Heavyweight Tee
  ('99999999-9999-9999-9999-999999999905', 'OHT-BLK-S', 'S', 'Black', 30, array['https://picsum.photos/seed/oht-blk-s/800/1000']),
  ('99999999-9999-9999-9999-999999999905', 'OHT-BLK-M', 'M', 'Black', 45, array['https://picsum.photos/seed/oht-blk-m/800/1000']),
  ('99999999-9999-9999-9999-999999999905', 'OHT-BLK-L', 'L', 'Black', 38, array['https://picsum.photos/seed/oht-blk-l/800/1000']),
  ('99999999-9999-9999-9999-999999999905', 'OHT-BLK-XL', 'XL', 'Black', 20, array['https://picsum.photos/seed/oht-blk-xl/800/1000']),
  -- Origins Track Pant
  ('99999999-9999-9999-9999-999999999906', 'OTP-GRY-S', 'S', 'Grey', 16, array['https://picsum.photos/seed/otp-gry-s/800/1000']),
  ('99999999-9999-9999-9999-999999999906', 'OTP-GRY-M', 'M', 'Grey', 24, array['https://picsum.photos/seed/otp-gry-m/800/1000']),
  ('99999999-9999-9999-9999-999999999906', 'OTP-GRY-L', 'L', 'Grey', 12, array['https://picsum.photos/seed/otp-gry-l/800/1000']),
  -- Origins Coach Jacket
  ('99999999-9999-9999-9999-999999999907', 'OCJ-NVY-M', 'M', 'Navy', 11, array['https://picsum.photos/seed/ocj-nvy-m/800/1000']),
  ('99999999-9999-9999-9999-999999999907', 'OCJ-NVY-L', 'L', 'Navy', 14, array['https://picsum.photos/seed/ocj-nvy-l/800/1000']),
  ('99999999-9999-9999-9999-999999999907', 'OCJ-NVY-XL', 'XL', 'Navy', 6, array['https://picsum.photos/seed/ocj-nvy-xl/800/1000']),
  -- Origins Fleece Half-Zip
  ('99999999-9999-9999-9999-999999999908', 'OFHZ-GRY-S', 'S', 'Grey', 17, array['https://picsum.photos/seed/ofhz-gry-s/800/1000']),
  ('99999999-9999-9999-9999-999999999908', 'OFHZ-GRY-M', 'M', 'Grey', 21, array['https://picsum.photos/seed/ofhz-gry-m/800/1000']),
  ('99999999-9999-9999-9999-999999999908', 'OFHZ-GRY-L', 'L', 'Grey', 9, array['https://picsum.photos/seed/ofhz-gry-l/800/1000']),
  -- Origins Cargo Short
  ('99999999-9999-9999-9999-999999999909', 'OCS-KHK-M', 'M', 'Khaki', 19, array['https://picsum.photos/seed/ocs2-khk-m/800/1000']),
  ('99999999-9999-9999-9999-999999999909', 'OCS-KHK-L', 'L', 'Khaki', 15, array['https://picsum.photos/seed/ocs2-khk-l/800/1000']),
  ('99999999-9999-9999-9999-999999999909', 'OCS-KHK-XL', 'XL', 'Khaki', 8, array['https://picsum.photos/seed/ocs2-khk-xl/800/1000']),

  -- Origins Kids Logo Tee
  ('99999999-9999-9999-9999-999999999910', 'OKLT-WHT-4T', '4T', 'White', 20, array['https://picsum.photos/seed/oklt-wht-4t/800/1000']),
  ('99999999-9999-9999-9999-999999999910', 'OKLT-WHT-5T', '5T', 'White', 18, array['https://picsum.photos/seed/oklt-wht-5t/800/1000']),
  ('99999999-9999-9999-9999-999999999910', 'OKLT-WHT-6T', '6T', 'White', 15, array['https://picsum.photos/seed/oklt-wht-6t/800/1000']),
  -- Origins Kids Jogger
  ('99999999-9999-9999-9999-999999999911', 'OKJ-GRY-4T', '4T', 'Grey', 14, array['https://picsum.photos/seed/okj-gry-4t/800/1000']),
  ('99999999-9999-9999-9999-999999999911', 'OKJ-GRY-5T', '5T', 'Grey', 16, array['https://picsum.photos/seed/okj-gry-5t/800/1000']),
  ('99999999-9999-9999-9999-999999999911', 'OKJ-GRY-6T', '6T', 'Grey', 10, array['https://picsum.photos/seed/okj-gry-6t/800/1000']),
  -- Origins Kids Hoodie
  ('99999999-9999-9999-9999-999999999912', 'OKH-NVY-4T', '4T', 'Navy', 12, array['https://picsum.photos/seed/okh-nvy-4t/800/1000']),
  ('99999999-9999-9999-9999-999999999912', 'OKH-NVY-5T', '5T', 'Navy', 15, array['https://picsum.photos/seed/okh-nvy-5t/800/1000']),
  ('99999999-9999-9999-9999-999999999912', 'OKH-NVY-6T', '6T', 'Navy', 9, array['https://picsum.photos/seed/okh-nvy-6t/800/1000']),
  -- Origins Kids Puffer Vest
  ('99999999-9999-9999-9999-999999999913', 'OKPV-RED-4T', '4T', 'Red', 8, array['https://picsum.photos/seed/okpv-red-4t/800/1000']),
  ('99999999-9999-9999-9999-999999999913', 'OKPV-RED-5T', '5T', 'Red', 10, array['https://picsum.photos/seed/okpv-red-5t/800/1000']),
  ('99999999-9999-9999-9999-999999999913', 'OKPV-RED-6T', '6T', 'Red', 6, array['https://picsum.photos/seed/okpv-red-6t/800/1000']);
