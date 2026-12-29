package com.yousef.khater.model.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "BRANDS")
@Data
@AllArgsConstructor
@NoArgsConstructor
public class Brand
{
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private long id;

	@Column(name = "NAME", nullable = false,unique = true)
	private String name;

	@Column(name = "COUNTRY")
	private String country;

	@Column(name = "LOGO_URL")
	private String logoUrl;
}
