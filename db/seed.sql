-- =====================================================================
--  Starting data for Srour Mobile. Run after schema.sql (npm run db:setup).
--
--  Demo accounts (change or delete them before showing the site to real users):
--    admin     admin@srourmobile.com     password: Admin123!
--    customer  customer@example.com      password: Customer123!
-- =====================================================================

USE mobile_store;

INSERT INTO users (user_id, full_name, email, password_hash, phone, role) VALUES
(1, 'Hassan Srour', 'admin@srourmobile.com',
    '$2b$10$.AfTHZWBnWKKKB5eA6Ok7OfcM2jTrWxwzglKlnPf/aB3WhFxNUI4e', '+961 78 805 468', 'admin'),
(2, 'Lina Haddad',  'customer@example.com',
    '$2b$10$rnc6YPzMrFTCa5e/oYHNGOB5M.S7s3C4brQZ.YlSRzxg5B/HZx1hq', '+961 70 123 456', 'customer');

INSERT INTO categories (category_id, name) VALUES
(1, 'iPhone'),
(2, 'iPad'),
(3, 'Accessories');

-- The description holds one spec per line; the product page turns each line into a bullet.
INSERT INTO products
    (product_id, category_id, name, brand, description, price, stock_quantity, low_stock_threshold, image_url) VALUES
(1, 1, 'iPhone 17 Pro Max', 'Apple',
 '6.9" 1320x2868 pixels\n48MP camera\n12GB RAM\n4832mAh battery\nApple A19 Pro (3 nm)\n1-120Hz ProMotion adaptive refresh rate\nTitanium Grade 6 frame\nCeramic Shield X glass\nIP68 dust and water resistance\nColors: Cosmic Orange, Deep Blue, Silver\nStorage: 256GB, 512GB, 1TB',
 1580.00, 12, 5, '/images/phones/17pro-max-out.jpg'),
(2, 1, 'iPhone 17 Pro', 'Apple',
 '6.3" ProMotion OLED display\n48MP camera system\nApple A19 Pro (3 nm)\nAluminum unibody frame\nCeramic Shield glass\nIP68 dust and water resistance\nColors: Cosmic Orange, Deep Blue, Silver\nStorage: 256GB, 512GB',
 1600.00, 9, 5, '/images/phones/17pro-out.jpg'),
(3, 1, 'iPhone 17', 'Apple',
 '6.3" Super Retina XDR display\n48MP Fusion camera\nApple A19 chip\nCeramic Shield 2 glass\nIP68 dust and water resistance\nColors: Lavender, Mist Blue, Sage, White\nStorage: 256GB, 512GB',
 1030.00, 20, 5, '/images/phones/17-out.jpg'),
(4, 1, 'iPhone 17 Air', 'Apple',
 '6.5" Super Retina XDR display\nUltra-thin titanium design\n48MP Fusion camera\nApple A19 Pro chip\nColors: Space Black, Light Gold, Sky Blue, Cloud White\nStorage: 256GB, 512GB',
 900.00, 4, 5, '/images/phones/Air-out.jpg'),
(5, 2, 'iPad Pro M4', 'Apple',
 '13" Ultra Retina XDR OLED touchscreen\n2752 x 2064 resolution (264 ppi)\nApple M4 9-core CPU\n10-core GPU | 16-core Neural Engine\n256GB storage | 8GB RAM\nWi-Fi 6E (802.11ax) | Bluetooth 5.3\nFront and rear 12MP Ultra Wide cameras\n40 Gb/s Thunderbolt connectivity\nSupports Apple Pencil Pro',
 1180.00, 7, 3, '/images/tablets/ipad-out.jpg'),
(6, 2, 'iPad M3 11 Inches', 'Apple',
 '11" Liquid Retina display\nApple M3 chip\n128GB or 256GB storage\nWi-Fi 6E | Bluetooth 5.3\n12MP front and rear cameras\nUSB-C connector',
 550.00, 15, 3, '/images/tablets/ipad11-out.jpg'),
