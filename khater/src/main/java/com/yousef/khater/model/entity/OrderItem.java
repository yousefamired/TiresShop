package com.yousef.khater.model.entity;

import com.fasterxml.jackson.annotation.JsonBackReference;
import com.yousef.khater.exception.CustomException;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "ORDER_ITEMS")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class OrderItem
{

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "ORDER_ID", nullable = false)
	@JsonBackReference
	private Order order;

	@ManyToOne(fetch = FetchType.EAGER)
	@JoinColumn(name = "PRODUCT_ID")
	private Product product;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "SERVICE_CATALOG_ID")
	private ServiceCatalog serviceCatalog;

	private int quantity;

	private BigDecimal unitPrice;

	private BigDecimal subTotal;

	private String customServiceName;

	@PrePersist
	@PreUpdate
	private void validateProductAssigned() {
		int count = 0;

		if (product != null) count++;
		if (serviceCatalog != null) count++;
		if (customServiceName != null && !customServiceName.trim().isEmpty()) count++;

		if (count != 1) {
			throw new CustomException("Exactly one of Tire, Battery, ServiceCatalog, or customServiceName must be assigned to an OrderItem.");
		}
	}
}

