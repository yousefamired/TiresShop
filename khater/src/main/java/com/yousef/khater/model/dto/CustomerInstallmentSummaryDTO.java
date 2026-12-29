package com.yousef.khater.model.dto;

import java.math.BigDecimal;
import java.util.List;

/**
 * Customer-level roll-up of installments: one combined balance across all of a
 * customer's ongoing orders, plus the items purchased and combined payment history.
 */
public record CustomerInstallmentSummaryDTO(
        Long customerId,
        String customerName,
        String customerPhone,
        BigDecimal totalAmount,
        BigDecimal totalPaid,
        BigDecimal totalRemaining,
        int ordersCount,
        List<OrderItemsDTO> items,
        List<OrderServicesDTO> services,
        List<InstallmentPaymentDTO> payments
) {}
