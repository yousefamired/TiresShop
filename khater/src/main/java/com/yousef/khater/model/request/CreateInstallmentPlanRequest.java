package com.yousef.khater.model.request;

import java.math.BigDecimal;

public record CreateInstallmentPlanRequest(
        Long orderId,
        BigDecimal downPayment,   // optional, may be null or zero
        String notes
) {}
