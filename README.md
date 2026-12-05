<<<<<<< HEAD
Application Screenshots :


All products :-
https://github.com/Karthikitagimath/product-management-system/blob/master/Allproducts.png
pricewise :-
https://github.com/Karthikitagimath/product-management-system/blob/master/pricewisereport.png
deleteproduct :- 
https://github.com/Karthikitagimath/product-management-system/blob/master/Deleteproduct.png
update-product :-
https://github.com/Karthikitagimath/product-management-system/blob/master/Updateproduct.png
add-product :- 
https://github.com/Karthikitagimath/product-management-system/blob/master/addproduct.png
categorywise-report :- https://github.com/Karthikitagimath/product-management-system/blob/master/categorywisereport.png
Mysql-rows :-
https://github.com/Karthikitagimath/product-management-system/blob/master/my-sql-rows.png
Productdetails :-
https://github.com/Karthikitagimath/product-management-system/blob/master/productdetails.png
Stockwise-report :-
https://github.com/Karthikitagimath/product-management-system/blob/master/stockwisereport.png
=======
# Product Management System

A full-stack Product Management System built using Spring Boot 3, Java 17, MySQL, Bootstrap 5 and Vanilla JavaScript. It provides product management, inventory tracking, search and reporting through a web dashboard and REST APIs.

## 1. Requirements

- JDK 17+
- Maven 3.8+
- MySQL 8
- MySQL Workbench (optional)

## 2. Database Setup

**Option A: Automatic setup**

The JDBC URL uses `createDatabaseIfNotExist=true`, and `ddl-auto=update` creates the `Products` table when the application starts.

**Option B: Manual setup**

Open MySQL Workbench and execute:
- `sql/schema.sql`
- `sql/sample-data.sql` (optional)

Configure your database credentials using environment variables:

```text
DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=your_password
```

Windows PowerShell:

```powershell
$env:DB_PASSWORD="your_password"
```

Linux/macOS:

```bash
export DB_PASSWORD=your_password
```

## 3. Run the Application

Run from the project directory:

```bash
mvn spring-boot:run
```

Open `http://localhost:8080` in your browser.

You can also run the `ProductManagementApplication` class from Eclipse, IntelliJ IDEA or VS Code.

**Frontend pages:**
- `/index.html` - Dashboard
- `/products.html` - Product management
- `/inventory.html` - Inventory
- `/reports.html` - Reports

The frontend uses Bootstrap, Bootstrap Icons and Inter from CDNs. An internet connection is required for these resources.

## 4. Architecture

The application follows a layered architecture:

```text
Controller
    |
    v
Service
    |
    v
Repository
    |
    v
MySQL Database
```

- **Controller:** Handles REST API requests.
- **Service:** Contains product management logic.
- **Repository:** Handles database operations.
- **Database:** Stores product information in MySQL.
- **GlobalExceptionHandler:** Handles application errors.

Stock status is calculated on the server:
- More than 10: `IN_STOCK`
- 1 to 10: `LOW_STOCK`
- 0: `OUT_OF_STOCK`

## 5. REST API

Base URL: `/api/v1/products`

| Operation | Method | Endpoint | Success |
|---|---|---|---|
| Add product | POST | `/api/v1/products` | 201 |
| Display products | GET | `/api/v1/products` | 200 |
| Get product by ID | GET | `/api/v1/products/{id}` | 200 |
| Update product | PUT | `/api/v1/products/{id}` | 200 |
| Delete product | DELETE | `/api/v1/products/{id}` | 204 |
| Category report | GET | `/api/v1/products/reports/category?category=` | 200 |
| Price report | GET | `/api/v1/products/reports/price?minPrice=&maxPrice=` | 200 |
| Stock report | GET | `/api/v1/products/reports/stock?status=` | 200 |
| Search products | GET | `/api/v1/products/search?name=` | 200 |

**Common error responses:**
- 400: Invalid data or parameters
- 404: Product not found
- 409: Duplicate product
- 500: Unexpected server error

### Sample POST request

```json
{
  "productName": "Wireless Mouse",
  "category": "Electronics",
  "description": "Ergonomic 2.4GHz mouse",
  "price": 799.00,
  "quantity": 45
}
```

## 6. Postman Testing

Import the collection:

`postman/ProductManagement.postman_collection.json`

Set the `baseUrl` variable to:

```text
http://localhost:8080
```

Test the following operations:
1. Add product
2. Add invalid product
3. Add duplicate product
4. Display all products
5. Get product by ID
6. Update product
7. Test category, price and stock reports
8. Search products
9. Delete product

Check database records in MySQL Workbench:

```sql
SELECT * FROM Products;
```

A curl smoke test is available in `docs/test-api.sh`.

## 7. Application Screenshots

### All Products
![All Products](Allproducts.png)

### Add Product
![Add Product](addproduct.png)

### Update Product
![Update Product](Updateproduct.png)

### Delete Product
![Delete Product](Deleteproduct.png)

### Product Details
![Product Details](productdetails.png)

### Price-wise Report
![Price-wise Report](pricewisereport.png)

### Category-wise Report
![Category-wise Report](categorywisereport.png)

### Stock-wise Report
![Stock-wise Report](stockwisereport.png)

### MySQL Database Records
![MySQL Rows](my-sql-rows.png)

## 8. Author

**Karthik P Itagimath**

GitHub: [Karthikitagimath](https://github.com/Karthikitagimath)
>>>>>>> master
