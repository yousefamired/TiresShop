package com.yousef.khater.model.dto;

import jakarta.validation.constraints.*;

public record BatteryDTO(Long id,
                         @NotNull
                         Long brandId,
                         String brandName,
                         @NotBlank
                         String modelName,
                         @Min(6)
                         int voltage,
                         @Min(30)
                         int capacityAh,
                         @Min(100)
                         int coldCrankingAmps,
                         String terminalType)
{
}
