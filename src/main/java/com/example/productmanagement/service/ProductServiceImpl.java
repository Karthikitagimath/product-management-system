package com.example.productmanagement.service;

import com.example.productmanagement.dto.ProductDTO;
import com.example.productmanagement.entity.Product;
import com.example.productmanagement.exception.DuplicateProductException;
import com.example.productmanagement.exception.InvalidProductException;
import com.example.productmanagement.exception.ResourceNotFoundException;
import com.example.productmanagement.repository.ProductRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
@Transactional
public class ProductServiceImpl implements ProductService {

    public static final String IN_STOCK = "IN_STOCK";
    public static final String LOW_STOCK = "LOW_STOCK";
    public static final String OUT_OF_STOCK = "OUT_OF_STOCK";
    private static final Set<String> VALID_STATUSES = Set.of(IN_STOCK, LOW_STOCK, OUT_OF_STOCK);
    private static final BigDecimal MAX_PRICE = new BigDecimal("99999999.99");

    private final ProductRepository productRepository;

    public ProductServiceImpl(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    // ---------------------------------------------------------------- CRUD

    @Override
    public ProductDTO createProduct(ProductDTO dto) {
        validate(dto);
        String name = dto.getProductName().trim();
        String category = dto.getCategory().trim();

        if (productRepository.existsByProductNameIgnoreCaseAndCategoryIgnoreCase(name, category)) {
            throw new DuplicateProductException(
                    "Product '" + name + "' already exists in category '" + category + "'");
        }

        Product product = new Product();
        applyDto(product, dto);
        return toDto(productRepository.save(product));
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductDTO> getAllProducts() {
        return productRepository.findAll(Sort.by(Sort.Direction.ASC, "productId"))
                .stream().map(this::toDto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public ProductDTO getProductById(Integer id) {
        return toDto(findOrThrow(id));
    }

    @Override
    public ProductDTO updateProduct(Integer id, ProductDTO dto) {
        Product existing = findOrThrow(id);
        validate(dto);
        String name = dto.getProductName().trim();
        String category = dto.getCategory().trim();

        if (productRepository.existsByProductNameIgnoreCaseAndCategoryIgnoreCaseAndProductIdNot(name, category, id)) {
            throw new DuplicateProductException(
                    "Another product named '" + name + "' already exists in category '" + category + "'");
        }

        applyDto(existing, dto);
        return toDto(productRepository.save(existing));
    }

    @Override
    public void deleteProduct(Integer id) {
        Product existing = findOrThrow(id);
        productRepository.delete(existing);
    }

    // ------------------------------------------------------------- Reports

    @Override
    @Transactional(readOnly = true)
    public List<ProductDTO> getProductsByCategory(String category) {
        if (isBlank(category)) {
            throw new InvalidProductException("Query parameter 'category' is required and must not be empty");
        }
        return productRepository.findByCategoryIgnoreCase(category.trim())
                .stream().map(this::toDto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductDTO> getProductsByPriceRange(BigDecimal minPrice, BigDecimal maxPrice) {
        if (minPrice == null || maxPrice == null) {
            throw new InvalidProductException("Query parameters 'minPrice' and 'maxPrice' are both required");
        }
        if (minPrice.signum() < 0 || maxPrice.signum() < 0) {
            throw new InvalidProductException("Price range values must not be negative");
        }
        if (minPrice.compareTo(maxPrice) > 0) {
            throw new InvalidProductException("Invalid price range: minPrice must not be greater than maxPrice");
        }
        return productRepository.findByPriceBetween(minPrice, maxPrice)
                .stream().map(this::toDto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductDTO> getProductsByStockStatus(String status) {
        if (isBlank(status)) {
            throw new InvalidProductException("Query parameter 'status' is required (IN_STOCK, LOW_STOCK or OUT_OF_STOCK)");
        }
        String normalized = status.trim().toUpperCase(Locale.ROOT);
        if (!VALID_STATUSES.contains(normalized)) {
            throw new InvalidProductException(
                    "Invalid stock status '" + status.trim() + "'. Supported values: IN_STOCK, LOW_STOCK, OUT_OF_STOCK");
        }
        return productRepository.findByStockStatusIgnoreCase(normalized)
                .stream().map(this::toDto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductDTO> searchProductsByName(String name) {
        if (isBlank(name)) {
            throw new InvalidProductException("Query parameter 'name' is required and must not be empty");
        }
        return productRepository.findByProductNameContainingIgnoreCase(name.trim())
                .stream().map(this::toDto).toList();
    }

    // ------------------------------------------------------------- Helpers

    /** Stock status rule: more than 10 = IN_STOCK, 1 to 10 = LOW_STOCK, 0 = OUT_OF_STOCK. */
    public static String calculateStockStatus(int quantity) {
        if (quantity > 10) return IN_STOCK;
        if (quantity >= 1) return LOW_STOCK;
        return OUT_OF_STOCK;
    }

    private Product findOrThrow(Integer id) {
        if (id == null) {
            throw new ResourceNotFoundException("Product not found with id: null");
        }
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + id));
    }

    /** Business-layer validation (mirrors the Bean Validation rules on the DTO). */
    private void validate(ProductDTO dto) {
        if (dto == null) {
            throw new InvalidProductException("Request body is required");
        }
        Map<String, String> errors = new LinkedHashMap<>();

        if (isBlank(dto.getProductName())) {
            errors.put("productName", "Product name must not be empty");
        } else if (dto.getProductName().trim().length() > 100) {
            errors.put("productName", "Product name must not exceed 100 characters");
        }

        if (isBlank(dto.getCategory())) {
            errors.put("category", "Category must not be empty");
        } else if (dto.getCategory().trim().length() > 100) {
            errors.put("category", "Category must not exceed 100 characters");
        }

        if (dto.getDescription() != null && dto.getDescription().trim().length() > 500) {
            errors.put("description", "Description must not exceed 500 characters");
        }

        BigDecimal price = dto.getPrice();
        if (price == null) {
            errors.put("price", "Price is required");
        } else if (price.signum() <= 0) {
            errors.put("price", "Price must be greater than zero");
        } else if (price.stripTrailingZeros().scale() > 2) {
            errors.put("price", "Price must have at most 2 decimal places");
        } else if (price.compareTo(MAX_PRICE) > 0) {
            errors.put("price", "Price must not exceed 99999999.99");
        }

        if (dto.getQuantity() == null) {
            errors.put("quantity", "Quantity is required");
        } else if (dto.getQuantity() < 0) {
            errors.put("quantity", "Quantity must not be negative");
        }

        if (!errors.isEmpty()) {
            throw new InvalidProductException("Validation failed", errors);
        }
    }

    private void applyDto(Product product, ProductDTO dto) {
        product.setProductName(dto.getProductName().trim());
        product.setCategory(dto.getCategory().trim());
        product.setDescription(isBlank(dto.getDescription()) ? null : dto.getDescription().trim());
        product.setPrice(dto.getPrice().setScale(2, RoundingMode.HALF_UP));
        product.setQuantity(dto.getQuantity());
        // always calculated by the server - never taken from the client
        product.setStockStatus(calculateStockStatus(dto.getQuantity()));
    }

    private ProductDTO toDto(Product p) {
        ProductDTO dto = new ProductDTO();
        dto.setProductId(p.getProductId());
        dto.setProductName(p.getProductName());
        dto.setCategory(p.getCategory());
        dto.setDescription(p.getDescription());
        dto.setPrice(p.getPrice());
        dto.setQuantity(p.getQuantity());
        dto.setStockStatus(p.getStockStatus());
        dto.setCreatedAt(p.getCreatedAt());
        return dto;
    }

    private boolean isBlank(String s) {
        return s == null || s.trim().isEmpty();
    }
}
