package com.yousef.khater.model.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record InstallmentPlanDTO(
        Long id,
        Long orderId,
        String invoiceNumber,
        String customerName,
        String customerPhone,
        Long customerId,
        BigDecimal totalAmount,
        BigDecimal paidAmount,
        BigDecimal remainingAmount,
        BigDecimal downPayment,
        String status,
        LocalDateTime createdAt,
        String notes,
        List<InstallmentPaymentDTO> payments
) {}
