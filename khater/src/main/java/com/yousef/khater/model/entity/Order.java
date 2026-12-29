package com.yousef.khater.model.entity;

import com.fasterxml.jackson.annotation.*;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@AllArgsConstructor
@Table(name = "ORDERS")
@NoArgsConstructor
@Data
public class Order
{
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, unique = true)
	private String invoiceNumber;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "CUSTOMER_ID" )
	@JsonBackReference
	private Customer customer;

	@OneToMany(mappedBy = "order", fetch = FetchType.LAZY,cascade = CascadeType.ALL, orphanRemoval = true)
	@JsonManagedReference
	private List<OrderItem> items;

	@Column(nullable = false)
	private LocalDateTime orderDate;

	@Column(nullable = false)
	private BigDecimal totalAmount;

	/** Gross total of items + services, before tax and discount. */
	@Column
	private BigDecimal subTotal;

	/** Tax rate as a fraction (e.g. 0.10 = 10%). */
	@Column(precision = 12, scale = 6)
	private BigDecimal taxRate;

	/** Discount rate as a fraction (e.g. 0.10 = 10%). */
	@Column(precision = 12, scale = 6)
	private BigDecimal discountRate;

	@OneToOne(mappedBy = "order", fetch = FetchType.LAZY, cascade = CascadeType.ALL, orphanRemoval = true)
	@JsonManagedReference
	private InstallmentPlan installmentPlan;

}
