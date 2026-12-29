package com.yousef.khater.model.request;

import jakarta.validation.constraints.Size;

public record CustomerPatchRequest(
		String name,
		String carPlateNumber,
		String phone,
		String carModel
) {

}
