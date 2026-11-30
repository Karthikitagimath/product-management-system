package com.example.productmanagement.exception;

import java.util.Collections;
import java.util.Map;

/** Thrown for invalid product data or invalid report/search parameters (HTTP 400). */
public class InvalidProductException extends RuntimeException {

    private final Map<String, String> errors;

    public InvalidProductException(String message) {
        super(message);
        this.errors = Collections.emptyMap();
    }

    public InvalidProductException(String message, Map<String, String> errors) {
        super(message);
        this.errors = errors;
    }

    public Map<String, String> getErrors() {
        return errors;
    }
}
