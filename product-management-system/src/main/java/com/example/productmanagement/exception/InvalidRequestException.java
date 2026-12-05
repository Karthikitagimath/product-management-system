package com.example.productmanagement.exception;

/** Thrown by the service layer when business validation fails (HTTP 400). */
public class InvalidRequestException extends RuntimeException {
    public InvalidRequestException(String message) {
        super(message);
    }
}
