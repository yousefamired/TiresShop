package com.yousef.khater.model.dto;

import java.math.BigDecimal;
import java.util.List;

public record OrderDTO(
		Long id,
		Long customerId,
		String customerName,
		String customerPhone,
		String orderDate,
		BigDecimal subTotal,
		BigDecimal discountRate,
		BigDecimal discountAmount,
		BigDecimal taxRate,
		BigDecimal taxAmount,
		BigDecimal totalAmount,
		Integer itemsQuantity,
		List<OrderItemsDTO> items,
		List<OrderServicesDTO> services,
		Boolean hasInstallmentPlan,
		String installmentStatus,
		BigDecimal installmentPaidAmount,
		BigDecimal installmentRemainingAmount
)
{
}
