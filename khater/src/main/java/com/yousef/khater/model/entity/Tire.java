package com.yousef.khater.model.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "TIRES")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Tire extends Product {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	// --- The Technical Specs ---
	@Column(nullable = false)
	private int width;         // e.g., 205

	@Column(nullable = false)
	private int aspectRatio;   // e.g., 55 (The profile height)

	@Column(nullable = false)
	private int diameter;      // e.g., 16 (Rim size)

	@Column(nullable = false, length = 5)
	private String construction; // e.g., "R" (Radial), "ZR", etc.

	@Column(nullable = false)
	private int loadIndex;     // e.g., 91

	@Column(nullable = false, length = 5)
	private String speedRating; // e.g., "V", "H", "Y"

	// --- Production (DOT) info ---
	@Column
	private Integer productionWeek; // DOT week of manufacture, 1-53

	@Column
	private Integer productionYear; // DOT year of manufacture, e.g. 2024

	// --- Relationships ---
	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "MODEL_ID", nullable = false)
	private TireModel tireModel;

	@Override
	public String generateItemCode() {
		String brand = this.getTireModel()
		                   .getBrand()
		                   .getName()
		                   .substring(0, 3)
		                   .toUpperCase();
		String model = this.getTireModel()
		                   .getName()
		                   .substring(0, 3)
		                   .toUpperCase();
		return String.format("%s-%s-%d-%d-%d",
		                     brand,
		                     model,
		                    this.getWidth(),
		                    this.getAspectRatio(),
		                    this.getDiameter());
	}

	@Override
	public String generateFullName() {
		return this.getTireModel().getBrand().getName() + " - " + 
		       this.getWidth() + "/" + this.getAspectRatio() + "R" + this.getDiameter() + " - " + 
		       this.generateItemCode();
	}
}
