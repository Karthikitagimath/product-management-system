package com.example.productmanagement.repository;

import com.example.productmanagement.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;

@Repository
public interface ProductRepository extends JpaRepository<Product, Integer> {

    List<Product> findByCategoryIgnoreCase(String category);

    List<Product> findByPriceBetween(BigDecimal minPrice, BigDecimal maxPrice);

    List<Product> findByQuantityLessThanEqual(Integer quantity);

    List<Product> findByProductNameContainingIgnoreCase(String productName);

    // ---- additional queries ----

    List<Product> findByStockStatusIgnoreCase(String stockStatus);

    long countByStockStatus(String stockStatus);

    /** Duplicate check for create. */
    boolean existsByProductNameIgnoreCaseAndCategoryIgnoreCase(String productName, String category);

    /** Duplicate check for update (ignores the product being edited). */
    boolean existsByProductNameIgnoreCaseAndCategoryIgnoreCaseAndProductIdNot(
            String productName, String category, Integer productId);

    @Query("SELECT COUNT(DISTINCT LOWER(p.category)) FROM Product p")
    long countDistinctCategories();

    @Query("SELECT DISTINCT p.category FROM Product p ORDER BY p.category")
    List<String> findDistinctCategories();

    /** SUM(Price x Quantity); null when the table is empty. */
    @Query("SELECT SUM(p.price * p.quantity) FROM Product p")
    BigDecimal sumInventoryValue();
}
