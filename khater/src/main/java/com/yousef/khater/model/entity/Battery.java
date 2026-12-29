package com.yousef.khater.model.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "BATTERIES")
@Data
@AllArgsConstructor
@NoArgsConstructor
public class Battery extends Product {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "BRAND_ID", nullable = false)
	private Brand brand;

	@Column(nullable = false)
	private String modelName;

	private int voltage;

	private int capacityAh;

	private int coldCrankingAmps;

	@Column(length = 20)
	private String terminalType;

	@Override
	public String generateItemCode() {
		String brand = this.getModelName()
		                      .toUpperCase();
		String model = this.getBrand()
		                      .getName()
		                      .toUpperCase();
		return String.format("%s-%s-%d-%d   ", brand, model, this.getVoltage(), this.getCapacityAh());

	}

	@Override
	public String generateFullName() {
		return  this.getModelName() + " " + this.getBrand()
		                                                    .getName() + " " + this.getVoltage() + "V "
				+ this.getCapacityAh() + "Ah";
	}
}
