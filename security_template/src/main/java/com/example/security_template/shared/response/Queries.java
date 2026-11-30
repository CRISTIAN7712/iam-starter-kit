package com.example.security_template.shared.response;

import com.example.security_template.shared.exception.ApiException;
import java.util.Map;
import org.springframework.data.domain.*;
import org.springframework.jdbc.core.simple.JdbcClient;

public final class Queries {
    private Queries() {}

    public static <T> Page<T> page(
            JdbcClient jdbc,
            String columns,
            String source,
            Map<String, ?> parameters,
            Pageable page,
            Map<String, String> allowedSort,
            Class<T> type) {
        String order =
                page.getSort().stream()
                        .map(
                                sort -> {
                                    String column = allowedSort.get(sort.getProperty());
                                    if (column == null || sort.isIgnoreCase()) {
                                        throw ApiException.invalid("Unsupported sort field");
                                    }
                                    return column + " " + sort.getDirection().name();
                                })
                        .reduce((first, second) -> first + ", " + second)
                        .orElse("id desc");
        long total =
                jdbc.sql("select count(*) " + source).params(parameters).query(Long.class).single();
        var content =
                jdbc.sql(
                                "select "
                                        + columns
                                        + " "
                                        + source
                                        + " order by "
                                        + order
                                        + ", id desc limit :limit offset :offset")
                        .params(parameters)
                        .param("limit", page.getPageSize())
                        .param("offset", page.getOffset())
                        .query(type)
                        .list();
        return new PageImpl<>(content, page, total);
    }

    public static String search(String text) {
        if (text == null) {
            return "%";
        }
        if (text.length() > 254) {
            throw ApiException.invalid("Search text is too long");
        }
        return "%"
                + text.toLowerCase(java.util.Locale.ROOT)
                        .replace("!", "!!")
                        .replace("%", "!%")
                        .replace("_", "!_")
                + "%";
    }
}
