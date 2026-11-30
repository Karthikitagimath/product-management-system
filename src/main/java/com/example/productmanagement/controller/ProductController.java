package com.example.productmanagement.controller;

import com.example.productmanagement.dto.ProductDTO;
import com.example.productmanagement.service.ProductService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/v1/products")
public class ProductController {

    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    // ---------------------------------------------------------- CRUD

    @PostMapping
    public ResponseEntity<ProductDTO> productAdd(@Valid @RequestBody ProductDTO productDTO) {
        return ResponseEntity.status(HttpStatus.CREATED).body(productService.createProduct(productDTO));
    }

    @GetMapping
    public ResponseEntity<List<ProductDTO>> productDisplay() {
        return ResponseEntity.ok(productService.getAllProducts());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProductDTO> productGetId(@PathVariable Integer id) {
        return ResponseEntity.ok(productService.getProductById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ProductDTO> productUpdate(@PathVariable Integer id,
                                                    @Valid @RequestBody ProductDTO productDTO) {
        return ResponseEntity.ok(productService.updateProduct(id, productDTO));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> productDelete(@PathVariable Integer id) {
        productService.deleteProduct(id);
        return ResponseEntity.noContent().build();
    }

    // -------------------------------------------------------- Reports

    @GetMapping("/reports/category")
    public ResponseEntity<List<ProductDTO>> reportByCategory(
            @RequestParam(required = false) String category) {
        return ResponseEntity.ok(productService.getProductsByCategory(category));
    }

    @GetMapping("/reports/price")
    public ResponseEntity<List<ProductDTO>> reportByPrice(
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice) {
        return ResponseEntity.ok(productService.getProductsByPriceRange(minPrice, maxPrice));
    }

    @GetMapping("/reports/stock")
    public ResponseEntity<List<ProductDTO>> reportByStock(
            @RequestParam(required = false) String status) {
        return ResponseEntity.ok(productService.getProductsByStockStatus(status));
    }

    // ---------------------------------------------------------- Search

    @GetMapping("/search")
    public ResponseEntity<List<ProductDTO>> search(@RequestParam(required = false) String name) {
        return ResponseEntity.ok(productService.searchProductsByName(name));
    }
}
