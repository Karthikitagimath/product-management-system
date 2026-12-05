package com.example.productmanagement.service;

import com.example.productmanagement.dto.DashboardStatsDTO;
import com.example.productmanagement.dto.ProductDTO;
import com.example.productmanagement.entity.Product;
import com.example.productmanagement.exception.DuplicateProductException;
import com.example.productmanagement.exception.InvalidRequestException;
import com.example.productmanagement.exception.ResourceNotFoundException;
import com.example.productmanagement.repository.ProductRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
@Transactional
public class ProductServiceImpl implements ProductService {

    public static final String IN_STOCK = "IN_STOCK";
    public static final String LOW_STOCK = "LOW_STOCK";
    public static final String OUT_OF_STOCK = "OUT_OF_STOCK";
    private static final Set<String> VALID_STATUSES = Set.of(IN_STOCK, LOW_STOCK, OUT_OF_STOCK);

    private final ProductRepository repository;

    public ProductServiceImpl(ProductRepository repository) {
        this.repository = repository;
    }

    // ------------------------------------------------------------------ CRUD

    @Override
    public ProductDTO addProduct(ProductDTO dto) {
        validate(dto);
        String name = dto.getProductName().trim();
        String category = canonicalCategory(dto.getCategory().trim());

        if (repository.existsByProductNameIgnoreCaseAndCategoryIgnoreCase(name, category)) {
            throw new DuplicateProductException(
                    "Product '" + name + "' already exists in category '" + category + "'");
        }

        Product product = new Product();
        applyValues(product, dto, name, category);
        return toDto(repository.save(product));
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductDTO> getAllProducts() {
        return repository.findAll(Sort.by(Sort.Direction.DESC, "productId"))
                .stream().map(this::toDto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public ProductDTO getProductById(Integer id) {
        return toDto(findOrThrow(id));
    }

    @Override
    public ProductDTO updateProduct(Integer id, ProductDTO dto) {
        Product product = findOrThrow(id);
        validate(dto);
        String name = dto.getProductName().trim();
        String category = canonicalCategory(dto.getCategory().trim());

        if (repository.existsByProductNameIgnoreCaseAndCategoryIgnoreCaseAndProductIdNot(name, category, id)) {
            throw new DuplicateProductException(
                    "Product '" + name + "' already exists in category '" + category + "'");
        }

        applyValues(product, dto, name, category);
        return toDto(repository.save(product));
    }

    @Override
    public void deleteProduct(Integer id) {
        Product product = findOrThrow(id);
        repository.delete(product);
    }

    // --------------------------------------------------------------- Reports

    @Override
    @Transactional(readOnly = true)
    public List<ProductDTO> getReportByCategory(String category) {
        if (category == null || category.isBlank()) {
            throw new InvalidRequestException("Category must not be empty");
        }
        return repository.findByCategoryIgnoreCase(category.trim()).stream().map(this::toDto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductDTO> getReportByPriceRange(BigDecimal minPrice, BigDecimal maxPrice) {
        if (minPrice == null || maxPrice == null) {
            throw new InvalidRequestException("Both minPrice and maxPrice are required");
        }
        if (minPrice.signum() < 0 || maxPrice.signum() < 0) {
            throw new InvalidRequestException("Price values cannot be negative");
        }
        if (minPrice.compareTo(maxPrice) > 0) {
            throw new InvalidRequestException("Invalid price range: minPrice cannot be greater than maxPrice");
        }
        return repository.findByPriceBetween(minPrice, maxPrice).stream().map(this::toDto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductDTO> getReportByStockStatus(String status) {
        if (status == null || status.isBlank()) {
            throw new InvalidRequestException("Stock status must not be empty");
        }
        String normalised = status.trim().toUpperCase(Locale.ROOT);
        if (!VALID_STATUSES.contains(normalised)) {
            throw new InvalidRequestException(
                    "Invalid stock status '" + status + "'. Supported values: IN_STOCK, LOW_STOCK, OUT_OF_STOCK");
        }
        return repository.findByStockStatusIgnoreCase(normalised).stream().map(this::toDto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductDTO> searchByName(String name) {
        if (name == null || name.isBlank()) {
            throw new InvalidRequestException("Search name must not be empty");
        }
        return repository.findByProductNameContainingIgnoreCase(name.trim()).stream().map(this::toDto).toList();
    }

    // ------------------------------------------------------ Dashboard / misc

    @Override
    @Transactional(readOnly = true)
    public List<String> getCategories() {
        return repository.findDistinctCategories();
    }

    @Override
    @Transactional(readOnly = true)
    public DashboardStatsDTO getDashboardStats() {
        BigDecimal value = repository.sumInventoryValue();
        return new DashboardStatsDTO(
                repository.count(),
                repository.countDistinctCategories(),
                repository.countByStockStatus(LOW_STOCK),
                repository.countByStockStatus(OUT_OF_STOCK),
                repository.countByStockStatus(IN_STOCK),
                value == null ? BigDecimal.ZERO : value);
    }

    // --------------------------------------------------------------- Helpers

    /** Business validation, enforced independently of the controller's @Valid. */
    private void validate(ProductDTO dto) {
        if (dto == null) {
            throw new InvalidRequestException("Product information is required");
        }
        if (dto.getProductName() == null || dto.getProductName().isBlank()) {
            throw new InvalidRequestException("Product name is required");
        }
        if (dto.getProductName().trim().length() > 100) {
            throw new InvalidRequestException("Product name must not exceed 100 characters");
        }
        if (dto.getCategory() == null || dto.getCategory().isBlank()) {
            throw new InvalidRequestException("Category is required");
        }
        if (dto.getCategory().trim().length() > 100) {
            throw new InvalidRequestException("Category must not exceed 100 characters");
        }
        if (dto.getPrice() == null || dto.getPrice().compareTo(BigDecimal.ZERO) <= 0) {
            throw new InvalidRequestException("Price must be greater than zero");
        }
        if (dto.getQuantity() == null) {
            throw new InvalidRequestException("Quantity is required");
        }
        if (dto.getQuantity() < 0) {
            throw new InvalidRequestException("Quantity cannot be negative");
        }
        if (dto.getDescription() != null && dto.getDescription().length() > 500) {
            throw new InvalidRequestException("Description must not exceed 500 characters");
        }
    }

    /** Re-use the stored spelling of a category if it already exists (case-insensitive). */
    private String canonicalCategory(String category) {
        return repository.findDistinctCategories().stream()
                .filter(c -> c.equalsIgnoreCase(category))
                .findFirst()
                .orElse(category);
    }

    private void applyValues(Product product, ProductDTO dto, String name, String category) {
        product.setProductName(name);
        product.setCategory(category);
        String description = dto.getDescription() == null ? null : dto.getDescription().trim();
        product.setDescription(description == null || description.isEmpty() ? null : description);
        product.setPrice(dto.getPrice().setScale(2, java.math.RoundingMode.HALF_UP));
        product.setQuantity(dto.getQuantity());
        product.setStockStatus(calculateStockStatus(dto.getQuantity()));
    }

    /** > 10 IN_STOCK, 1-10 LOW_STOCK, 0 OUT_OF_STOCK. Never taken from the client. */
    public static String calculateStockStatus(int quantity) {
        if (quantity <= 0) return OUT_OF_STOCK;
        if (quantity <= 10) return LOW_STOCK;
        return IN_STOCK;
    }

    private Product findOrThrow(Integer id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id " + id));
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
}
