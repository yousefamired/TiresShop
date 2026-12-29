package com.yousef.khater.model.dto;

import java.math.BigDecimal;

public record ServiceCatalogDTO(
        Long id,
        String name,
        String description,
        BigDecimal price
) {
}
