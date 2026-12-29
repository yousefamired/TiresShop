package com.yousef.khater.model.dto;

import com.yousef.khater.model.request.ServiceItemRequest;

import java.math.BigDecimal;
import java.util.List;

public record OrderRequestDTO(
		Long customerId,
		String customerName,
		String customerPhone,
		List<OrderItemRequest> items,
		List<ServiceItemRequest> services,
		BigDecimal taxRate,
		BigDecimal discountRate
)
{}
