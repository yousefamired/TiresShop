package com.yousef.khater.model.dto;

import com.yousef.khater.enums.Season;
import jakarta.validation.constraints.*;

public record TireModelDTO(

		Long id,
	@NotBlank(message = "Model name is required")
	String name,
	String description,
	@NotNull(message = "Season is required") Season season,
	@NotNull(message = "Brand ID is required")
	Long brandId, // Input: Which brand does this belong to?
	String brandName, // Output: We will fill this when sending data back to user
	String brandCountry // Output: We will fill this when sending data back to user
) {}

