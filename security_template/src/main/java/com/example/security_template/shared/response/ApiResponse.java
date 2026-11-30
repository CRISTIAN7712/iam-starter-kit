package com.example.security_template.shared.response;

import java.time.Instant;
import java.util.List;
import org.springframework.data.domain.Page;

public record ApiResponse<T>(boolean success, T data, Instant timestamp) {
    public static <T> ApiResponse<T> of(T data) {
        return new ApiResponse<>(true, data, Instant.now());
    }

    public record Paged<T>(boolean success, List<T> data, Pagination pagination) {
        public static <T> Paged<T> of(Page<T> page) {
            return new Paged<>(
                    true,
                    page.getContent(),
                    new Pagination(
                            page.getNumber(),
                            page.getSize(),
                            page.getTotalElements(),
                            page.getTotalPages(),
                            page.isFirst(),
                            page.isLast()));
        }
    }

    public record Pagination(
            int page, int size, long totalElements, int totalPages, boolean first, boolean last) {}
}
