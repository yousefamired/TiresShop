package com.yousef.khater.model.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "SERVICE_CATALOG")
@Data
@AllArgsConstructor
@NoArgsConstructor
public class ServiceCatalog {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;
	private String name;
	private String description;
	private BigDecimal price;
}
