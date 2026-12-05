<<<<<<< HEAD
=======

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
>>>>>>> 32ae72c (Resolve README conflict and add screenshots)
# Product Management System

A full-stack Product Management System built using Spring Boot 3, Java 17, MySQL, Bootstrap 5 and Vanilla JavaScript. It provides product management, inventory tracking, search and reporting through a web dashboard and REST APIs.

## 1. Key Features

- Add new products.
- View all products.
- Update existing product details.
- Delete products.
- Search products.
- Track product inventory and stock status.
- Generate category-wise reports.
- Generate price-wise reports.
- Generate stock-wise reports.
- REST API integration.
- MySQL database connectivity.

## 2. Technologies Used

| Component | Technology |
|---|---|
| Frontend | HTML, CSS, Bootstrap 5, JavaScript |
| Backend | Java 17, Spring Boot 3 |
| Database | MySQL 8 |
| ORM | Spring Data JPA, Hibernate |
| Build Tool | Maven |
| API Testing | Postman |
| Deployment | Railway |
| Version Control | Git and GitHub |

## 3. Requirements

- JDK 17 or later
- Maven 3.8 or later
- MySQL 8
- MySQL Workbench (optional)

## 4. Database Setup

### Option A: Automatic Setup

The application uses Hibernate with `ddl-auto=update` to create or update database tables when the application starts.

The database connection can be configured through environment variables.

### Option B: Manual Setup

Open MySQL Workbench and execute the SQL files provided in the project, if available:

- `sql/schema.sql`
- `sql/sample-data.sql` (optional)

### Environment Variables

Configure the following variables:

```text
DB_URL=jdbc:mysql://localhost:3306/product_management_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
DB_USERNAME=root
DB_PASSWORD=your_password
```

**Windows PowerShell:**

```powershell
$env:DB_URL="jdbc:mysql://localhost:3306/product_management_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your_password"
```

Never upload actual database passwords or credentials to GitHub.

## 5. How to Run the Application

### Clone the Repository

```bash
git clone https://github.com/Karthikitagimath/product-management-system.git
cd product-management-system
```

### Run the Application

```bash
mvn spring-boot:run
```

Alternatively, run the `ProductManagementApplication` class using Eclipse, IntelliJ IDEA or VS Code.

Open your browser:

```text
http://localhost:8080
```

### Frontend Pages

- `/index.html` - Dashboard
- `/products.html` - Product management
- `/inventory.html` - Inventory
- `/reports.html` - Reports

The frontend uses Bootstrap, Bootstrap Icons and Inter from CDNs. An internet connection is required for these resources.

## 6. Application Architecture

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

### Stock Status Rules

- More than 10: `IN_STOCK`
- 1 to 10: `LOW_STOCK`
- 0: `OUT_OF_STOCK`

## 7. REST API Endpoints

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

### Common Error Responses

- 400: Invalid data or parameters
- 404: Product not found
- 409: Duplicate product
- 500: Unexpected server error

### Sample POST Request

```json
{
  "productName": "Wireless Mouse",
  "category": "Electronics",
  "description": "Ergonomic 2.4GHz mouse",
  "price": 799.00,
  "quantity": 45
}
```

## 8. Postman Testing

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

Check database records using:

```sql
SELECT * FROM Products;
```

A curl smoke test is available in `docs/test-api.sh`.

<<<<<<< HEAD
## 9. Live Demo

The application is deployed on Railway.

**Live Application:**

https://product-management-system-production-26d7047b.up.railway.app

## 10. Application Screenshots

### All Products

![All Products](https://raw.githubusercontent.com/Karthikitagimath/product-management-system/master/Allproducts.png)

### Add Product

![Add Product](https://raw.githubusercontent.com/Karthikitagimath/product-management-system/master/addproduct.png)

### Update Product

![Update Product](https://raw.githubusercontent.com/Karthikitagimath/product-management-system/master/Updateproduct.png)

### Delete Product

![Delete Product](https://raw.githubusercontent.com/Karthikitagimath/product-management-system/master/Deleteproduct.png)

### Product Details

![Product Details](https://raw.githubusercontent.com/Karthikitagimath/product-management-system/master/productdetails.png)

### Price-wise Report

![Price-wise Report](https://raw.githubusercontent.com/Karthikitagimath/product-management-system/master/pricewisereport.png)

### Category-wise Report

![Category-wise Report](https://raw.githubusercontent.com/Karthikitagimath/product-management-system/master/categorywisereport.png)

### Stock-wise Report

![Stock-wise Report](https://raw.githubusercontent.com/Karthikitagimath/product-management-system/master/stockwisereport.png)

### MySQL Database Records

![MySQL Rows](https://raw.githubusercontent.com/Karthikitagimath/product-management-system/master/my-sql-rows.png)

## 11. Author

**Karthik P Itagimath**

USN: 4AL24CS099

GitHub: https://github.com/Karthikitagimath
=======

## 7. Application Screenshots

### All Products
![All Products](screenshots/Allproducts.png)

### Add Product
![Add Product](screenshots/addproduct.png)

### Update Product
![Update Product](screenshots/Updateproduct.png)

### Delete Product
![Delete Product](screenshots/Deleteproduct.png)

### Product Details
![Product Details](screenshots/productdetails.png)

### Price-wise Report
![Price-wise Report](screenshots/pricewisereport.png)

### Category-wise Report
![Category-wise Report](screenshots/categorywisereport.png)

### Stock-wise Report
![Stock-wise Report](screenshots/stockwisereport.png)

### MySQL Database Records
![MySQL Rows](screenshots/my-sql-rows.png)
## 8. Author

**Karthik P Itagimath**

GitHub: [Karthikitagimath](https://github.com/Karthikitagimath)

>>>>>>> 32ae72c (Resolve README conflict and add screenshots)
