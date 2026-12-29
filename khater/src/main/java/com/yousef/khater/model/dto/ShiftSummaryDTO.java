package com.yousef.khater.model.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Result of ending a shift: how long the worker was in, and the pro-rated pay. */
public record ShiftSummaryDTO(
        Long shiftId,
        Long workerId,
        String workerName,
        LocalDateTime startTime,
        LocalDateTime endTime,
        long durationMinutes,
        double hoursWorked,
        BigDecimal amount
) {}
