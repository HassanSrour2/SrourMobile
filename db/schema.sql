-- =====================================================================
--  Srour Mobile (store + repair service)  -  MySQL 8 / MariaDB 10.5+ schema
--  Based on mobile_store_erd_final.png
--
--  Table names are plural (users, orders, ...) because USER and ORDER
--  are reserved words in SQL.
--
--  New since the API-only version: the `sessions` table at the bottom.
--  express-session + express-mysql-session keep one row there per
--  logged-in browser (the browser only holds a signed session id).
-- =====================================================================

DROP DATABASE IF EXISTS mobile_store;
CREATE DATABASE mobile_store CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE mobile_store;


-- ---------------------------------------------------------------------
-- USERS  (customers and admins)
-- ---------------------------------------------------------------------
CREATE TABLE users (
    user_id        INT AUTO_INCREMENT PRIMARY KEY,
    full_name      VARCHAR(100) NOT NULL,
    email          VARCHAR(150) NOT NULL UNIQUE,
    password_hash  VARCHAR(255) NOT NULL,             -- bcrypt hash, never the plain password
    phone          VARCHAR(20)  NOT NULL,
    role           ENUM('customer','admin') NOT NULL DEFAULT 'customer',
    created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;


-- ---------------------------------------------------------------------
-- CATALOG
-- ---------------------------------------------------------------------
CREATE TABLE categories (
    category_id  INT AUTO_INCREMENT PRIMARY KEY,
    name         VARCHAR(50) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE products (
    product_id           INT AUTO_INCREMENT PRIMARY KEY,
    category_id          INT NOT NULL,
    name                 VARCHAR(150) NOT NULL,
    brand                VARCHAR(50)  NOT NULL,
    description          TEXT,
    price                DECIMAL(10,2) NOT NULL,
    stock_quantity       INT NOT NULL DEFAULT 0,
    low_stock_threshold  INT NOT NULL DEFAULT 5,
    image_url            VARCHAR(255),

    CONSTRAINT chk_products_price     CHECK (price >= 0),
    CONSTRAINT chk_products_stock     CHECK (stock_quantity >= 0),
    CONSTRAINT chk_products_threshold CHECK (low_stock_threshold >= 0),

    -- a category can only be deleted when it has no products
    CONSTRAINT fk_products_category FOREIGN KEY (category_id)
        REFERENCES categories(category_id) ON DELETE RESTRICT
) ENGINE=InnoDB;


-- ---------------------------------------------------------------------
-- CART  (one cart per customer)
-- ---------------------------------------------------------------------
CREATE TABLE carts (
    cart_id     INT AUTO_INCREMENT PRIMARY KEY,
    user_id     INT NOT NULL UNIQUE,
    created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_carts_user FOREIGN KEY (user_id)
        REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE cart_items (
    cart_item_id  INT AUTO_INCREMENT PRIMARY KEY,
    cart_id       INT NOT NULL,
    product_id    INT NOT NULL,
    quantity      INT NOT NULL DEFAULT 1,

    CONSTRAINT chk_cart_items_qty CHECK (quantity > 0),
    -- adding the same product again should increase quantity, not add a second row
    CONSTRAINT uq_cart_items_product UNIQUE (cart_id, product_id),

    CONSTRAINT fk_cart_items_cart FOREIGN KEY (cart_id)
        REFERENCES carts(cart_id) ON DELETE CASCADE,
    CONSTRAINT fk_cart_items_product FOREIGN KEY (product_id)
        REFERENCES products(product_id) ON DELETE CASCADE
) ENGINE=InnoDB;


-- ---------------------------------------------------------------------
-- ORDERS
-- ---------------------------------------------------------------------
CREATE TABLE orders (
    order_id          INT AUTO_INCREMENT PRIMARY KEY,
    user_id           INT NOT NULL,
    order_date        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status            ENUM('pending','paid','processing','shipped','delivered','cancelled')
                      NOT NULL DEFAULT 'pending',
    total_amount      DECIMAL(10,2) NOT NULL,
    shipping_address  TEXT NOT NULL,

    CONSTRAINT chk_orders_total CHECK (total_amount >= 0),

    CONSTRAINT fk_orders_user FOREIGN KEY (user_id)
        REFERENCES users(user_id) ON DELETE RESTRICT,

    INDEX idx_orders_status (status)
) ENGINE=InnoDB;

CREATE TABLE order_items (
    order_item_id  INT AUTO_INCREMENT PRIMARY KEY,
    order_id       INT NOT NULL,
    product_id     INT NOT NULL,
    quantity       INT NOT NULL,
    unit_price     DECIMAL(10,2) NOT NULL,          -- price at the moment of purchase

    CONSTRAINT chk_order_items_qty   CHECK (quantity > 0),
    CONSTRAINT chk_order_items_price CHECK (unit_price >= 0),

    CONSTRAINT fk_order_items_order FOREIGN KEY (order_id)
        REFERENCES orders(order_id) ON DELETE CASCADE,
    -- products that were ordered can't be deleted, so order history stays intact
    CONSTRAINT fk_order_items_product FOREIGN KEY (product_id)
        REFERENCES products(product_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE payments (
    payment_id  INT AUTO_INCREMENT PRIMARY KEY,
    order_id    INT NOT NULL,
    amount      DECIMAL(10,2) NOT NULL,
    method      ENUM('card','cash_on_delivery') NOT NULL,
    status      ENUM('pending','completed','failed','refunded') NOT NULL DEFAULT 'pending',
    paid_at     DATETIME NULL,                      -- set when status becomes 'completed'

    CONSTRAINT chk_payments_amount CHECK (amount > 0),

    CONSTRAINT fk_payments_order FOREIGN KEY (order_id)
        REFERENCES orders(order_id) ON DELETE CASCADE
) ENGINE=InnoDB;


-- ---------------------------------------------------------------------
-- INVENTORY  (every change to products.stock_quantity is logged here)
-- ---------------------------------------------------------------------
CREATE TABLE stock_movements (
    movement_id      INT AUTO_INCREMENT PRIMARY KEY,
    product_id       INT NOT NULL,
    user_id          INT NULL,                      -- admin who made it; NULL for automatic sales
    order_id         INT NULL,                      -- filled for 'sale' and 'return'
    quantity_change  INT NOT NULL,                  -- +20 restock, -2 sale
    reason           ENUM('restock','sale','return','adjustment') NOT NULL,
    note             TEXT NULL,
    created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_stock_movements_change CHECK (quantity_change <> 0),

    CONSTRAINT fk_stock_movements_product FOREIGN KEY (product_id)
        REFERENCES products(product_id) ON DELETE CASCADE,
    CONSTRAINT fk_stock_movements_user FOREIGN KEY (user_id)
        REFERENCES users(user_id) ON DELETE SET NULL,
    CONSTRAINT fk_stock_movements_order FOREIGN KEY (order_id)
        REFERENCES orders(order_id) ON DELETE SET NULL,

    INDEX idx_stock_movements_history (product_id, created_at)
) ENGINE=InnoDB;

-- used by GET /api/admin/inventory?low_stock=true and the admin dashboard
CREATE VIEW low_stock_products AS
SELECT p.product_id, p.name, p.brand, c.name AS category,
       p.stock_quantity, p.low_stock_threshold
FROM products p
JOIN categories c ON c.category_id = p.category_id
WHERE p.stock_quantity <= p.low_stock_threshold
ORDER BY p.stock_quantity ASC;


-- ---------------------------------------------------------------------
-- REPAIRS
-- ---------------------------------------------------------------------
CREATE TABLE repair_requests (
    repair_id          INT AUTO_INCREMENT PRIMARY KEY,
    user_id            INT NOT NULL,
    device_type        ENUM('phone','tablet','smartwatch','headphones','other') NOT NULL,
    brand              VARCHAR(50)  NOT NULL,
    model              VARCHAR(100) NOT NULL,
    issue_description  TEXT NOT NULL,
    status             ENUM('received','diagnosing','waiting_approval','in_repair',
                            'ready_for_pickup','completed','cancelled')
                       NOT NULL DEFAULT 'received',
    estimated_cost     DECIMAL(10,2) NULL,          -- set by an admin after diagnosis
    created_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_repairs_cost CHECK (estimated_cost IS NULL OR estimated_cost >= 0),

    CONSTRAINT fk_repairs_user FOREIGN KEY (user_id)
        REFERENCES users(user_id) ON DELETE RESTRICT,

    INDEX idx_repairs_status (status)
) ENGINE=InnoDB;

CREATE TABLE repair_updates (
    update_id   INT AUTO_INCREMENT PRIMARY KEY,
    repair_id   INT NOT NULL,
    updated_by  INT NOT NULL,                       -- the admin who posted the update
    status      ENUM('received','diagnosing','waiting_approval','in_repair',
                     'ready_for_pickup','completed','cancelled') NOT NULL,
    note        TEXT,
    updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_repair_updates_repair FOREIGN KEY (repair_id)
        REFERENCES repair_requests(repair_id) ON DELETE CASCADE,
    CONSTRAINT fk_repair_updates_admin FOREIGN KEY (updated_by)
        REFERENCES users(user_id) ON DELETE RESTRICT
) ENGINE=InnoDB;


-- ---------------------------------------------------------------------
-- SESSIONS  (login sessions, managed by express-mysql-session)
-- Not part of the ER diagram: it is infrastructure, like a cookie jar
-- on the server. The columns are the ones the library expects.
-- ---------------------------------------------------------------------
CREATE TABLE sessions (
    session_id  VARCHAR(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL PRIMARY KEY,
    expires     INT UNSIGNED NOT NULL,
    data        MEDIUMTEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin
) ENGINE=InnoDB;
