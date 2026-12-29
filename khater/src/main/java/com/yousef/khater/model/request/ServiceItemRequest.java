package com.yousef.khater.model.request;

import java.math.BigDecimal;

public record ServiceItemRequest(Long serviceCatalogId,
                                 String customServiceName,
                                 int quantity,
                                 BigDecimal price) {
}


