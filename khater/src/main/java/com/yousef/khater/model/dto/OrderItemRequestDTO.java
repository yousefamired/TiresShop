package com.yousef.khater.model.dto;

import jakarta.validation.constraints.NotNull;

public record OrderItemRequestDTO(@NotNull
								  Long productId,
                                  @NotNull
								  Integer quantity) {
}
