# Product Management System

Full-stack inventory dashboard: **Spring Boot 3 (Java 17) REST API + Spring Data JPA + MySQL**, with a **Bootstrap 5 / vanilla JavaScript** frontend served by the same Spring Boot server.

Palette: warm ivory, white, emerald, deep forest green and champagne gold (no purple anywhere).

## 1. Prerequisites
- JDK 17 or newer
- Maven 3.8+ (or use the Maven bundled in Eclipse / IntelliJ / VS Code)
- MySQL 8 (+ MySQL Workbench, optional)
- Internet access in the browser (Bootstrap, Bootstrap Icons and the Inter font load from a CDN)

## 2. Create and configure the database
The app creates the database and table automatically (`createDatabaseIfNotExist=true` + `ddl-auto=update`). You only need a MySQL user.

1. Start MySQL.
2. *(Optional)* In MySQL Workbench run `database/schema.sql` to create `product_management_db` and the `Products` table, and `database/sample_data.sql` for demo rows.
3. Set your MySQL credentials. Defaults in `src/main/resources/application.properties` are `root` / `root`. Either edit the file or set environment variables:

| Variable | Default |
|---|---|
| `DB_URL` | `jdbc:mysql://localhost:3306/product_management_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC` |
| `DB_USERNAME` | `root` |
| `DB_PASSWORD` | `root` |
| `SERVER_PORT` | `8080` |

Table `Products`: `ProductID` INT PK auto-increment, `ProductName` VARCHAR(100) NOT NULL, `Category` VARCHAR(100) NOT NULL, `Description` VARCHAR(500) NULL, `Price` DECIMAL(10,2) NOT NULL, `Quantity` INT NOT NULL, `StockStatus` VARCHAR(20) NOT NULL, `CreatedAt` TIMESTAMP auto-generated.

## 3. Run the application

**Command line**
```bash
mvn spring-boot:run
# or
mvn clean package && java -jar target/product-management-system-1.0.0.jar
```
Then open <http://localhost:8080>.

**IntelliJ IDEA** — File → Open → select the project folder (the `pom.xml`) → wait for Maven import → open `ProductManagementApplication.java` → click the green Run arrow. Set `DB_PASSWORD` under Run → Edit Configurations → Environment variables if needed.

**Eclipse** — File → Import → Maven → Existing Maven Projects → select the folder → right-click the project → Run As → Java Application (choose `ProductManagementApplication`), or Run As → Maven build… with goal `spring-boot:run`.

**VS Code** — install the *Extension Pack for Java* and *Spring Boot Extension Pack* → open the folder → open `ProductManagementApplication.java` → Run (or use the Spring Boot Dashboard).

## 4. Pages
| Page | Content |
|---|---|
| `index.html` | Dashboard: 4 statistic cards, recent-products table (search, category/status filters, price/name sort, pagination, view/edit/delete) |
| `products.html` | All products; **Add New Product** form at `products.html#add` |
| `inventory.html` | Stock levels with quick quantity update, plus Categories summary (`#categories`) |
| `reports.html` | Category-wise, price-wise and stock-wise reports |

Settings (sidebar) lets you change display currency (default INR) and rows per page; stored in the browser only.

## 5. Project structure
```
src/main/java/com/example/productmanagement
  ProductManagementApplication.java
  controller/ProductController.java          Layer 1 - REST
  service/ProductService.java, ProductServiceImpl.java   Layer 2 - business logic
  repository/ProductRepository.java          Layer 3 - Spring Data JPA
  entity/Product.java                        Layer 4 - maps to MySQL table Products
  dto/ProductDTO.java, DashboardStatsDTO.java
  exception/ResourceNotFound..., DuplicateProduct..., InvalidRequest..., GlobalExceptionHandler
  config/WebConfig.java
src/main/resources/application.properties
src/main/resources/static/  index.html products.html reports.html inventory.html css/style.css js/{app,products,reports,inventory}.js
src/test/java/.../ProductApiIntegrationTest.java   MockMvc tests (H2 in-memory, no MySQL needed)
database/   schema.sql, sample_data.sql
docs/       API.md, Product-Management.postman_collection.json
```

## 6. API summary (details and sample JSON in `docs/API.md`)
| Operation | Method | Endpoint | Status |
|---|---|---|---|
| ProductAdd | POST | `/api/v1/products` | 201 |
| ProductDisplay | GET | `/api/v1/products` | 200 |
| ProductGetId | GET | `/api/v1/products/{id}` | 200 |
| ProductUpdate | PUT | `/api/v1/products/{id}` | 200 |
| ProductDelete | DELETE | `/api/v1/products/{id}` | 204 |
| Category report | GET | `/api/v1/products/reports/category?category=` | 200 |
| Price report | GET | `/api/v1/products/reports/price?minPrice=&maxPrice=` | 200 |
| Stock report | GET | `/api/v1/products/reports/stock?status=` | 200 |
| Search | GET | `/api/v1/products/search?name=` | 200 |
| *(extra)* Stats / categories | GET | `/api/v1/products/stats`, `/categories` | 200 |

Errors: 400 invalid data, 404 unknown ID, 409 duplicate (same name in same category, on create and update), 500 generic server/database error.

## 7. Testing

**Automated** — `mvn test` runs `ProductApiIntegrationTest` (create, list, get, update, delete, validation, duplicates, stock-status boundaries 0/1/10/11, reports, search, invalid parameters, dashboard/inventory-value calculation). It uses an in-memory H2 database, so MySQL is not required for the tests.

**Postman**
1. Import `docs/Product-Management.postman_collection.json` (collection variable `baseUrl` = `http://localhost:8080`).
2. Run in order: *1 Add* (201) → *2 Display all* → *3 Get by ID* (adjust the ID if not 1) → *4 Update* → *6–9 Reports/Search* → *10 Stats* → *5 Delete* (204).
3. Negative cases `N1`–`N5` should return 400, 409, 404, 400, 400.
4. Verify in MySQL Workbench: `SELECT * FROM product_management_db.Products;` — rows match the API, and a deleted product disappears.

**Checklist** — add · list · get by ID · update · delete · category / price / stock reports · search · invalid input (400) · duplicate (409) · automatic stock status · inventory value `SELECT SUM(Price*Quantity) FROM Products;` equals the dashboard card.

## 8. Design notes
- Stock status is computed on the server only; `productId`, `stockStatus`, `createdAt` in request bodies are ignored.
- Validation runs twice: Bean Validation on the DTO (`@NotBlank`, `@NotNull`, `@Size`, `@DecimalMin`, `@Min`, `@Digits`) and again in the service layer.
- Prices are `BigDecimal` / `DECIMAL(10,2)`.
- Column names are kept exactly as specified via `PhysicalNamingStrategyStandardImpl`.
- `ddl-auto=update` is for development; use migrations (Flyway/Liquibase) for production.
