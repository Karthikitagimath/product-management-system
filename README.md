# Product Management System
Spring Boot 3 (Java 17) REST API + MySQL + Bootstrap 5 / Vanilla JS dashboard, served from one server.

## 1. Project Overview
The Product Management System is a full-stack web application developed to simplify product and inventory management. It allows users to create, view, update, delete, and search product records through a web-based dashboard.

The application uses Spring Boot REST APIs for backend operations and MySQL for data storage. It also provides inventory monitoring, automatic stock status calculation, and reports based on product categories, price ranges, and stock availability.
## 2. Requirements
JDK 17+, Maven 3.8+ (or the IDE's bundled Maven), MySQL 8 (MySQL Workbench optional).

## 3. Key Features

Add, view, update, and delete products.

Search products by name.

Manage product categories and inventory.

Automatically calculate stock status.

Generate category-based reports.

Generate price-range reports.

Generate stock-status reports.

View dashboard inventory information.

Validate product details before saving.

Prevent duplicate products within the same category.

Handle API errors using centralized exception handling.


## 4. Database setup
Option A (automatic): the JDBC URL contains `createDatabaseIfNotExist=true`, and `ddl-auto=update` creates the `Products` table on first start.
Option B (manual): open MySQL Workbench and run `sql/schema.sql` (optionally `sql/sample-data.sql`).

Set credentials (defaults: `root` / `root`) via environment variables, or edit `src/main/resources/application.properties`:
```
DB_HOST=localhost  DB_PORT=3306  DB_USERNAME=root  DB_PASSWORD=your_password
```
Windows PowerShell: `$env:DB_PASSWORD="your_password"`  |  Linux/macOS: `export DB_PASSWORD=your_password`

## 5. Run
- **Command line:** `mvn spring-boot:run` then open http://localhost:8080
- **IntelliJ IDEA:** File > Open > select the folder (pom.xml) > run `ProductManagementApplication`. Add env vars in Run Configuration if needed.
- **Eclipse:** File > Import > Existing Maven Projects > Run As > Java Application (`ProductManagementApplication`).
- **VS Code:** install "Extension Pack for Java" + "Spring Boot Extension Pack", open the folder, run `ProductManagementApplication`.

Frontend pages: `/index.html` (dashboard), `/products.html`, `/inventory.html`, `/reports.html`.
The pages load Bootstrap, Bootstrap Icons and Inter from CDNs, so an internet connection is needed in the browser.

## 6. Architecture
controller (ProductController) > service (ProductService / ProductServiceImpl) > repository (ProductRepository) > MySQL (`product_management_db.Products`).
Centralised errors: `GlobalExceptionHandler` (`@RestControllerAdvice`). Stock status is always calculated on the server (>10 IN_STOCK, 1-10 LOW_STOCK, 0 OUT_OF_STOCK) and is ignored if sent by a client.

## 7. API
Base URL `/api/v1/products`

| Operation | Method | Endpoint | Success |
|---|---|---|---|
| ProductAdd | POST | /api/v1/products | 201 |
| ProductDisplay | GET | /api/v1/products | 200 |
| ProductGetId | GET | /api/v1/products/{id} | 200 |
| ProductUpdate | PUT | /api/v1/products/{id} | 200 |
| ProductDelete | DELETE | /api/v1/products/{id} | 204 |
| Category report | GET | /api/v1/products/reports/category?category= | 200 |
| Price report | GET | /api/v1/products/reports/price?minPrice=&maxPrice= | 200 |
| Stock report | GET | /api/v1/products/reports/stock?status= | 200 |
| Search | GET | /api/v1/products/search?name= | 200 |

Errors: 400 invalid data/params, 404 unknown id, 409 duplicate (same name in same category, case-insensitive), 500 database/unexpected (no stack trace exposed).

### Sample request - POST /api/v1/products
```json
{ "productName": "Wireless Mouse", "category": "Electronics", "description": "Ergonomic 2.4GHz mouse", "price": 799.00, "quantity": 45 }
```
### Sample response - 201
```json
{ "productId": 1, "productName": "Wireless Mouse", "category": "Electronics", "description": "Ergonomic 2.4GHz mouse",
  "price": 799.00, "quantity": 45, "stockStatus": "IN_STOCK", "createdAt": "2026-11-30T10:15:30" }
```
### Sample error - 400
```json
{ "timestamp": "2026-11-30T10:16:02", "status": 400, "error": "Bad Request", "message": "Validation failed",
  "errors": { "productName": "Product name must not be empty", "price": "Price must be greater than zero", "quantity": "Quantity must not be negative" },
  "path": "/api/v1/products" }
```
### Sample error - 409
```json
{ "status": 409, "error": "Conflict", "message": "Product 'Wireless Mouse' already exists in category 'Electronics'", "path": "/api/v1/products" }
```

## 8. Postman testing
Import `postman/ProductManagement.postman_collection.json` (variable `baseUrl` = http://localhost:8080). Run in order:
Add (201) > Add invalid (400) > Add duplicate (409) > Display all > Get by id > Get invalid id (404) > Update > reports (category, price, stock) > Search > Delete (204).
Check in MySQL Workbench: `SELECT * FROM Products;` - after delete the row must be gone.
A curl smoke test is in `docs/test-api.sh`.

Verification checklist: add, list, get, update, delete, three reports, search, invalid validation, duplicate prevention, automatic stock status (e.g. quantity 0 / 5 / 11), dashboard inventory value = SUM(price x quantity).

## 9. Note on screenshots
Screenshots of the running app and DB rows must be taken on your machine after starting MySQL; none are bundled.
## 10. Author Details

**Name:** Karthik P Itagimath

**USN:** 4AL24CS099

**Department:** Computer Science and Engineering

**College:** Alva's Institute of Engineering and Technology, Moodubidire, Karnataka.
