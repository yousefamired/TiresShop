package com.yousef.khater.controller;

import com.yousef.khater.model.dto.InventoryDTO;
import com.yousef.khater.model.entity.InventoryItem;
import com.yousef.khater.service.InventoryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/inventory")
@RequiredArgsConstructor
public class InventoryController
{
	private final InventoryService inventoryService;

	@PostMapping("/tires/stock")
	public ResponseEntity<InventoryDTO> updateTireStock(@Valid @RequestBody InventoryDTO dto) {
		InventoryDTO d= inventoryService.addTireStock(dto);
		return ResponseEntity.ok(d);
	}

	@PostMapping("/batteries/stock")
	public ResponseEntity<InventoryDTO> updateBatteryStock(@Valid @RequestBody InventoryDTO dto) {
		InventoryDTO d= inventoryService.addBatteryStock(dto);
		return ResponseEntity.ok(d);
	}

	@GetMapping("/items")
	public ResponseEntity<List<InventoryItem>> findAllItems() {
		return ResponseEntity.ok(inventoryService.findAllInventoryItems());
	}

	@PatchMapping("/items/{id}")
	public ResponseEntity<InventoryItem> updateInventoryItem(@PathVariable Long id, @RequestBody InventoryDTO dto) {
		return ResponseEntity.ok(inventoryService.updateInventoryItem(id, dto));
	}
}
