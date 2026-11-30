package com.example.productmanagement.repository;

import com.example.productmanagement.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;

@Repository
public interface ProductRepository extends JpaRepository<Product, Integer> {

    List<Product> findByCategoryIgnoreCase(String category);

    List<Product> findByPriceBetween(BigDecimal minPrice, BigDecimal maxPrice);

    List<Product> findByQuantityLessThanEqual(Integer quantity);

    List<Product> findByProductNameContainingIgnoreCase(String productName);

    // Additional queries
    List<Product> findByStockStatusIgnoreCase(String stockStatus);

    boolean existsByProductNameIgnoreCaseAndCategoryIgnoreCase(String productName, String category);

    boolean existsByProductNameIgnoreCaseAndCategoryIgnoreCaseAndProductIdNot(
            String productName, String category, Integer productId);
}
