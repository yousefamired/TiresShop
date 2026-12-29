package com.yousef.khater.model.dto;

import java.math.BigDecimal;
import java.util.List;

public record DashboardDTO(
		BigDecimal totalRevenue,
		Integer totalOrders,
		List<String> lowStockAlerts

		)
{
}
