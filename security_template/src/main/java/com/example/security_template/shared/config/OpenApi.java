package com.example.security_template.shared.config;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import io.swagger.v3.oas.models.media.IntegerSchema;
import io.swagger.v3.oas.models.parameters.Parameter;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import java.math.BigDecimal;
import java.util.Arrays;
import java.util.Set;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springdoc.core.customizers.OperationCustomizer;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.data.domain.Pageable;

@Configuration
@OpenAPIDefinition(info = @Info(title = "Security Template API", version = "v1"))
@SecurityScheme(
        name = "bearer",
        type = SecuritySchemeType.HTTP,
        scheme = "bearer",
        bearerFormat = "JWT")
public class OpenApi {
    @Bean
    OperationCustomizer pageableParameters(
            @Value("${spring.data.web.pageable.default-page-size:20}") int defaultSize,
            @Value("${spring.data.web.pageable.max-page-size:100}") int maxSize) {
        return (operation, handler) -> {
            if (Arrays.stream(handler.getMethodParameters())
                    .anyMatch(
                            parameter ->
                                    Pageable.class.isAssignableFrom(
                                            parameter.getParameterType()))) {
                var page = new IntegerSchema();
                page.setMinimum(BigDecimal.ZERO);
                page.setDefault(0);
                var size = new IntegerSchema();
                size.setMinimum(BigDecimal.ONE);
                size.setMaximum(BigDecimal.valueOf(maxSize));
                size.setDefault(defaultSize);
                operation.addParametersItem(
                        new Parameter()
                                .name("page")
                                .in("query")
                                .description("Zero-based page")
                                .schema(page));
                operation.addParametersItem(
                        new Parameter()
                                .name("size")
                                .in("query")
                                .description("Page size")
                                .schema(size));
            }
            return operation;
        };
    }

    @Bean
    OpenApiCustomizer endpointSecurity() {
        var publicOperations = Set.of("login", "refresh");
        return api ->
                api.getPaths()
                        .forEach(
                                (path, item) -> {
                                    if (path.startsWith("/api/v1/auth/")
                                            && publicOperations.contains(
                                                    path.substring("/api/v1/auth/".length()))) {
                                        return;
                                    }
                                    item.readOperations()
                                            .forEach(
                                                    operation ->
                                                            operation.addSecurityItem(
                                                                    new SecurityRequirement()
                                                                            .addList("bearer")));
                                });
    }
}
