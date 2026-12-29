package com.yousef.khater.service;

import com.yousef.khater.model.dto.DashboardDTO;
import com.yousef.khater.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
public class DashboardService
{
private final OrderRepository orderRepository;
private final InventoryRepository inventoryRepository;

public DashboardDTO getDashboardStats(){
	BigDecimal totalRevenue = orderRepository.totalRevenue();
	Integer totalOrders = orderRepository.findAll().size();

	List<String> lowStockAlerts =

			inventoryRepository.findLowStock().stream().map(
					item -> new String("Item with code "
							+ item.getItemCode()
							+ " is low on stock: "
							+ item.getQuantity() + " left.")
			).toList();
DashboardDTO dashboardDTO = new DashboardDTO(totalRevenue,totalOrders,lowStockAlerts);
return dashboardDTO;
}


}
