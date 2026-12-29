package com.yousef.khater.repository;

import com.yousef.khater.model.entity.InventoryItem;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.*;

@Repository
public interface InventoryRepository extends JpaRepository<InventoryItem, Long> {

	Optional<InventoryItem> findByProductId(Long productId);

	Optional<InventoryItem> findByItemCode(String itemCode);

	@Query("SELECT i FROM InventoryItem i WHERE i.quantity < 5")
	List<InventoryItem> findLowStock();

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("SELECT i FROM InventoryItem i WHERE i.product.id = :productId")
	Optional<InventoryItem> findByProductIdForUpdate(@Param("productId") Long productId);
}
