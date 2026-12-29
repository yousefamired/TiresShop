package com.yousef.khater.model.entity;

import com.yousef.khater.exception.CustomException;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "INVENTORY")
@NoArgsConstructor
@Data
@AllArgsConstructor
public class InventoryItem
{
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@OneToOne(fetch = FetchType.EAGER)
	@JoinColumn(name = "PRODUCT_ID", unique = true)
	private Product product;

	@Column(nullable = false)
	private int quantity;

	@Column(nullable = false,precision = 10, scale = 2)
	private BigDecimal price;

	@Column(precision = 10, scale = 2)
	private BigDecimal originalPrice; // supplier cost price (optional, internal)

	@Column(nullable = false, unique = true)
	private String itemCode;

	@PrePersist
	@PreUpdate
	private void validateProductAssigned() {
 		if (product == null ) {
			throw new CustomException("InventoryItem must link to a product: Tire OR Battery.");
		}
	}
}
