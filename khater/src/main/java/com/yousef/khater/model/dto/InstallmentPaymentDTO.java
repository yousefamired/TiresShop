package com.yousef.khater.model.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record InstallmentPaymentDTO(
        Long id,
        BigDecimal amount,
        LocalDateTime paidAt,
        String note
) {}
