package com.yousef.khater.model.entity;

import com.fasterxml.jackson.annotation.JsonManagedReference;
import jakarta.persistence.*;
import lombok.*;

import java.util.List;

@Entity
@Table(name = "CUSTOMERS")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Customer {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false)
	private String name;

	@Column(unique = true, nullable = false)
	private String phone;

	@Column
	private String carModel;

	@Column
	private String carPlateNumber;

	@OneToMany(mappedBy = "customer", fetch = FetchType.LAZY)
	@JsonManagedReference
	private List<Order> orders;

	public Customer(String name, String phone) {
		this.name = name.toLowerCase();
		this.phone = phone;

	}
}
