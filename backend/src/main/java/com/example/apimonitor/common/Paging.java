package com.example.apimonitor.common;

/** Shared validation of page/size query parameters (page zero-based, size 1–100). */
public final class Paging {

    public static final int DEFAULT_SIZE = 10;
    public static final int MAX_SIZE = 100;

    private Paging() {}

    public static void validate(int page, int size) {
        if (page < 0) {
            throw ApiException.invalidParameters("page must be greater than or equal to 0.");
        }
        if (size < 1 || size > MAX_SIZE) {
            throw ApiException.invalidParameters("size must be between 1 and " + MAX_SIZE + ".");
        }
    }
}
