package com.example.apimonitor.common;

import java.util.Map;
import org.springframework.http.HttpStatus;

/** Business error mapped to an RFC 7807 response by {@link GlobalExceptionHandler}. */
public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String title;
    private final transient Map<String, String> fieldErrors;

    public ApiException(HttpStatus status, String title, String detail, Map<String, String> fieldErrors) {
        super(detail);
        this.status = status;
        this.title = title;
        this.fieldErrors = fieldErrors;
    }

    public static ApiException notFound(String detail) {
        return new ApiException(HttpStatus.NOT_FOUND, "Not found", detail, null);
    }

    public static ApiException conflict(String detail) {
        return new ApiException(HttpStatus.CONFLICT, "Conflict", detail, null);
    }

    public static ApiException unprocessable(String detail) {
        return new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "Unprocessable request", detail, null);
    }

    public static ApiException invalidParameters(String detail) {
        return new ApiException(HttpStatus.BAD_REQUEST, "Invalid request parameters", detail, null);
    }

    public static ApiException validation(Map<String, String> fieldErrors) {
        return new ApiException(
                HttpStatus.BAD_REQUEST, "Validation failed", "The submitted monitor data is invalid.", fieldErrors);
    }

    public HttpStatus status() {
        return status;
    }

    public String title() {
        return title;
    }

    public Map<String, String> fieldErrors() {
        return fieldErrors;
    }
}
