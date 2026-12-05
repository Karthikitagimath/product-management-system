package com.example.productmanagement;

import com.example.productmanagement.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class ProductApiIntegrationTest {

    private static final String API = "/api/v1/products";

    @Autowired MockMvc mvc;
    @Autowired ProductRepository repository;

    @BeforeEach
    void clean() {
        repository.deleteAll();
    }

    private String json(String name, String category, String price, Object qty) {
        return "{\"productName\":\"" + name + "\",\"category\":\"" + category
                + "\",\"description\":\"test\",\"price\":" + price + ",\"quantity\":" + qty + "}";
    }

    private int create(String name, String category, String price, int qty) throws Exception {
        MvcResult r = mvc.perform(post(API).contentType(MediaType.APPLICATION_JSON)
                        .content(json(name, category, price, qty)))
                .andExpect(status().isCreated()).andReturn();
        String body = r.getResponse().getContentAsString();
        return Integer.parseInt(body.replaceAll(".*\"productId\":(\\d+).*", "$1"));
    }

    @Test
    void addProduct_returns201_andCalculatesStockStatus() throws Exception {
        mvc.perform(post(API).contentType(MediaType.APPLICATION_JSON)
                        .content(json("Laptop", "Electronics", "999.99", 25)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.productId").isNumber())
                .andExpect(jsonPath("$.stockStatus").value("IN_STOCK"))
                .andExpect(jsonPath("$.price").value(999.99));
    }

    @Test
    void stockStatus_boundaries() throws Exception {
        create("A", "Cat", "1.00", 0);
        create("B", "Cat", "1.00", 1);
        create("C", "Cat", "1.00", 10);
        create("D", "Cat", "1.00", 11);
        mvc.perform(get(API + "/reports/stock").param("status", "out_of_stock"))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(1)));
        mvc.perform(get(API + "/reports/stock").param("status", "Low_Stock"))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(2)));
        mvc.perform(get(API + "/reports/stock").param("status", "IN_STOCK"))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void clientCannotSetStockStatus() throws Exception {
        mvc.perform(post(API).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"productName\":\"X\",\"category\":\"C\",\"price\":5,\"quantity\":0,\"stockStatus\":\"IN_STOCK\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.stockStatus").value("OUT_OF_STOCK"));
    }

    @Test
    void getAll_getById_update_delete() throws Exception {
        int id = create("Mouse", "Accessories", "20.00", 5);

        mvc.perform(get(API)).andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(1)));
        mvc.perform(get(API + "/" + id)).andExpect(status().isOk())
                .andExpect(jsonPath("$.productName").value("Mouse"))
                .andExpect(jsonPath("$.stockStatus").value("LOW_STOCK"));

        mvc.perform(put(API + "/" + id).contentType(MediaType.APPLICATION_JSON)
                        .content(json("Mouse", "Accessories", "22.50", 50)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stockStatus").value("IN_STOCK"))
                .andExpect(jsonPath("$.price").value(22.5));

        mvc.perform(delete(API + "/" + id)).andExpect(status().isNoContent());
        mvc.perform(get(API + "/" + id)).andExpect(status().isNotFound());
        org.junit.jupiter.api.Assertions.assertEquals(0, repository.count());
    }

    @Test
    void invalidId_returns404() throws Exception {
        mvc.perform(get(API + "/9999")).andExpect(status().isNotFound());
        mvc.perform(put(API + "/9999").contentType(MediaType.APPLICATION_JSON)
                .content(json("A", "B", "1", 1))).andExpect(status().isNotFound());
        mvc.perform(delete(API + "/9999")).andExpect(status().isNotFound());
    }

    @Test
    void invalidData_returns400() throws Exception {
        mvc.perform(post(API).contentType(MediaType.APPLICATION_JSON).content(json("", "Cat", "5", 1)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.productName").exists());
        mvc.perform(post(API).contentType(MediaType.APPLICATION_JSON).content(json("N", " ", "5", 1)))
                .andExpect(status().isBadRequest());
        mvc.perform(post(API).contentType(MediaType.APPLICATION_JSON).content(json("N", "C", "0", 1)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.price").exists());
        mvc.perform(post(API).contentType(MediaType.APPLICATION_JSON).content(json("N", "C", "-3", 1)))
                .andExpect(status().isBadRequest());
        mvc.perform(post(API).contentType(MediaType.APPLICATION_JSON).content(json("N", "C", "5", -1)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.quantity").exists());
        mvc.perform(post(API).contentType(MediaType.APPLICATION_JSON).content("{bad json"))
                .andExpect(status().isBadRequest());
        String longDesc = "x".repeat(501);
        mvc.perform(post(API).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"productName\":\"N\",\"category\":\"C\",\"description\":\"" + longDesc + "\",\"price\":5,\"quantity\":1}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void duplicateInSameCategory_isRejected_butAllowedInOtherCategory() throws Exception {
        create("Desk Lamp", "Home", "30.00", 5);
        mvc.perform(post(API).contentType(MediaType.APPLICATION_JSON)
                        .content(json("desk lamp", "HOME", "35.00", 3)))
                .andExpect(status().isConflict());
        create("Desk Lamp", "Office", "30.00", 5);
    }

    @Test
    void update_checksDuplicateConflicts() throws Exception {
        create("Pen", "Stationery", "2.00", 100);
        int id2 = create("Pencil", "Stationery", "1.00", 100);
        mvc.perform(put(API + "/" + id2).contentType(MediaType.APPLICATION_JSON)
                        .content(json("Pen", "Stationery", "1.00", 100)))
                .andExpect(status().isConflict());
        // updating a product to its own name is fine
        mvc.perform(put(API + "/" + id2).contentType(MediaType.APPLICATION_JSON)
                        .content(json("Pencil", "Stationery", "1.50", 100)))
                .andExpect(status().isOk());
    }

    @Test
    void reports_andSearch() throws Exception {
        create("Laptop", "Electronics", "1000.00", 20);
        create("Phone", "Electronics", "500.00", 4);
        create("Chair", "Furniture", "75.00", 0);

        mvc.perform(get(API + "/reports/category").param("category", "electronics"))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(2)));
        mvc.perform(get(API + "/reports/price").param("minPrice", "50").param("maxPrice", "600"))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(2)));
        mvc.perform(get(API + "/search").param("name", "LAP"))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].productName").value("Laptop"));
    }

    @Test
    void invalidReportParameters_return400() throws Exception {
        mvc.perform(get(API + "/reports/stock").param("status", "BROKEN")).andExpect(status().isBadRequest());
        mvc.perform(get(API + "/reports/price").param("minPrice", "100").param("maxPrice", "10"))
                .andExpect(status().isBadRequest());
        mvc.perform(get(API + "/reports/price").param("minPrice", "abc").param("maxPrice", "10"))
                .andExpect(status().isBadRequest());
        mvc.perform(get(API + "/reports/price").param("minPrice", "1")).andExpect(status().isBadRequest());
        mvc.perform(get(API + "/reports/category").param("category", " ")).andExpect(status().isBadRequest());
        mvc.perform(get(API + "/reports/category")).andExpect(status().isBadRequest());
    }

    @Test
    void dashboardStats_areCalculatedFromDatabase() throws Exception {
        create("Laptop", "Electronics", "1000.00", 20);   // 20000.00 IN_STOCK
        create("Phone", "Electronics", "500.50", 4);      // 2002.00  LOW_STOCK
        create("Chair", "Furniture", "75.00", 0);         // 0        OUT_OF_STOCK
        mvc.perform(get(API + "/stats"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalProducts").value(3))
                .andExpect(jsonPath("$.totalCategories").value(2))
                .andExpect(jsonPath("$.lowStockProducts").value(1))
                .andExpect(jsonPath("$.outOfStockProducts").value(1))
                .andExpect(jsonPath("$.totalInventoryValue").value(22002.0));
    }
}
