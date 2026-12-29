package com.yousef.khater.model.dto;

import java.math.BigDecimal;

public record OrderItemsDTO(Integer quantity, Long productId, String productName, BigDecimal price)
{
}
