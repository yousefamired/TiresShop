package com.yousef.khater.controller;

import com.yousef.khater.model.dto.DashboardDTO;
import com.yousef.khater.model.entity.InventoryItem;
import com.yousef.khater.service.*;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
public class DashboardController {
	private final DashboardService dashboardService;
	private final InventoryService inventoryService;

	@GetMapping("/info")
	public DashboardDTO getDashboardInfo() {
		return dashboardService.getDashboardStats();
	}

	@GetMapping("/findByTireCode")
	public InventoryItem findBytireCode(@RequestParam String tireCode) {
		return inventoryService.findItemByProductCode(tireCode);
	}
}
