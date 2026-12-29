package com.yousef.khater.service;

import com.yousef.khater.model.dto.InventoryDTO;
import com.yousef.khater.model.entity.*;
import com.yousef.khater.repository.*;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
@RequiredArgsConstructor
public class InventoryService {
	private final InventoryRepository inventoryRepository;
	private final TireRepository tireRepository;
	private final BatteryRepository batteryRepository;

	public List<InventoryItem> findAllInventoryItems() {
		return inventoryRepository.findAll();
	}

	public InventoryItem findItemByProductCode(String productCode) {
		return inventoryRepository.findByItemCode(productCode)
		                          .orElseThrow(() -> new EntityNotFoundException(
										  "Product with code: " + productCode + " not found"));
	}

	@Transactional
	public InventoryDTO addTireStock(InventoryDTO dto) {
		Tire tire = tireRepository.findById(dto.productId())
		                          .orElseThrow(() -> new EntityNotFoundException("Tire not found with ID: " + dto.productId()));
		Optional<InventoryItem> existingStock = inventoryRepository.findByProductId(tire.getId());
		InventoryItem item;
		if (existingStock.isPresent()) {
			item = existingStock.get();
			item.setQuantity(item.getQuantity() + dto.quantity());
			item.setPrice(dto.price());
			// Only overwrite cost when a new value is supplied, so a restock
			// that omits the cost does not wipe the known one.
			if (dto.originalPrice() != null) {
				item.setOriginalPrice(dto.originalPrice());
			}
		}
		else {
			item = new InventoryItem();
			item.setProduct(tire);
			item.setQuantity(dto.quantity());
			item.setPrice(dto.price());
			item.setOriginalPrice(dto.originalPrice());
			item.setItemCode(tire.generateItemCode());
		}

		InventoryItem savedItem = inventoryRepository.save(item);
		return mapToDTO(savedItem);
	}

	@Transactional
	public InventoryDTO addBatteryStock(InventoryDTO dto) {
		Battery battery = batteryRepository.findById(dto.productId())
		                                   .orElseThrow(() -> new EntityNotFoundException(
												   "Battery not found with ID: " + dto.productId()));

		Optional<InventoryItem> existingStock = inventoryRepository.findByProductId(battery.getId());

		InventoryItem item;

		if (existingStock.isPresent()) {
			item = existingStock.get();
			item.setQuantity(item.getQuantity() + dto.quantity());
			item.setPrice(dto.price());
			if (dto.originalPrice() != null) {
				item.setOriginalPrice(dto.originalPrice());
			}
		}
		else {
			item = new InventoryItem();
			item.setProduct(battery);
			item.setQuantity(dto.quantity());
			item.setPrice(dto.price());
			item.setOriginalPrice(dto.originalPrice());
			item.setItemCode(battery.generateItemCode());
		}

		InventoryItem savedItem = inventoryRepository.save(item);
		return mapToDTO(savedItem);
	}

	private InventoryDTO mapToDTO(InventoryItem item) {

		return new InventoryDTO(item.getId(),
		                        item.getProduct().getId(),
		                        item.getPrice(),
		                        item.getOriginalPrice(),
		                        item.getQuantity(),
		                        item.getItemCode(),
								item.getProduct().generateFullName()
		                        );
	}

	@Transactional
	public InventoryItem updateInventoryItem(Long id, InventoryDTO dto) {
		InventoryItem item = inventoryRepository.findById(id)
				.orElseThrow(() -> new jakarta.persistence.EntityNotFoundException("Inventory item not found with ID: " + id));
		item.setQuantity(dto.quantity());
		item.setPrice(dto.price());
		if (dto.originalPrice() != null) {
			item.setOriginalPrice(dto.originalPrice());
		}
		return inventoryRepository.save(item);
	}
}
