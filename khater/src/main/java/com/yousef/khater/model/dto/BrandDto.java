package com.yousef.khater.model.dto;

import jakarta.validation.constraints.NotBlank;

public record BrandDto(
	Long id,
	@NotBlank(message = "Brand name must not be blank")
	String name,
	String country,
	String logoUrl)
{}