(7, 3, '20W USB-C Power Charger', 'Apple',
 '20W fast charging\nUSB-C port\nCompact and lightweight\n6-month warranty',
 35.00, 40, 10, '/images/accessories/adapter-out.jpg'),
(8, 3, '240W USB-C Cable', 'Apple',
 '240W fast charging and data cable\nUSB-C to USB-C\nBraided and durable\n6-month warranty',
 40.00, 8, 10, '/images/accessories/cable-out.jpg'),
(9, 3, 'Pencil Pro', 'Apple',
 'Squeeze, barrel roll and haptic feedback\nHover and precision drawing\nCompatible with iPad Pro M4 and iPad Air\n6-month warranty',
 130.00, 18, 5, '/images/accessories/pencil-out.jpg');

-- Opening stock is logged as restock movements, like every other stock change.
INSERT INTO stock_movements (product_id, user_id, quantity_change, reason, note) VALUES
(1, 1, 14, 'restock', 'Opening stock'),
(2, 1, 10, 'restock', 'Opening stock'),
(3, 1, 20, 'restock', 'Opening stock'),
(4, 1, 5,  'restock', 'Opening stock'),
(5, 1, 7,  'restock', 'Opening stock'),
(6, 1, 15, 'restock', 'Opening stock'),
(7, 1, 40, 'restock', 'Opening stock'),
(8, 1, 10, 'restock', 'Opening stock'),
(9, 1, 20, 'restock', 'Opening stock');

-- One finished demo order for the customer, so the order pages are not empty.
-- She bought 2 x iPhone 17 Pro Max, 1 x iPhone 17 Pro, 1 x iPhone 17 Air, 2 x 240W cable and
-- 2 x Pencil Pro. The stock_quantity values in the products insert above already have these
-- sales taken out (14-2=12, 10-1=9, 5-1=4, 10-2=8, 20-2=18), and the sale movements below log them.
INSERT INTO orders (order_id, user_id, order_date, status, total_amount, shipping_address) VALUES
(1, 2, '2026-11-10 14:20:00', 'delivered', 6000.00,
   'Lina Haddad, Hamra Street, Building 12, Beirut, Lebanon');

INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES
(1, 1, 2, 1580.00),
(1, 2, 1, 1600.00),
(1, 4, 1,  900.00),
(1, 8, 2,   40.00),
(1, 9, 2,  130.00);

INSERT INTO payments (order_id, amount, method, status, paid_at) VALUES
(1, 6000.00, 'card', 'completed', '2026-11-10 14:21:00');

INSERT INTO stock_movements (product_id, user_id, order_id, quantity_change, reason, note, created_at) VALUES
(1, NULL, 1, -2, 'sale', NULL, '2026-11-10 14:20:00'),
(2, NULL, 1, -1, 'sale', NULL, '2026-11-10 14:20:00'),
(4, NULL, 1, -1, 'sale', NULL, '2026-11-10 14:20:00'),
(8, NULL, 1, -2, 'sale', NULL, '2026-11-10 14:20:00'),
(9, NULL, 1, -2, 'sale', NULL, '2026-11-10 14:20:00');

-- One repair request in progress, with two updates from the admin.
INSERT INTO repair_requests
    (repair_id, user_id, device_type, brand, model, issue_description, status, estimated_cost, created_at) VALUES
(1, 2, 'phone', 'Apple', 'iPhone 14', 'The screen is cracked and the touch stops responding in the top corner.',
 'in_repair', 120.00, '2026-11-16 10:05:00');

INSERT INTO repair_updates (repair_id, updated_by, status, note, updated_at) VALUES
(1, 1, 'diagnosing', 'Device received. We are checking the display and the battery.', '2026-11-16 15:30:00'),
(1, 1, 'in_repair',  'Display replacement approved. Estimated cost 120 USD. Repair started.', '2026-11-17 09:45:00');
