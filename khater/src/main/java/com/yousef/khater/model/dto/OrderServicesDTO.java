package com.yousef.khater.model.dto;

import java.math.BigDecimal;

public record OrderServicesDTO(Integer quantity,
                               Long serviceId,
                               String serviceName,
                               BigDecimal price) {
}

