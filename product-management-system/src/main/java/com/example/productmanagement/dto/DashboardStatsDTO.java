package com.example.productmanagement.dto;

import java.math.BigDecimal;

/** Dashboard statistics, calculated from the database on every request. */
public class DashboardStatsDTO {

    private long totalProducts;
    private long totalCategories;
    private long lowStockProducts;
    private long outOfStockProducts;
    private long inStockProducts;
    private BigDecimal totalInventoryValue;

    public DashboardStatsDTO(long totalProducts, long totalCategories, long lowStockProducts,
                             long outOfStockProducts, long inStockProducts, BigDecimal totalInventoryValue) {
        this.totalProducts = totalProducts;
        this.totalCategories = totalCategories;
        this.lowStockProducts = lowStockProducts;
        this.outOfStockProducts = outOfStockProducts;
        this.inStockProducts = inStockProducts;
        this.totalInventoryValue = totalInventoryValue;
    }

    public long getTotalProducts() { return totalProducts; }
    public long getTotalCategories() { return totalCategories; }
    public long getLowStockProducts() { return lowStockProducts; }
    public long getOutOfStockProducts() { return outOfStockProducts; }
    public long getInStockProducts() { return inStockProducts; }
    public BigDecimal getTotalInventoryValue() { return totalInventoryValue; }
}
