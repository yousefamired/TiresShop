package com.yousef.khater.model.dto;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public record InventoryDTO(
		Long id,
		Long productId,
		@NotNull(message = "Price is required") @Min(value = 0, message = "Price cannot be negative")
		BigDecimal price,
		@Min(value = 0, message = "Cost cannot be negative")
		BigDecimal originalPrice,
		@Min(value = 1, message = "Quantity must be at least 1")
		int quantity,
		String productCode,
		String productName
)
{
}
