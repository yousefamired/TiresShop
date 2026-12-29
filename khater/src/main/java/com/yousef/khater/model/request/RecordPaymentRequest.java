package com.yousef.khater.model.request;

import java.math.BigDecimal;

public record RecordPaymentRequest(
        BigDecimal amount,
        String note   // optional
) {}
