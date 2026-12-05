-- Optional: Hibernate (ddl-auto=update) creates this automatically.
CREATE DATABASE IF NOT EXISTS product_management_db;
USE product_management_db;

CREATE TABLE IF NOT EXISTS Products (
    ProductID   INT AUTO_INCREMENT PRIMARY KEY,
    ProductName VARCHAR(100) NOT NULL,
    Category    VARCHAR(100) NOT NULL,
    Description VARCHAR(500) NULL,
    Price       DECIMAL(10,2) NOT NULL,
    Quantity    INT NOT NULL,
    StockStatus VARCHAR(20) NOT NULL,
    CreatedAt   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_product_name_category UNIQUE (ProductName, Category)
);
