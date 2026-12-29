package com.yousef.khater.model.dto;

import jakarta.validation.constraints.*;

public record TireDTO(Long id,

                      @Min(value = 100, message = "Width must be valid (e.g. 195, 205)")
					  int width,

                      @Min(value = 0, message = "Aspect Ratio must be valid")
					  int aspectRatio,

                      @Min(value = 0, message = "Diameter must be valid (e.g. 15, 16)")
					  int diameter,

                      @NotBlank(message = "Construction type is required (e.g. R)")
					  String construction,

                      @Min(value = 50, message = "Load Index must be valid")
					  int loadIndex,

                      @NotBlank(message = "Speed Rating is required (e.g. V, H)")
					  String speedRating,

                      @Min(value = 1, message = "Production week must be between 1 and 53")
                      @Max(value = 53, message = "Production week must be between 1 and 53")
					  Integer productionWeek,

					  Integer productionYear,

                      @NotNull(message = "Model ID is required")
					  Long modelId,

                      // Output fields (Optional for input)
                      String modelName,
                      String brandName,
                      String brandCountry,

                      String itemCode) {
}
