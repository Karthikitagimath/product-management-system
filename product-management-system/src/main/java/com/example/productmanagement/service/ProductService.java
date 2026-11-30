package com.example.productmanagement.service;

import com.example.productmanagement.dto.DashboardStatsDTO;
import com.example.productmanagement.dto.ProductDTO;

import java.math.BigDecimal;
import java.util.List;

public interface ProductService {

    ProductDTO addProduct(ProductDTO dto);

    List<ProductDTO> getAllProducts();

    ProductDTO getProductById(Integer id);

    ProductDTO updateProduct(Integer id, ProductDTO dto);

    void deleteProduct(Integer id);

    List<ProductDTO> getReportByCategory(String category);

    List<ProductDTO> getReportByPriceRange(BigDecimal minPrice, BigDecimal maxPrice);

    List<ProductDTO> getReportByStockStatus(String status);

    List<ProductDTO> searchByName(String name);

    List<String> getCategories();

    DashboardStatsDTO getDashboardStats();
}
