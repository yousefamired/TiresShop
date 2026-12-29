package com.yousef.khater.model.entity;

import com.yousef.khater.enums.Season;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "TIRE_MODELS")
@AllArgsConstructor
@Data
@NoArgsConstructor
public class TireModel {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private long id;

	@Column(name = "NAME", nullable = false)
	private String name;

	@Column(name = "DESCRIPTION", columnDefinition = "TEXT")
	private String description;

	@Enumerated(EnumType.STRING)
	private Season season;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "BRAND_ID", nullable = false)
	private Brand brand;

}
